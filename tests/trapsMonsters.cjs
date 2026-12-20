const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const JSZip = require('jszip')

;(async () => {
  // 1. Validate gpack 1.4.0 contents
  const zip = await JSZip.loadAsync(fs.readFileSync('private/Shadow-RU.gpack'), { checkCRC32: true })
  const manifest = JSON.parse(await zip.file('manifest.json').async('string'))
  const ref = JSON.parse(await zip.file('ru/reference.json').async('string'))
  assert.match(manifest.version, /^1\.[4-9]\.\d+$/)
  assert.equal(ref.traps.length, 60, 'Expected 60 traps')
  assert.equal(ref.monsters.length, 332, 'Expected 332 monsters')
  for (const m of ref.monsters) {
    assert.ok(zip.file('media/' + m.img + '.webp'), 'Missing monster webp: ' + m.img)
    assert.equal('hp' in m || 'defense' in m || 'actions' in m, false, 'Monsters must have image + metadata only, no statblocks')
  }

  // 2. Live 3.1.0 -> 3.2.0 HTML upgrade on same file:// path + full UI check
  const html310Path = path.resolve('..', 'Актуальное', '19 — Гримуар 3.0', '3.1.0', 'Grimoire-3.1.0.html')
  const html320Path = path.resolve('release', 'Grimoire-3.html')
  const hasPrev = fs.existsSync(html310Path)
  const workDir = path.resolve('.work')
  fs.mkdirSync(workDir, { recursive: true })
  const upgradeFile = path.join(workDir, 'upgrade-310-to-320.html')
  const upgradeUrl = pathToFileURL(upgradeFile).href
  fs.copyFileSync(hasPrev ? html310Path : html320Path, upgradeFile)

  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await b.newPage({ viewport: { width: 360, height: 780 } })
    const errs = []
    p.on('pageerror', e => errs.push(e.message))

    // Boot 3.1.0 and save a favorite
    await p.goto(upgradeUrl)
    await p.waitForSelector('html[data-ready]')
    await p.locator('#catGrid .star-btn').first().click()

    // Replace with 3.2.0 and reload
    fs.copyFileSync(html320Path, upgradeFile)
    await p.reload()
    await p.waitForSelector('html[data-ready]', { timeout: 30000 })

    // Verify auto-upgrade to pack 1.4.0 & preserved favorite
    await p.click('#infoBtn')
    assert.match(await p.innerText('#packChoice'), /1\.[4-9]\.\d+/, 'Auto-upgraded pack to 1.4.0+')
    assert.match(await p.innerText('#aboutCoverage'), /60 ловушек · 332 монстров/)
    await p.locator('#infoDialog [data-close="infoDialog"]').click()
    assert.equal((await p.innerText('#navFavBadge')).trim(), '1', 'Favorite preserved across 3.1.0 -> 3.2.0')

    // Check 6 reference subtabs at 360px (no horizontal overflow)
    await p.click('.bottom-nav [data-nav="reference"]')
    const subtabsOverflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    assert.equal(subtabsOverflow, false, 'No horizontal overflow on 360px with 6 reference subtabs')

    // Traps tab
    await p.click('[data-ref-tab="traps"]')
    assert.match(await p.innerText('#trapCount'), /60 из 60/)
    await p.click('[data-trap-group="mechanical"]')
    assert.match(await p.innerText('#trapCount'), /21 из 60/)
    await p.click('[data-trap-group=""]')
    await p.click('[data-trap-lethality="deadly"]')
    assert.match(await p.innerText('#trapCount'), /9 из 60/)
    await p.click('#trapResetBtn')
    assert.match(await p.innerText('#trapCount'), /60 из 60/)
    await p.fill('#trapSearch', 'Обвал')
    assert.match(await p.innerText('#trapCount'), /1 из 60/)
    await p.locator('#trapGrid [data-open-kind="trap"]').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.equal((await p.innerText('#detailTitle')).trim(), 'Обвал')
    // Clickable dice roll inside trap
    await p.locator('#detailBody [data-roll-expr]').first().click()
    assert.equal(await p.locator('#detailRollBar').isVisible(), true, 'Dice roll bar opened inside trap card')
    // Star trap from detail dialog
    await p.click('#detailStarBtn')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // Monsters tab (image-only gallery + lightbox)
    await p.click('[data-ref-tab="monsters"]')
    assert.match(await p.innerText('#monsterCount'), /332 из 332/)
    assert.equal(await p.locator('#monsterGrid .monster-card').count(), 48, 'Initial lazy page of 48 monsters')
    assert.match(await p.innerText('#monsterMoreBtn'), /284/)
    await p.fill('#monsterSearch', 'Василиск')
    assert.match(await p.innerText('#monsterCount'), /1 из 332/)
    const imgLoaded = await p.locator('#monsterGrid img').first().evaluate(img => img.complete && img.naturalWidth > 0)
    assert.equal(imgLoaded, true, 'Monster WebP image loaded cleanly')
    // Clicking monster opens ArtLightbox directly, NOT DetailDialog
    await p.locator('#monsterGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    assert.equal(await p.locator('#detailDialog[open]').count(), 0, 'DetailDialog stays closed for image-only monsters')
    assert.equal((await p.innerText('#artLightboxTitle')).trim(), 'Василиск')
    // Star monster directly from lightbox
    await p.click('#artLightboxStar')
    assert.equal(await p.getAttribute('#artLightboxStar', 'aria-pressed'), 'true')
    await p.locator('#artLightbox [data-close="artLightbox"]').click()

    // Omni-search finds traps and monsters
    await p.click('#omniBtn')
    await p.fill('#omniInput', 'василиск')
    assert.match(await p.innerText('#omniBody'), /Монстры \(\d+\)/i)
    await p.fill('#omniInput', 'коридор смерти')
    assert.match(await p.innerText('#omniBody'), /Ловушки \(\d+\)/i)
    await p.locator('#omniDialog [data-close="omniDialog"]').click()

    // Favorites shows both trap and monster with type filters
    await p.click('.bottom-nav [data-nav="favorites"]')
    assert.equal((await p.innerText('#navFavBadge')).trim(), '3')
    await p.click('[data-fav-type="trap"]')
    assert.equal(await p.locator('#favGrid article').count(), 1)
    await p.click('[data-fav-type="monster"]')
    assert.equal(await p.locator('#favGrid article').count(), 1)
    await p.locator('#favGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    await p.locator('#artLightbox [data-close="artLightbox"]').click()

    assert.deepEqual(errs, [], 'Zero page errors')
    console.log('PASS: 60 traps, 332 image-only monsters, lightbox, omni-search, favorites, and live 3.1.0 -> 3.2.0 upgrade')
  } finally {
    await b.close()
    try { fs.unlinkSync(upgradeFile) } catch {}
  }
})()
