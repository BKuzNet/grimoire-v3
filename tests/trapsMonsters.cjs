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
  assert.match(manifest.version, /^1\.(?:[4-9]|[1-9]\d+)\.\d+$/)
  assert.equal(ref.traps.length, 0, 'Traps removed from pack')
  assert.equal(Object.keys(zip.files).filter(k => k.startsWith('media/traps/')).length, 0, 'No trap media in pack')
  assert.equal(ref.monsters.length, 342, 'Expected 342 monsters')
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

    // Verify auto-upgrade to pack 1.7.0 & preserved favorite
    await p.click('#infoBtn')
    assert.match(await p.innerText('#packChoice'), /1\.(?:[4-9]|[1-9]\d+)\.\d+/, 'Auto-upgraded pack to 1.4.0+')
    assert.match(await p.innerText('#aboutCoverage'), /342 монстров/)
    assert.equal(/ловуш/i.test(await p.innerText('#aboutCoverage')), false, 'No traps mentioned in coverage')
    await p.locator('#infoDialog [data-close="infoDialog"]').click()
    assert.equal((await p.innerText('#navFavBadge')).trim(), '1', 'Favorite preserved across upgrade')

    // Check 5 reference subtabs at 360px (no horizontal overflow, no Traps tab)
    await p.click('.bottom-nav [data-nav="reference"]')
    assert.equal(await p.locator('[data-ref-tab="traps"]').count(), 0, 'Traps subtab removed')
    const subtabsOverflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    assert.equal(subtabsOverflow, false, 'No horizontal overflow on 360px with 5 reference subtabs')

    // Monsters tab (image-only gallery + lightbox)
    await p.click('[data-ref-tab="monsters"]')
    assert.match(await p.innerText('#monsterCount'), /342 из 342/)
    assert.equal(await p.locator('#monsterGrid .monster-card').count(), 48, 'Initial lazy page of 48 monsters')
    assert.match(await p.innerText('#monsterMoreBtn'), /294/)
    await p.fill('#monsterSearch', 'Василиск')
    assert.match(await p.innerText('#monsterCount'), /1 из 342/)
    await p.waitForFunction(() => {
      const img = document.querySelector('#monsterGrid img')
      return Boolean(img && img.complete && img.naturalWidth > 0)
    }, { timeout: 5000 })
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

    // Omni-search finds monsters and has no traps
    await p.click('#omniBtn')
    await p.fill('#omniInput', 'василиск')
    assert.match(await p.innerText('#omniBody'), /Монстры \(\d+\)/i)
    assert.equal(await p.locator('[data-omni-action="traps"]').count(), 0)
    await p.locator('#omniDialog [data-close="omniDialog"]').click()

    // Favorites shows monster with type filter
    await p.click('.bottom-nav [data-nav="favorites"]')
    assert.equal((await p.innerText('#navFavBadge')).trim(), '2')
    await p.click('[data-fav-type="monster"]')
    assert.equal(await p.locator('#favGrid article').count(), 1)
    await p.locator('#favGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    await p.locator('#artLightbox [data-close="artLightbox"]').click()

    assert.deepEqual(errs, [], 'Zero page errors')
    console.log('PASS: 342 monsters, no traps, lightbox, omni-search, favorites, and live upgrade')
  } finally {
    await b.close()
    try { fs.unlinkSync(upgradeFile) } catch {}
  }
})()
