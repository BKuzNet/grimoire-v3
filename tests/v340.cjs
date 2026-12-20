const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const JSZip = require('jszip')

;(async () => {
  // 1. Verify Shadow-RU.gpack 1.5.0 data integrity
  const zip = await JSZip.loadAsync(fs.readFileSync('private/Shadow-RU.gpack'), { checkCRC32: true })
  const manifest = JSON.parse(await zip.file('manifest.json').async('string'))
  const ref = JSON.parse(await zip.file('ru/reference.json').async('string'))
  assert.equal(manifest.version, '1.5.0', 'Pack version is 1.5.0')
  assert.equal(manifest.minAppVersion, '3.4.0', 'minAppVersion is 3.4.0')
  assert.equal(ref.traps.length, 60)
  for (const t of ref.traps) {
    assert.ok(t.img && t.img.startsWith('traps/'), 'Trap has img key: ' + t.id)
    assert.ok(zip.file('media/' + t.img + '.webp'), 'Trap WebP present in pack: ' + t.img)
  }
  assert.equal(ref.monsters.length, 332)
  for (const m of ref.monsters) {
    assert.ok(m.description && m.description.length > 20, 'Monster has visual description: ' + m.id)
    assert.equal(/\bЗдоровье\s+\d+|\bЗащита\s+\d+|\bСложность\s+\d+/.test(m.description), false, 'No stats leaked into monster description: ' + m.id)
  }

  // 2. Live 3.3.0 -> 3.4.0 HTML upgrade on same file:// path + full 3.4.0 UI verification
  const html330Path = path.resolve('..', 'Актуальное', '19 — Гримуар 3.0', '3.3.0', 'Grimoire-3.3.0.html')
  const html340Path = path.resolve('release', 'Grimoire-3.html')
  const hasPrev = fs.existsSync(html330Path)
  const workDir = path.resolve('.work')
  fs.mkdirSync(workDir, { recursive: true })
  const upgradeFile = path.join(workDir, 'upgrade-330-to-340.html')
  const upgradeUrl = pathToFileURL(upgradeFile).href
  fs.copyFileSync(hasPrev ? html330Path : html340Path, upgradeFile)

  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 800 } })
    const errs = []
    p.on('pageerror', e => errs.push(e.message))

    // Boot 3.3.0 and star a spell
    await p.goto(upgradeUrl)
    await p.waitForSelector('html[data-ready]', { timeout: 30000 })
    await p.locator('#catGrid .star-btn').first().click()

    // Upgrade in-place to 3.4.0
    fs.copyFileSync(html340Path, upgradeFile)
    await p.reload()
    await p.waitForSelector('html[data-ready]', { timeout: 30000 })

    // Verify pack upgraded to 1.5.0 & favorite preserved
    await p.click('#infoBtn')
    assert.match(await p.innerText('#packChoice'), /1\.5\.0/, 'Auto-upgraded pack to 1.5.0')
    await p.locator('#infoDialog [data-close="infoDialog"]').click()
    assert.equal((await p.innerText('#navFavBadge')).trim(), '1', 'Favorite preserved across 3.3.0 -> 3.4.0')

    // 3. Visual Artifact Fixes + full-card tap area (.card-foot opens card too)
    const tapHighlight = await p.evaluate(() => getComputedStyle(document.body).webkitTapHighlightColor)
    assert.equal(tapHighlight, 'rgba(0, 0, 0, 0)', 'WebKit tap highlight disabled')
    await p.locator('#catGrid .card-foot').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.equal(await p.locator('#detailCrumb').isVisible(), false, 'Truncated detailCrumb hidden on mobile')
    assert.equal(await p.locator('#detailDialog .sheet-handle').isVisible(), true, 'Sheet drag handle visible on mobile')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // 4. Illustrated Traps (60 visual cards + detail art hero)
    await p.click('.bottom-nav [data-nav="reference"]')
    await p.click('[data-ref-tab="traps"]')
    assert.equal(await p.locator('#trapGrid .trap-card').count(), 60, 'All 60 traps rendered as visual .trap-card')
    const trapImgOk = await p.locator('#trapGrid .trap-art-wrap img').first().evaluate(img => img.complete && img.naturalWidth > 0)
    assert.equal(trapImgOk, true, 'Trap illustration WebP loaded')
    await p.locator('#trapGrid .trap-art-wrap').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.equal(await p.locator('#detailBody .detail-art-btn.is-cond img').count(), 1, 'Trap detail shows hero illustration')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // 5. Monster Lightbox: non-stat description + gallery prev/next + high-contrast buttons
    await p.click('[data-ref-tab="monsters"]')
    await p.locator('#monsterGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    const firstMonster = (await p.innerText('#artLightboxTitle')).trim()
    assert.equal(await p.locator('#artLightboxDesc').isVisible(), true, 'Monster visual description shown in lightbox')
    assert.ok((await p.innerText('#artLightboxDesc')).trim().length > 25, 'Monster description non-empty')
    assert.equal(await p.locator('#artLightboxNav').isVisible(), true, 'Monster gallery nav bar visible')
    assert.equal((await p.innerText('#artLightboxPos')).trim(), '1 / 332')
    const btnColor = await p.locator('#artLightboxRotate').evaluate(el => getComputedStyle(el).color)
    assert.equal(btnColor, 'rgb(243, 239, 229)', 'Lightbox icon button has light contrast on dark background')
    await p.click('#artLightboxNext')
    assert.equal((await p.innerText('#artLightboxPos')).trim(), '2 / 332')
    const secondMonster = (await p.innerText('#artLightboxTitle')).trim()
    assert.notEqual(secondMonster, firstMonster, 'Gallery next button switched monster')
    await p.click('#artLightboxPrev')
    assert.equal((await p.innerText('#artLightboxPos')).trim(), '1 / 332')
    await p.locator('#artLightbox [data-close="artLightbox"]').click()

    // 6. Deities Relations & Feuds interactive graph (large portraits + zoom/pan) + dossier badges
    await p.click('[data-ref-tab="deities"]')
    await p.click('[data-deity-mode="graph"]')
    await p.waitForSelector('#deityGraphBox svg.dg-svg')
    assert.equal(await p.locator('#deityGraphBox .dg-node').count(), 25, '25 deity nodes rendered in pantheon graph')
    // Verify portraits are large (>= 48 CSS px) and zoom in button enlarges them further
    const portraitBefore = await p.locator('#dgCanvas .dg-node.is-focus circle').first().evaluate(el => el.getBoundingClientRect().width)
    assert.ok(portraitBefore >= 48, 'Focused deity portrait is large on mobile: ' + portraitBefore)
    await p.click('#dgZoomIn')
    const portraitAfter = await p.locator('#dgCanvas .dg-node.is-focus circle').first().evaluate(el => el.getBoundingClientRect().width)
    assert.ok(portraitAfter > portraitBefore * 1.15, 'Zoom-in button enlarges deity portraits')
    // Tap Sister Moon directly on the interactive zoomable canvas
    await p.click('#dgZoomReset')
    const moonPt = await p.evaluate(() => {
      const el = document.querySelector('#dgCanvas .dg-node[data-graph-deity="deity07"] circle')
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    })
    await p.mouse.click(moonPt.x, moonPt.y)
    assert.match(await p.innerText('#deityGraphBox .dg-focus-card h3'), /Сестра-Луна/)
    await p.click('[data-graph-filter="enemy"]')
    assert.match(await p.innerText('#deityGraphBox .dg-focus-card'), /Отец-Небо/)
    await p.locator('#deityGraphBox .dg-focus-card [data-open-kind="deity"]').click()
    await p.waitForSelector('#detailDialog[open]')
    assert.ok(await p.locator('#detailBody .deity-rel-chip').count() >= 3, 'Deity dossier renders interactive relation chips')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()
    await p.click('[data-deity-mode="cards"]')

    // 7. Interactive Borderlands Map: tap location -> highlight icon bounds + open POPUP dialog
    await p.click('[data-ref-tab="map"]')
    await p.waitForFunction(() => {
      const img = document.getElementById('mapImg')
      return img && img.complete && img.naturalWidth > 0 && document.querySelectorAll('#mapHotspots .map-zone').length === 45
    }, { timeout: 10000 })
    await p.click('#mapHintsBtn')
    assert.equal(await p.locator('#mapHotspots.show-hints').count(), 1, 'Map location hints toggled on')
    // Compute exact screen point of "Кость" (kost) inside #mapCanvas and tap it
    const tapPt = await p.evaluate(() => {
      const el = document.querySelector('#mapHotspots .map-zone[data-map-loc="kost"]')
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    })
    await p.mouse.click(tapPt.x, tapPt.y)
    await p.waitForSelector('#mapLocDialog[open]')
    assert.match(await p.innerText('#mapLocTitle'), /Кость/)
    assert.equal(await p.locator('#mapHotspots .map-zone.is-selected[data-map-loc="kost"]').count(), 1, 'Selected map icon highlighted')
    // Clicking "Приблизить" closes popup and keeps pill on map
    await p.click('#mapLocFocusBtn')
    assert.equal(await p.locator('#mapLocDialog[open]').count(), 0, 'Popup dialog closed after focus zoom')
    assert.equal(await p.locator('#mapLocPill').isVisible(), true, 'Floating pill visible on map after focus')
    await p.click('#mapPillOpen')
    await p.waitForSelector('#mapLocDialog[open]')
    await p.locator('#mapLocDialog [data-close="mapLocDialog"]').click()
    assert.equal(await p.locator('#mapLocDialog[open]').count(), 0, 'Map popup dialog closed cleanly')

    // 8. Conflict-free gestures: body swipe does NOT flip tabs; bottom-nav swipe DOES switch tabs
    await p.click('.bottom-nav [data-nav="catalog"]')
    await p.evaluate(() => {
      const shell = document.querySelector('main.shell')
      const mkTouch = (x, y) => new Touch({ identifier: 1, target: shell, clientX: x, clientY: y })
      shell.dispatchEvent(new TouchEvent('touchstart', { touches: [mkTouch(300, 300)], changedTouches: [mkTouch(300, 300)], bubbles: true }))
      shell.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mkTouch(120, 300)], bubbles: true }))
    })
    assert.equal(await p.getAttribute('.bottom-nav [data-nav="catalog"]', 'aria-pressed'), 'true', 'Page body swipe must NOT hijack tab switching')

    await p.evaluate(() => {
      const nav = document.querySelector('.bottom-nav')
      const mkTouch = (x, y) => new Touch({ identifier: 2, target: nav, clientX: x, clientY: y })
      nav.dispatchEvent(new TouchEvent('touchstart', { touches: [mkTouch(260, 760)], changedTouches: [mkTouch(260, 760)], bubbles: true }))
      nav.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mkTouch(120, 760)], bubbles: true }))
    })
    assert.equal(await p.getAttribute('.bottom-nav [data-nav="equipment"]', 'aria-pressed'), 'true', 'Bottom-nav bar swipe switches to next main tab cleanly')

    assert.deepEqual(errs, [], 'Zero page errors')
    console.log('PASS: 3.4.0 (60 trap arts, 332 monster descriptions + gallery nav, deity relations graph, 45-location interactive map, artifact fixes, live 3.3.0 -> 3.4.0 upgrade)')
  } finally {
    await b.close()
    try { fs.unlinkSync(upgradeFile) } catch {}
  }
})()
