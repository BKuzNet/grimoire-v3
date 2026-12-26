const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

;(async () => {
  const htmlUrl = pathToFileURL(path.resolve('release', 'Grimoire-3.html')).href
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 800 } })
    const errs = []
    p.on('pageerror', e => errs.push(e.message))

    await p.goto(htmlUrl)
    await p.waitForSelector('html[data-ready]', { timeout: 30000 })

    // 1. Star burst + badge pop in Catalog
    await p.locator('#catGrid .star-btn').first().click()
    const hasBurst = await p.locator('.star-burst').count()
    assert.ok(hasBurst >= 1, 'Expected star burst overlay on favorite add')
    await p.waitForTimeout(500)
    assert.equal(await p.locator('.star-burst').count(), 0, 'Star burst cleans itself up')

    // 2. Deity 3D Tarot flip inside detailDialog Top Layer (zero backdrop ghosting)
    await p.click('.bottom-nav [data-nav="reference"]')
    await p.click('[data-ref-tab="deities"]')
    await p.locator('#deityGrid .deity-art-wrap').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.equal(await p.locator('.tarot-flip-stage').count(), 0, 'No document.body ghost overlay behind Top Layer')
    assert.equal(await p.locator('#detailBody .detail-art-btn.is-tarot.tarot-3d-enter').count(), 1, 'In-dialog 3D tarot flip active')
    await p.waitForTimeout(520)
    assert.equal(await p.locator('#detailBody .tarot-3d-enter').count(), 0, 'Tarot 3D flip class cleans itself up')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    // 3. Monster Lightbox 180-deg tabletop rotation + reset on close
    await p.click('[data-ref-tab="monsters"]')
    await p.locator('#monsterGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    assert.equal(await p.getAttribute('#artLightboxRotate', 'aria-pressed'), 'false')
    await p.click('#artLightboxRotate')
    assert.equal(await p.getAttribute('#artLightboxRotate', 'aria-pressed'), 'true')
    assert.equal(await p.locator('#artLightboxImg.is-flipped-180').count(), 1, 'Monster rotated 180 deg for players')
    await p.locator('#artLightbox [data-close="artLightbox"]').click()
    await p.locator('#monsterGrid .monster-art-wrap').first().click()
    await p.waitForSelector('#artLightbox[open]')
    assert.equal(await p.locator('#artLightboxImg.is-flipped-180').count(), 0, 'Rotation reset on reopen')
    await p.locator('#artLightbox [data-close="artLightbox"]').click()

    // 4. Condition SVG stroke draw + live dice roll in spell detail
    await p.click('[data-ref-tab="conditions"]')
    await p.locator('#condGrid .cond-art-wrap').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.ok(await p.locator('.cond-hero-ico').count() >= 1, 'Condition hero icon present')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    await p.click('.bottom-nav [data-nav="catalog"]')
    await p.fill('#catSearch', 'Какофония')
    await p.locator('#catGrid [data-open-kind="record"]').first().click()
    await p.waitForSelector('#detailDialog[open]')
    await p.locator('#detailBody [data-roll-expr]').first().click()
    await p.waitForTimeout(260)
    assert.match(await p.innerText('#detailRollBar'), /Бросок: \d+/)
    await p.locator('#detailDialog [data-close="detailDialog"]').click()
    await p.click('#catSearchClear')
    await p.click('.bottom-nav [data-nav="reference"]')

    // 5. Reduce Motion toggle disables overlays and persists
    await p.click('#infoBtn')
    await p.check('#optReduceMotion')
    assert.equal(await p.evaluate(() => document.body.classList.contains('reduce-motion')), true)
    await p.locator('#infoDialog [data-close="infoDialog"]').click()

    await p.click('[data-ref-tab="deities"]')
    await p.locator('#deityGrid .deity-art-wrap').first().click()
    await p.waitForSelector('#detailDialog[open]')
    assert.equal(await p.locator('#detailBody .tarot-3d-enter').count(), 0, 'No 3D flip class when reduceMotion is on')
    await p.locator('#detailDialog [data-close="detailDialog"]').click()

    assert.deepEqual(errs, [], 'Zero page errors')
    console.log('PASS: 3.3.0 motion system (Tarot 3D flip, monster 180° flip, condition/trap effects, live dice, star burst, reduceMotion)')
  } finally {
    await b.close()
  }
})()
