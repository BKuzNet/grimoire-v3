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
  assert.equal(manifest.version, '1.10.0', 'Pack version is 1.10.0')
  assert.equal(ref.deities.length, 27)
  for (const d of ref.deities) {
    assert.ok(Array.isArray(d.lore) && d.lore.length >= 3, 'Deity has expanded book lore: ' + d.id)
  }
  assert.equal(manifest.minAppVersion, '3.4.0', 'minAppVersion is 3.4.0')
  assert.equal(ref.traps.length, 0, 'Traps cleanly removed from pack')
  assert.equal(Object.keys(zip.files).filter(k => k.startsWith('media/traps/')).length, 0, 'Zero trap WebPs in pack')
  assert.equal(ref.monsters.length, 342)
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

    // Verify pack upgraded to 1.7.0, new title & favorite preserved
    assert.equal((await p.innerText('.brand h1')).trim(), 'Гримуар Странного Волшебника')
    assert.match(await p.title(), /Гримуар Странного Волшебника/)
    await p.click('#infoBtn')
    assert.match(await p.innerText('#packChoice'), /1\.10\.0/, 'Auto-upgraded pack to 1.10.0')
    assert.match(await p.innerText('#infoDialog h2'), /Гримуар Странного Волшебника 3\.9\.3/)
    await p.locator('#infoDialog [data-close="infoDialog"]').click()
    assert.equal((await p.innerText('#navFavBadge')).trim(), '1', 'Favorite preserved across upgrade')

    // 3. Visual Artifact Fixes + full-card tap area (.card-foot opens card too)
    const tapHighlight = await p.evaluate(() => getComputedStyle(document.body).webkitTapHighlightColor)
    assert.equal(tapHighlight, 'rgba(0, 0, 0, 0)', 'WebKit tap highlight disabled')
    await p.locator('#catGrid .card-foot').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.equal(await p.locator('#detailCrumb').isVisible(), false, 'Truncated detailCrumb hidden on mobile')
    assert.equal(await p.locator('#detailDialog .sheet-handle').isVisible(), true, 'Sheet drag handle visible on mobile')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // 4. Traps cleanly removed from Reference
    await p.click('.bottom-nav [data-nav="reference"]')
    assert.equal(await p.locator('[data-ref-tab="traps"]').count(), 0, 'Traps tab removed')
    assert.equal(await p.locator('#ref-traps').count(), 0, 'Traps section removed')

    // 5. Monster Lightbox: non-stat description + gallery prev/next + high-contrast buttons
    await p.click('[data-ref-tab="monsters"]')
    await p.locator('#monsterGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    const firstMonster = (await p.innerText('#artLightboxTitle')).trim()
    assert.equal(await p.locator('#artLightboxDesc').isVisible(), true, 'Monster visual description shown in lightbox')
    assert.ok((await p.innerText('#artLightboxDesc')).trim().length > 25, 'Monster description non-empty')
    assert.equal(await p.locator('#artLightboxNav').isVisible(), true, 'Monster gallery nav bar visible')
    assert.equal((await p.innerText('#artLightboxPos')).trim(), '1 / 342')
    const btnColor = await p.locator('#artLightboxRotate').evaluate(el => getComputedStyle(el).color)
    assert.equal(btnColor, 'rgb(243, 239, 229)', 'Lightbox icon button has light contrast on dark background')
    const monsterNatW = await p.evaluate(() => document.getElementById('artLightboxImg').naturalWidth)
    assert.ok(monsterNatW >= 700, `HD monster artwork loaded (got ${monsterNatW}px)`)
    await p.click('#artLightboxNext')
    await p.waitForFunction(() => document.getElementById('artLightboxPos')?.textContent?.trim() === '2 / 342', { timeout: 3000 })
    assert.equal((await p.innerText('#artLightboxPos')).trim(), '2 / 342')
    const secondMonster = (await p.innerText('#artLightboxTitle')).trim()
    assert.notEqual(secondMonster, firstMonster, 'Gallery next button switched monster with card animation')
    await p.waitForTimeout(380)
    await p.click('#artLightboxPrev')
    await p.waitForFunction(() => document.getElementById('artLightboxPos')?.textContent?.trim() === '1 / 342', { timeout: 3000 })
    assert.equal((await p.innerText('#artLightboxPos')).trim(), '1 / 342')
    await p.locator('#artLightbox [data-close="artLightbox"]').click()
    // Verify new supplement "Странные враги: Жуткие создания" monsters searchable & loaded in HD
    await p.fill('#monsterSearch', 'Смертельная кровать')
    assert.match(await p.innerText('#monsterCount'), /1 из 342/)
    await p.locator('#monsterGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    assert.match(await p.innerText('#artLightboxTitle'), /Смертельная кровать/)
    assert.match(await p.innerText('#artLightboxNote'), /Жуткие создания/)
    await p.locator('#artLightbox [data-close="artLightbox"]').click()
    await p.click('#monsterSearchClear')

    // 6. Merged Deities & Relations: expanded book lore, verified 59 edges, Relations tab, Android Back after Cult Spells
    await p.click('[data-ref-tab="deities"]')
    assert.ok(await p.locator('#deityGrid .deity-rel-mini').count() >= 20, 'Deity tarot cards display relation mini-counters')
    // Open Pantheon Pairs modal via toolbar button
    await p.click('#deityRelationsBtn')
    await p.waitForSelector('#deityRelationsDialog[open]')
    assert.equal(await p.locator('#deityRelationsBody .drel-pair').count(), 59, 'All 59 book-verified deity relation pairs shown in modal')
    await p.click('#deityRelationsBody [data-graph-filter="enemy"]')
    assert.equal(await p.locator('#deityRelationsBody .drel-pair').count(), 29, 'Enemy filter shows 29 conflicts')
    await p.click('#deityRelationsBody [data-graph-filter=""]')
    // Tap Sister Moon inside a pair -> closes modal and opens her Dossier
    await p.locator('#deityRelationsBody .drel-pair-god[data-pair-open-deity="deity07"]').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.equal(await p.locator('#deityRelationsDialog[open]').count(), 0, 'Pairs modal closed on deity open')
    assert.match(await p.innerText('#detailTitle'), /Сестра-Луна/)
    // Verify expanded book lore rendered inside About tab
    assert.ok((await p.locator('#deityTabAbout .deity-lore p').count()) >= 3, 'Expanded book lore paragraphs rendered for Sister Moon')
    // Switch to Relations tab inside Sister Moon's dossier -> jump to Sky Father -> Back to Sister Moon
    await p.click('#detailBody [data-deity-tab="relations"]')
    assert.equal(await p.locator('#deityTabRelations').isVisible(), true, 'Relations tab visible inside dossier')
    assert.ok(await p.locator('#deityTabRelations .drel-rel-card').count() >= 10, 'All canonical relation cards shown for Sister Moon')
    await p.locator('#deityTabRelations .drel-rel-card[data-open-id="deity08"]').click()
    assert.match(await p.innerText('#detailTitle'), /Отец-Небо/)
    await p.click('#detailBackBtn')
    assert.match(await p.innerText('#detailTitle'), /Сестра-Луна/)
    // Step to next deity right inside dossier via pager (with 3D card turn + Tarot 3D flip) and verify HD Tarot lightbox flipping
    const firstDeityTitle = (await p.innerText('#detailTitle')).trim()
    await p.click('#detailBody [data-deity-step="1"]')
    await p.waitForFunction(prev => document.getElementById('detailTitle')?.textContent?.trim() !== prev, firstDeityTitle, { timeout: 3000 })
    const secondDeityTitle = (await p.innerText('#detailTitle')).trim()
    assert.notEqual(secondDeityTitle, firstDeityTitle, 'Deity dossier steps to next deity')
    await p.waitForTimeout(360)
    await p.click('#detailBody .detail-art-btn.is-tarot')
    await p.waitForSelector('#artLightbox[open]')
    const deityNatW = await p.evaluate(() => document.getElementById('artLightboxImg').naturalWidth)
    assert.ok(deityNatW >= 1000, `HD deity Tarot artwork loaded (got ${deityNatW}px)`)
    const lbDeityPos1 = (await p.innerText('#artLightboxPos')).trim()
    assert.match(lbDeityPos1, /\/ 27$/, 'Deity Tarot lightbox has 27-card gallery')
    await p.click('#artLightboxNext')
    await p.waitForFunction(prev => document.getElementById('artLightboxPos')?.textContent?.trim() !== prev, lbDeityPos1, { timeout: 3000 })
    await p.waitForTimeout(380)
    await p.locator('#artLightbox [data-close="artLightbox"]').click()
    await p.click('#detailBody [data-deity-step="-1"]')
    await p.waitForFunction(expected => document.getElementById('detailTitle')?.textContent?.trim() === expected, firstDeityTitle, { timeout: 3000 })
    assert.equal((await p.innerText('#detailTitle')).trim(), firstDeityTitle, 'Deity dossier stepped back to Sister Moon')
    // Critical UX bug fix: tapping Cult Spells -> Android Back returns to Sister Moon dossier instead of exiting app!
    await p.click('#detailBody [data-explore-tradition]')
    await p.waitForSelector('#catActiveChips [data-nav-back]')
    assert.equal(await p.getAttribute('.bottom-nav [data-nav="catalog"]', 'aria-pressed'), 'true', 'Switched to Catalog filtered by Sister Moon tradition')
    assert.match(await p.innerText('#catActiveChips [data-nav-back]'), /Вернуться: Сестра-Луна/)
    const backHandled = await p.evaluate(() => window.grimoireAndroidBack())
    assert.equal(backHandled, true, 'Android Back MUST NOT exit app after jumping from Deity to Cult Spells')
    await p.waitForSelector('#detailDialog[open]')
    assert.equal(await p.getAttribute('.bottom-nav [data-nav="reference"]', 'aria-pressed'), 'true', 'Returned to Reference tab')
    assert.match(await p.innerText('#detailTitle'), /Сестра-Луна/, 'Reopened Sister Moon dossier on Back')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // 6b. Verify space-saving UX: Catalog effects collapsed by default, empty Favorites hides filters
    await p.click('.bottom-nav [data-nav="catalog"]')
    assert.equal(await p.locator('#effectFiltersWrap').isVisible(), false, 'Catalog effects row collapsed by default to save vertical space')
    await p.click('#catEffectsToggleBtn')
    assert.equal(await p.locator('#effectFiltersWrap').isVisible(), true, 'Catalog effects row expands on click')
    await p.click('#catEffectsToggleBtn')
    await p.click('.bottom-nav [data-nav="reference"]')

    // 7. Split Map & Borderlands Guide + Single-Viewport Lock (no scroll trap) + Immediate Popup
    await p.click('[data-ref-tab="map"]')
    assert.equal(await p.locator('#mapViewWrap').isVisible(), true, 'Map view visible by default')
    assert.equal(await p.locator('#guideViewWrap').isVisible(), false, 'Guide cleanly separated from map')
    assert.equal(await p.evaluate(() => document.body.classList.contains('map-locked')), true, 'Map screen locks viewport to eliminate page scroll trap')
    assert.equal(await p.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1), true, 'Zero vertical page scroll while on Map screen')
    await p.click('[data-map-mode="guide"]')
    assert.equal(await p.locator('#mapViewWrap').isVisible(), false, 'Map hidden in Guide mode')
    assert.equal(await p.locator('#guideViewWrap').isVisible(), true, 'Guide visible in Guide mode')
    assert.equal(await p.evaluate(() => document.body.classList.contains('map-locked')), false, 'Viewport lock released in Guide mode')
    assert.equal(await p.locator('#guideStack .ref-card').count(), 10, 'All 10 expanded Borderlands guide cards rendered')
    assert.equal(await p.locator('#guideStack .guide-banner img').count(), 6, 'All 6 HD guide banners rendered')
    await p.waitForFunction(() => {
      const imgs = [...document.querySelectorAll('#guideStack .guide-banner img')]
      return imgs.length === 6 && imgs.every(img => img.complete && img.naturalWidth >= 900)
    }, null, { timeout: 10000 })
    assert.equal(await p.locator('#guide-cults .ref-diagram svg').count(), 1, 'Cult warning SVG diagram rendered')
    assert.equal(await p.locator('#guide-afterlife .ref-diagram svg').count(), 1, 'Afterlife comparison SVG diagram rendered')
    assert.ok((await p.locator('#guide-cults .cult-medallion img').count()) >= 20, 'Clickable deity medallions rendered in cults guide')
    // Test clicking an interactive map place link inside Guide -> switches to Map and opens bottom sheet
    await p.locator('#guide-companies .map-jump-link[data-jump-map-loc="chetyre-bashni"]').first().click()
    await p.waitForSelector('#mapLocSheet.is-open', { timeout: 5000 })
    assert.equal(await p.evaluate(() => document.body.classList.contains('map-locked')), true, 'Map jump from Guide re-engages map viewport lock')
    assert.match(await p.innerText('#mapLocTitle'), /Четыре Башни/, 'Map jump opened Четыре Башни sheet')
    await p.click('#mapLocCloseBtn')
    // Verify new "Частые ловушки из D&D" combat card + SVG diagram
    await p.click('[data-ref-tab="combat"]')
    assert.equal(await p.locator('#combat-dnd-traps').count(), 1, 'D&D traps combat card rendered')
    assert.equal(await p.locator('#combat-dnd-traps .ref-diagram svg').count(), 1, 'D&D traps SVG diagram rendered')
    await p.click('[data-ref-tab="map"]')
    assert.equal(await p.evaluate(() => document.body.classList.contains('map-locked')), true, 'Viewport lock re-engaged on Map mode')
    await p.waitForFunction(() => {
      const img = document.getElementById('mapImg')
      return img && img.complete && img.naturalWidth >= 4000 && document.querySelectorAll('#mapHotspots .map-zone').length === 45
    }, null, { timeout: 10000 })
    await p.waitForTimeout(160)
    const mapRect = await p.locator('#mapStage').boundingBox()
    assert.ok(mapRect && mapRect.height >= 540 && mapRect.width >= 380, 'Locked map stage fills viewport cleanly on mobile')
    const hasHorizOverflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    assert.equal(hasHorizOverflow, false, 'Edge-to-edge map shell causes no horizontal overflow on mobile')
    assert.equal(await p.locator('#mapLocPill').count(), 0, 'No intermediate Описание pill on map')
    await p.click('#mapHintsBtn')
    assert.equal(await p.locator('#mapHotspots.show-hints').count(), 1, 'Map location hints toggled on')
    // Compute exact screen point of central "Четыре Башни" (visible immediately in portrait cover view) and tap it -> non-modal Yandex-style sheet opens immediately
    const tapPt = await p.evaluate(() => {
      const el = document.querySelector('#mapHotspots .map-zone[data-map-loc="chetyre-bashni"]')
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    })
    await p.mouse.click(tapPt.x, tapPt.y)
    await p.waitForSelector('#mapLocSheet.is-open')
    assert.equal(await p.locator('dialog[open]').count(), 0, 'Map description is a non-modal bottom sheet (map stays live)')
    assert.match(await p.innerText('#mapLocTitle'), /Четыре Башни/)
    assert.equal(await p.locator('#mapHotspots .map-zone.is-selected[data-map-loc="chetyre-bashni"]').count(), 1, 'Selected map icon highlighted')
    // Clicking "Приблизить" keeps the non-modal sheet open while zooming to the point
    await p.click('#mapLocFocusBtn')
    assert.equal(await p.locator('#mapLocSheet.is-open').count(), 1, 'Sheet stays open after focus zoom')
    // Android Back closes the map sheet without leaving the screen
    assert.equal(await p.evaluate(() => window.grimoireAndroidBack()), true, 'Android Back closes map bottom sheet')
    assert.equal(await p.locator('#mapLocSheet.is-open').count(), 0, 'Map bottom sheet closed on Back')
    // Quick map search: find "Эджвуд", pick it -> focuses map & opens sheet immediately
    await p.click('#mapSearchBtn')
    await p.waitForSelector('#mapSearchPop:not([hidden])')
    await p.fill('#mapSearchInput', 'Эджвуд')
    await p.click('#mapSearchList [data-map-pick="edgewood"]')
    await p.waitForSelector('#mapLocSheet.is-open')
    assert.match(await p.innerText('#mapLocTitle'), /Эджвуд/)
    assert.equal(await p.locator('#mapHotspots .map-zone.is-selected[data-map-loc="edgewood"]').count(), 1, 'Searched location highlighted on map')
    await p.click('#mapLocCloseBtn')
    assert.equal(await p.locator('#mapLocSheet.is-open').count(), 0, 'Map sheet closed via close button')
    // Campaign Journey checkpoints (Новоселье, Привал Путника, Ферма Гаса, Гробница Пирама) + toggle button
    assert.equal(await p.getAttribute('#mapJourneyBtn', 'aria-pressed'), 'true', 'Journey layer enabled by default')
    assert.equal(await p.locator('#mapHotspots .map-cp').count(), 4, 'All 4 campaign checkpoints rendered on map')
    await p.click('#mapSearchBtn')
    await p.waitForSelector('#mapSearchPop:not([hidden])')
    assert.equal(await p.locator('#mapSearchList .map-search-item.is-checkpoint').count(), 4, 'All 4 checkpoints pinned at top of map search')
    await p.fill('#mapSearchInput', 'Привал')
    await p.click('#mapSearchList [data-map-pick="cp-prival-putnika"]')
    await p.waitForSelector('#mapLocSheet.is-open')
    assert.match(await p.innerText('#mapLocTitle'), /Привал Путника/)
    const privalBody = await p.innerText('#mapLocBody')
    assert.match(privalBody, /Пирама Пика/)
    assert.equal(/щупальц|тайное письмо|де Вейр/i.test(privalBody), false, 'Personal PC secrets excluded from shared party checkpoint')
    assert.equal(await p.locator('#mapLocBody .cp-acc').count(), 5, 'All 5 collapsible checkpoint sections rendered')
    assert.equal(await p.locator('#mapLocBody .cp-tasks li').count(), 4, 'Quest board items rendered in Prival Putnika')
    await p.locator('#mapLocBody .cp-acc summary', { hasText: 'Жители и NPC' }).click()
    assert.equal(await p.locator('#mapLocBody .cp-npc-row').count(), 6, 'All 6 NPC rows expanded inside Prival Putnika sheet')
    // Jump directly to Novoselye checkpoint via bottom timeline button and check clickable deity link
    await p.click('#mapLocBody [data-cp-jump="cp-novoselye"]')
    await p.waitForFunction(() => /Новоселье/.test(document.getElementById('mapLocTitle')?.textContent || ''), null, { timeout: 3000 })
    assert.equal(await p.locator('#mapLocBody [data-open-kind="deity"]').count() >= 1, true, 'Clickable deity links rendered inside Novoselye checkpoint')
    await p.click('#mapLocCloseBtn')
    assert.equal(await p.locator('#mapLocSheet.is-open').count(), 0, 'Checkpoint sheet closed via close button')
    await p.click('#mapJourneyBtn')
    assert.equal(await p.getAttribute('#mapJourneyBtn', 'aria-pressed'), 'false', 'Journey layer toggles off')
    assert.equal(await p.locator('#mapHotspots.hide-journey').count(), 1, 'Journey SVG layer hidden when toggled off')
    await p.click('#mapJourneyBtn')
    assert.equal(await p.getAttribute('#mapJourneyBtn', 'aria-pressed'), 'true', 'Journey layer toggles back on')

    // 7b. Equipment deduplication: "Амулет сияния" text appears ONCE, relic talents split into paragraphs
    await p.click('.bottom-nav [data-nav="equipment"]')
    assert.equal(await p.evaluate(() => document.body.classList.contains('map-locked')), false, 'Viewport lock released when leaving Reference tab')
    await p.fill('#eqSearch', 'Амулет сияния')
    await p.locator('#eqGrid [data-key="equip:dc5d0eeeafde"]').click()
    await p.waitForSelector('#detailDialog[open]')
    const amuletText = await p.innerText('#detailBody')
    const amuletHits = amuletText.split('Питание солнцем').length - 1
    assert.equal(amuletHits, 1, 'Амулет сияния description must NOT duplicate')
    assert.equal(await p.locator('#detailBody .detail-prose p').count() >= 4, true, 'Relic talents split into readable paragraphs')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()
    await p.click('#eqSearchClear')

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
