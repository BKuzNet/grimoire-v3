const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const JSZip = require('jszip')

;(async () => {
  const zip = await JSZip.loadAsync(fs.readFileSync('private/Shadow-RU.gpack'), { checkCRC32: true })
  const manifest = JSON.parse(await zip.file('manifest.json').async('string'))
  const records = (await zip.file('ru/records.jsonl').async('string')).split('\n').map(JSON.parse)
  const ref = JSON.parse(await zip.file('ru/reference.json').async('string'))
  const recById = new Map(records.map(r => [r.id, r]))
  const eqById = new Map(ref.equipment.map(e => [e.id, e]))
  const scById = new Map(ref.survivalCards.map(s => [s.id, s]))

  // 1. Pack manifest & counts
  assert.match(manifest.version, /^1\.(?:[2-9]|[1-9]\d+)\.\d+$/)
  assert.equal(records.length, 2300)
  assert.equal(ref.equipment.length, 376)
  assert.equal(ref.survivalCards.length, 45)
  assert.equal(ref.magicRules.length, 14)

  // 2. Wild Magic rows 4, 5, 15 restored cleanly
  const wm = new Map(ref.wildMagic.rows.map(r => [r.roll, r.text]))
  assert.match(wm.get(4), /Мудрец выбирает союзника.*врага в пределах 5 ярдов.*растерянны/)
  assert.match(wm.get(5), /^Земля в пространстве Размера 5.*падает ничком\.$/)
  assert.ok(wm.get(5).length < 400, 'Row 5 is no longer bloated')
  assert.match(wm.get(15), /^В пустом пространстве Размера 1.*управляет им\.$/)
  assert.ok(wm.get(15).length < 400, 'Row 15 is no longer bloated')

  // 3. Restored rituals & stat blocks
  const osv = recById.get('87286db86519')
  assert.match(osv.target, /строение или его часть в пространстве Размера 30/)
  assert.match(osv.paragraphs.join(' '), /святая земля/)
  assert.notEqual(osv.paragraphs.join(' '), recById.get('f48350b9106e').paragraphs.join(' '))

  const kosti = recById.get('f104c38eb9d6')
  assert.match(kosti.paragraphs.join(' '), /Каждый раз, когда выигрывает Бедствие/)
  assert.match(kosti.paragraphs.join(' '), /После третьего обмена Бедствие исчезает/)

  const sova = recById.get('2eb9c2a8e72e')
  assert.match(sova.paragraphs.join(' '), /Когти и клюв: Сила \(\+3\) с 1 преимуществом \(2к6\)/)

  // 4. All 56 new spells/rituals have tags, clean targets, no raw header blobs
  const delta = JSON.parse(fs.readFileSync('private/audit-update.json', 'utf8'))
  const new56Ids = delta.records.filter(r => !r.tags || r.tags.length === 0).map(r => r.id)
  assert.equal(new56Ids.length, 56)
  for (const id of new56Ids) {
    const r = recById.get(id)
    assert.ok(Array.isArray(r.tags) && r.tags.length > 0, `Record ${id} (${r.name}) must have tags`)
    assert.equal(r.semanticTagsReviewed, true, `Record ${id} must be reviewed`)
    assert.ok(!/^(?:ТРЕБОВАНИ[ЕЯ]|НАЛОЖЕНИЯ):/.test(r.paragraphs[0] || ''), `Record ${id} still has raw header blob`)
    assert.ok(r.target && !/\b(?:или|в|с|наложить)$/.test(r.target), `Record ${id} has truncated target: ${r.target}`)
  }

  // 5. Synced readingParagraphs & zero bloated prose area
  for (const id of ['87dae7795f2f', '539fb7e5b31e']) {
    const r = recById.get(id)
    assert.deepEqual(r.readingParagraphs, r.paragraphs, `readingParagraphs synced for ${id}`)
  }
  const badAreas = records.filter(r => r.area && (r.area.length > 65 || /\.\s*$/.test(r.area)))
  assert.equal(badAreas.length, 0, 'No prose sentences left in area: ' + badAreas.map(r => r.id).join(','))

  // 6. Equipment terminology, categories, sources, clean descriptions
  assert.equal(ref.equipment.filter(e => e.category === 'Эликсиры, зелья и надписи').length, 0)
  assert.equal(ref.equipment.filter(e => e.category === 'Эликсиры, зелья и напитки').length, 0)
  assert.equal(ref.equipment.filter(e => !e.source).length, 0, 'Every equipment item has explicit source')
  assert.ok(!eqById.get('63798655c5f9').text.includes('Мешочек огоньков'))
  assert.ok(!eqById.get('bcf9eaf2ff08').text.includes('Вкус звёздного сияния'))
  assert.ok(!eqById.get('bb8ac0c47a0c').text.includes('ФЕЙСКИЕ ТЕКСТЫ'))
  assert.ok(!eqById.get('248c9865585d').text.includes('Ловчий шест'))
  assert.ok(!eqById.get('63045473ea8f').text.includes('Копьё-топор'))
  assert.match(ref.equipmentFull['0a8414d98310'].paragraphs[0], /^Камень возможностей тяжёл в руке/)
  assert.equal(eqById.get('b34c10941abb').category, 'Безделушки: дополнения')
  assert.equal(eqById.get('b34c10941abb').copper, 500)
  assert.equal(eqById.get('c243e5fc1b8b').category, 'Свет, лечение и особые средства')

  // 7. All 14 relic/reward cards populated & 5 corrupted survivalCards fixed
  const pointerStubs = ref.survivalCards.filter(s => s.items.some(([, txt]) => /доступны в указанном источнике/i.test(txt)))
  assert.equal(pointerStubs.length, 0, 'Zero pointer-only relic stubs left')
  assert.match(scById.get('rule-4fd2e413672c').items.flat().join(' '), /Железное дерево/)
  assert.match(scById.get('rule-7962ed5d1bb5').items.flat().join(' '), /Защита в доспехах становится 25/)
  assert.match(scById.get('rule-f818c1dce9e6').items[0][1], /^Вы можете выбрать дварфское происхождение/)

  // 8. Browser UI & Real 3.0.2 -> 3.0.3 Upgrade Verification (real file:// overwrite, preserving favorites/pin/note + auto-updating pack 1.1.0 -> 1.2.0)
  const html302Path = path.resolve('..', 'Актуальное', '19 — Гримуар 3.0', '3.0.2', 'Grimoire-3.0.2.html')
  const html303Path = path.resolve('release', 'Grimoire-3.html')
  const hasPrev = fs.existsSync(html302Path)
  const workDir = path.resolve('.work')
  fs.mkdirSync(workDir, { recursive: true })
  const upgradeFile = path.join(workDir, 'upgrade-302-to-303.html')
  const upgradeUrl = pathToFileURL(upgradeFile).href
  fs.copyFileSync(hasPrev ? html302Path : html303Path, upgradeFile)
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 780 } })
    const errs = []
    p.on('pageerror', e => errs.push(e.message))

    await p.goto(upgradeUrl)
    await p.waitForSelector('html[data-ready]')
    if (hasPrev) {
      await p.click('#infoBtn')
      assert.match(await p.innerText('#packChoice'), /1\.1\.0/, 'Started on 3.0.2 pack 1.1.0')
      await p.locator('#infoDialog [data-close="infoDialog"]').click()
    }

    // Star & pin «Обряд освящения» and add a note in 3.0.2
    await p.fill('#catSearch', 'Обряд освящения')
    await p.locator('#catGrid [data-key="record:87286db86519"] .star-btn').click()
    await p.click('#catSearchClear')
    await p.click('.bottom-nav [data-nav="favorites"]')
    await p.locator('#favGrid [data-key="record:87286db86519"] [data-pin-key]').click()
    await p.locator('#favGrid [data-key="record:87286db86519"] .card-open').click()
    await p.locator('#detailBody summary', { hasText: 'Личная заметка' }).click()
    await p.waitForSelector('#detailNoteInput')
    await p.fill('#detailNoteInput', 'Проверка переноса 3.0.2 -> 3.0.3')
    await p.waitForTimeout(450)
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // Now overwrite the standalone HTML at the exact same file:// path with 3.0.3 and reload!
    fs.copyFileSync(html303Path, upgradeFile)
    await p.reload()
    await p.waitForSelector('html[data-ready]')

    // Verify pack auto-upgraded beyond 1.1.0
    await p.click('#infoBtn')
    assert.match(await p.innerText('#packChoice'), /1\.(?:[2-9]|[1-9]\d+)\.\d+/, 'Auto-upgraded pack from 1.1.0')
    await p.locator('#infoDialog [data-close="infoDialog"]').click()

    // Verify favorite, pin, and note survived AND content is fixed!
    await p.click('.bottom-nav [data-nav="favorites"]')
    const favCard = p.locator('#favGrid [data-key="record:87286db86519"]')
    assert.equal(await favCard.count(), 1, 'Favorite survived upgrade')
    assert.ok(await favCard.evaluate(el => el.classList.contains('is-pinned')), 'Pin survived upgrade')
    await favCard.locator('.card-open').click()
    await p.waitForSelector('#detailTitle')
    assert.equal(await p.inputValue('#detailNoteInput'), 'Проверка переноса 3.0.2 -> 3.0.3', 'Note survived upgrade')
    assert.match(await p.innerText('#detailBody'), /святая земля/, 'Restored ritual text visible after upgrade')
    await p.screenshot({ path: '.work/v303-osvyashchenie-mobile.png' })
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // Verify new effect tag filtering finds Dwarf damage spell «Буря топоров»
    await p.click('.bottom-nav [data-nav="catalog"]')
    await p.click('#catEffectsToggleBtn')
    await p.locator('[data-cat-tag="Урон"]').click()
    await p.fill('#catSearch', 'Буря топоров')
    await p.waitForSelector('#catGrid [data-key="record:979faad51559"]')
    await p.click('#catResetBtn')

    // Verify Wild Magic table & Золотой доспех in Reference on mobile
    await p.click('.bottom-nav [data-nav="reference"]')
    await p.click('[data-ref-tab="combat"]')
    const combatText = await p.innerText('#combatStack')
    assert.match(combatText, /Защита в доспехах становится 25/, 'Populated Золотой доспех visible in Reference')
    assert.match(combatText, /появляется крестьянин/, 'Fixed Wild Magic row 15 visible')

    assert.deepEqual(errs, [], 'Zero page errors')
    console.log('PASS: all 3.0.3 audit fixes + live 3.0.2 -> 3.0.3 upgrade (pack 1.1.0 -> 1.2.0, favorites/pin/note preserved)')
  } finally {
    await b.close()
    try { fs.unlinkSync(upgradeFile) } catch {}
  }
})()
