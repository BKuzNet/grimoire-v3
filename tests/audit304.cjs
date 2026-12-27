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
  const mrById = new Map(ref.magicRules.map(m => [m.id, m]))

  // 1. Pack version 1.3.0+
  assert.match(manifest.version, /^1\.(?:[3-9]|[1-9]\d+)\.\d+$/)

  // 2. Unified Equipment Rarities (no split «Экзотич.» / «По источнику»)
  const rarities = new Set(ref.equipment.map(e => e.rarity))
  assert.equal(rarities.has('Экзотич.'), false, 'No abbreviated Экзотич. rarity left')
  assert.equal(rarities.has('По источнику'), false, 'No bogus По источнику rarity left')
  assert.equal(eqById.get('9ef9eb1383ba').rarity, 'Редкая')
  assert.equal(ref.equipment.filter(e => e.rarity === 'Экзотическая').length, 57)

  // 3. Ambrosia Russian source & capitalized descriptions
  const ambrosia = ref.equipment.find(e => e.name === 'Золотая амброзия')
  assert.match(ambrosia.source, /Ярость Короля гоблинов VIII/)
  const lowerEq = ref.equipment.filter(e => e.text && /^\s*[а-яё]/.test(e.text) && e.text.length > 25)
  assert.equal(lowerEq.length, 0, 'No lowercase-start supplement equipment descriptions left')
  assert.equal(ref.equipmentFull['05be560b14e3'].paragraphs.length, 2, 'Орех дикого зверя stat block split cleanly')

  // 4. Magic rules clean (no leaked dev note, explicit source on all 14)
  assert.ok(!mrById.get('217841ffbe36').text.includes('Сохранить также'), 'No leaked developer note in magicRules')
  assert.equal(ref.magicRules.filter(m => !m.source).length, 0, 'All 14 magicRules have explicit source')

  // 5. Missing primary tags + OCR/punctuation + action case
  assert.ok(recById.get('d3926fd6eacc').tags.includes('Урон'))
  assert.ok(recById.get('4e415fc2cb6a').tags.includes('Урон'))
  assert.ok(recById.get('a8f1f9662801').tags.includes('Урон'))
  assert.ok(recById.get('5e271bef4574').tags.includes('Урон'))
  assert.ok(recById.get('edd5a9186fee').tags.includes('Лечение'))
  assert.ok(recById.get('96efe22e0806').tags.includes('Лечение'))
  assert.ok(recById.get('28eb582075b7').tags.includes('Телепортация'))
  assert.ok(recById.get('ee152b203b63').tags.includes('Телепортация'))
  assert.ok(!recById.get('a572d204aebd').paragraphs.join(' ').includes('з.м..'))
  assert.equal(recById.get('14c169297f4b').paragraphs.length, 2)
  assert.equal(recById.get('3a9791082f0c').action, 'Действие / Реакция')

  // 6. Live 3.0.3 -> 3.0.4 upgrade on same file:// path + Rarity filter check in Chrome
  const html303Path = path.resolve('..', 'Актуальное', '19 — Гримуар 3.0', '3.0.3', 'Grimoire-3.0.3.html')
  const html304Path = path.resolve('release', 'Grimoire-3.html')
  const hasPrev = fs.existsSync(html303Path)
  const workDir = path.resolve('.work')
  fs.mkdirSync(workDir, { recursive: true })
  const upgradeFile = path.join(workDir, 'upgrade-303-to-304.html')
  const upgradeUrl = pathToFileURL(upgradeFile).href
  fs.copyFileSync(hasPrev ? html303Path : html304Path, upgradeFile)
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 780 } })
    const errs = []
    p.on('pageerror', e => errs.push(e.message))

    await p.goto(upgradeUrl)
    await p.waitForSelector('html[data-ready]')
    if (hasPrev) {
      await p.click('#infoBtn')
      assert.match(await p.innerText('#packChoice'), /1\.2\.0/, 'Started on 3.0.3 pack 1.2.0')
      await p.locator('#infoDialog [data-close="infoDialog"]').click()
    }

    // Star «Звёздная вспышка» in 3.0.3
    await p.fill('#catSearch', 'Звёздная вспышка')
    await p.locator('#catGrid [data-key="record:14c169297f4b"] .star-btn').click()
    await p.click('#catSearchClear')

    // Overwrite with 3.0.4 and reload
    fs.copyFileSync(html304Path, upgradeFile)
    await p.reload()
    await p.waitForSelector('html[data-ready]')

    await p.click('#infoBtn')
    assert.match(await p.innerText('#packChoice'), /1\.(?:[3-9]|[1-9]\d+)\.\d+/, 'Auto-upgraded pack to 1.3.0')
    await p.locator('#infoDialog [data-close="infoDialog"]').click()

    // Verify favorite survived and formatted table shows
    await p.click('.bottom-nav [data-nav="favorites"]')
    await p.locator('#favGrid [data-key="record:14c169297f4b"] .card-open').click()
    await p.waitForSelector('#detailTitle')
    assert.match(await p.innerText('#detailBody'), /Раунды и урон: 1 раунд/)
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // Verify Equipment Rarity filter shows unified «Экзотическая» (57 items, incl. Полные латы + Топор-пистолет)
    await p.click('.bottom-nav [data-nav="equipment"]')
    await p.click('#eqFilterBtn')
    const opts = await p.locator('#eqRarity option').allInnerTexts()
    assert.equal(opts.includes('Экзотич.'), false, 'UI rarity dropdown has no Экзотич.')
    assert.equal(opts.includes('По источнику'), false, 'UI rarity dropdown has no По источнику')
    await p.selectOption('#eqRarity', 'Экзотическая')
    await p.locator('#eqFilterSheet [data-close="eqFilterSheet"]').click()
    assert.match(await p.innerText('#eqCount'), /57 из 376/, 'All 57 exotic items returned by unified rarity filter')

    assert.deepEqual(errs, [], 'Zero page errors')
    console.log('PASS: all 3.0.4 deep audit fixes + live 3.0.3 -> 3.0.4 upgrade (pack 1.2.0 -> 1.3.0, unified 57 exotic filter)')
  } finally {
    await b.close()
    try { fs.unlinkSync(upgradeFile) } catch {}
  }
})()
