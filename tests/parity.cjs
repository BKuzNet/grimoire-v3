'use strict';
const { spawn } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

const ROOT=path.resolve(__dirname,'..'),WORK=path.join(ROOT,'.work')
fs.mkdirSync(WORK,{recursive:true})
const PREVIEW=path.join(ROOT,'personal')
const HTML_FILE=path.join(ROOT,'release','Grimoire-3.html')
const BROWSER = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(p => fs.existsSync(p));

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function startStaticServer(dir) {
  const mimes = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.webp': 'image/webp', '.json': 'application/json' };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const full = path.join(dir, rel);
    if (!full.startsWith(dir) || !fs.existsSync(full)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': mimes[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

(async () => {
  const browser=await require('playwright').chromium.launch({headless:true,channel:'chrome'})
  const page=await browser.newPage()
  const cdp=await page.context().newCDPSession(page)
  cdp.eval=expr=>page.evaluate(expr)
  cdp.screenshot=async file=>fs.writeFileSync(file,Buffer.from((await cdp.send('Page.captureScreenshot',{format:'png'})).data,'base64'))
  cdp.events=[]
  page.on('pageerror',e=>{console.log(e);cdp.events.push({method:'Runtime.exceptionThrown',message:String(e)})})
  let server
  try{
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });

    const htmlUrl = pathToFileURL(HTML_FILE).href;
    const datasets={records:[{id:'468b0b53dec9',name:'Какофония'},{kind:'Талант',id:'0e85f6db5ac6'}]};
    const sampleSpell = datasets.records.find(r => r.name === 'Какофония') || datasets.records[0];
    const sampleTalent = datasets.records.find(r => r.kind === 'Талант') || datasets.records[1];

    // 1. Test standalone HTML + v1 -> v2 migration
    await page.goto(htmlUrl);
    await page.waitForSelector('html[data-ready]',{timeout:6000});
    await cdp.eval(`localStorage.setItem('shadow-grimoire-ux-v1', ${JSON.stringify(JSON.stringify({
      version: 1, theme: 'dark', largeText: false,
      favorites: [sampleSpell.id, sampleTalent.id],
      tagOverrides: { [sampleSpell.id]: ['Урон', 'Область'] },
      profiles: [{ id: 'first', name: 'Тест', learned: [sampleSpell.id] }]
    }))})`);
    await page.reload();
    await page.waitForSelector('html[data-ready]',{timeout:6000});

    const migrated = await cdp.eval(`({
      theme: document.documentElement.dataset.theme,
      favBadge: document.getElementById('navFavBadge').textContent,
      catCount: document.getElementById('catCount').textContent
    })`);
    assert.equal(migrated.theme, 'dark', 'v1 theme migrated');
    assert.equal(migrated.favBadge, '2', '2 v1 favorites migrated');
    assert.match(migrated.catCount, /2300/, '2300 catalog entries');

    // Switch to light theme for daylight checks & screenshots
    await cdp.eval(`document.getElementById('themeBtn').click()`);
    await sleep(150);

    // Check 1-line categories + zero overflow on 360px
    const layout360 = await cdp.eval(`(async () => {
      const lines = id => new Set([...document.querySelectorAll('#'+id+' button')].map(b => Math.round(b.getBoundingClientRect().top))).size;
      const ov = id => document.getElementById(id).scrollWidth > document.getElementById(id).clientWidth + 2;
      return { catLines: lines('catGroups'), catOv: ov('catGroups'), useLines: lines('catUsage'), docOv: document.documentElement.scrollWidth > window.innerWidth + 2 };
    })()`);
    assert.equal(layout360.catLines, 1, 'catGroups single line on 360px');
    assert.equal(layout360.catOv, false, 'catGroups no overflow on 360px');
    assert.equal(layout360.useLines, 1, 'catUsage single line on 360px');
    assert.equal(layout360.docOv, false, 'No horizontal overflow on 360px');
    await cdp.screenshot(path.join(WORK, 'v3-catalog-mobile.png'));

    // Check scroll stability on filter click
    const scrollStable = await cdp.eval(`(async () => {
      window.scrollTo(0, 140);
      await new Promise(r => setTimeout(r, 40));
      document.querySelector('[data-cat-tag="Урон"]').click();
      await new Promise(r => setTimeout(r, 80));
      const y = window.scrollY;
      document.querySelector('[data-cat-tag="Урон"]').click();
      return y;
    })()`);
    assert.ok(Math.abs(scrollStable - 140) < 15, 'Scroll stayed stable on filter: ' + scrollStable);

    // Fuzzy search ("сестра луна") + cross-section hint
    const crossTxt = await cdp.eval(`(async () => {
      const inp = document.getElementById('catSearch');
      inp.value = 'сестра луна';
      inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      const box = document.getElementById('catCrossHints');
      const txt = box.hidden ? '' : box.textContent;
      document.getElementById('catSearchClear').click();
      return txt;
    })()`);
    assert.match(crossTxt, /Божества/, 'Cross-section hint for Sister Moon');

    // Open Какофония -> clickable dice roll -> real mouse click on Copy -> click condition link -> check art & Back stack
    console.log('[QA] testing detail dialog, dice roller, copy, and condition stack...');
    const copyBox = await cdp.eval(`(async () => {
      const inp = document.getElementById('catSearch');
      inp.value = 'Предательство костей'; inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      document.querySelector('#catGrid .card-open').click(); await new Promise(r=>setTimeout(r,100));
      const diceBtn = document.querySelector('#detailBody .dice-link');
      let rollTxt = '';
      if (diceBtn) { diceBtn.click(); rollTxt = document.getElementById('detailRollBar').textContent; }
      document.querySelector('#detailDialog [data-close="detailDialog"]').click();
      inp.value = 'Какофония'; inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      document.querySelector('#catGrid .card-open').click(); await new Promise(r=>setTimeout(r,100));
      const r = document.getElementById('detailCopyBtn').getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), rollTxt };
    })()`);
    assert.match(copyBox.rollTxt, /Бросок:\s*\d+/, 'Clickable dice roll bar works: ' + copyBox.rollTxt);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: copyBox.x, y: copyBox.y, button: 'left', clickCount: 1 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: copyBox.x, y: copyBox.y, button: 'left', clickCount: 1 });
    await sleep(150);
    const spellStack = await cdp.eval(`(async () => {
      const copyLbl = document.getElementById('detailCopyBtn').textContent;
      const condBtn = document.querySelector('#detailBody .term-link[data-open-kind="cond"]');
      condBtn.click();
      await new Promise(r => setTimeout(r, 120));
      const img = document.querySelector('#detailBody img');
      if (img) { img.loading = 'eager'; await Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 800))]); }
      const backVisible = !document.getElementById('detailBackBtn').hidden;
      const condImgOk = Boolean(img && img.complete && img.naturalWidth > 0);
      document.getElementById('detailBackBtn').click();
      const restoredTitle = document.getElementById('detailTitle').textContent;
      document.querySelector('#detailDialog [data-close="detailDialog"]').click();
      document.getElementById('catSearchClear').click();
      return { copyLbl, backVisible, condImgOk, restoredTitle };
    })()`);
    console.log('[QA] spellStack:', spellStack);
    assert.match(spellStack.copyLbl, /Скопировано/);
    assert.equal(spellStack.backVisible, true);
    assert.equal(spellStack.condImgOk, true);
    assert.equal(spellStack.restoredTitle, 'Какофония');

    // NEW v2.1: Omni-Search (search "луна" -> Abilities + Deities + etc.)
    console.log('[QA] testing omni-search...');
    const omniRes = await cdp.eval(`(async () => {
      document.getElementById('omniBtn').click();
      const inp = document.getElementById('omniInput');
      inp.value = 'луна'; inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      const groups = [...document.querySelectorAll('#omniBody .omni-group-head h4')].map(h => h.textContent);
      return { open: document.getElementById('omniDialog').open, groups };
    })()`);
    assert.equal(omniRes.open, true);
    assert.ok(omniRes.groups.some(g => g.includes('Способности')), 'Omni finds abilities');
    assert.ok(omniRes.groups.some(g => g.includes('Божества')), 'Omni finds deities');
    await sleep(100);
    await cdp.screenshot(path.join(WORK, 'v3-omni-mobile.png'));
    await cdp.eval(`document.getElementById('omniDialog').close()`);

    // NEW v2.1: Paths & Traditions Browser (Остеомант + Остеомантия from new supplement!)
    console.log('[QA] testing paths & traditions progression browser...');
    const pathTreeRes = await cdp.eval(`(async () => {
      document.getElementById('browsePathsBtn').click();
      const s = document.getElementById('browseSearch');
      s.value = 'Остеомант'; s.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      document.querySelector('#browseBody [data-browse-select="Остеомант"]').click();
      const stages = [...document.querySelectorAll('#browseBody .tree-stage-title')].map(x => x.textContent);
      const rows = document.querySelectorAll('#browseBody .tree-row').length;
      return { title: document.getElementById('browseTitle').textContent, stages, rows };
    })()`);
    assert.equal(pathTreeRes.title, 'Остеомант');
    assert.deepEqual(pathTreeRes.stages, ['Уровень 7', 'Уровень 8', 'Уровень 10']);
    assert.equal(pathTreeRes.rows, 6);
    await sleep(100);
    await cdp.screenshot(path.join(WORK, 'v3-browse-tree-mobile.png'));

    const tradTreeRes = await cdp.eval(`(async () => {
      document.getElementById('browseDialog').close();
      document.getElementById('browseTraditionsBtn').click();
      const countTxt = document.getElementById('browseTitle').textContent;
      const s = document.getElementById('browseSearch');
      s.value = 'Остеомантия'; s.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      document.querySelector('#browseBody [data-browse-select="Остеомантия"]').click();
      const stages = [...document.querySelectorAll('#browseBody .tree-stage-title')].map(x => x.textContent);
      const rows = document.querySelectorAll('#browseBody .tree-row').length;
      document.getElementById('browseDialog').close();
      return { countTxt, stages, rows };
    })()`);
    assert.match(tradTreeRes.countTxt, /44/);
    assert.equal(tradTreeRes.rows, 14, '14 Osteomancy spells');
    assert.ok(tradTreeRes.stages.some(x => x.includes('новичка')) && tradTreeRes.stages.some(x => x.includes('мастера')));

    // NEW v2.1: Check Atomie supplement spell ("Хитрая ловушка")
    const atomieRes = await cdp.eval(`(async () => {
      const inp = document.getElementById('catSearch');
      inp.value = 'Хитрая ловушка'; inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      const txt = document.getElementById('catGrid').textContent;
      document.getElementById('catSearchClear').click();
      return txt;
    })()`);
    assert.match(atomieRes, /Хитрая ловушка/, 'Atomie supplement spell present');

    // TAB 2: Equipment (226 + Golden Ambrosia + Eye of Amphisbaena)
    const eqRes = await cdp.eval(`(async () => {
      document.querySelector('.bottom-nav [data-nav="equipment"]').click();
      const total = document.getElementById('eqCount').textContent;
      const inp = document.getElementById('eqSearch');
      inp.value = 'Глаз амфисбены'; inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      const amphTxt = document.getElementById('eqGrid').textContent;
      inp.value = 'Золотая амброзия'; inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      const gridTxt = document.getElementById('eqGrid').textContent;
      document.querySelector('#eqGrid .star-btn').click();
      document.querySelector('#eqGrid .card-open').click(); await new Promise(r=>setTimeout(r,100));
      const detailTxt = document.getElementById('detailBody').textContent;
      const condLinks = document.querySelectorAll('#detailBody .term-link[data-open-kind="cond"]').length;
      document.querySelector('#detailDialog [data-close="detailDialog"]').click();
      document.getElementById('eqSearchClear').click();
      return { total, amphTxt, gridTxt, detailTxt, condLinks };
    })()`);
    assert.match(eqRes.total, /376/);
    assert.match(eqRes.amphTxt, /Глаз амфисбены/);
    assert.match(eqRes.gridTxt, /Золотая амброзия/);
    assert.match(eqRes.detailTxt, /Поля Радости/);
    assert.ok(eqRes.condLinks >= 4, 'Ambrosia has clickable conditions: ' + eqRes.condLinks);

    // TAB 3: Conditions (18)
    console.log('[QA] testing conditions...');
    const condRes = await cdp.eval(`(async () => {
      document.querySelector('.bottom-nav [data-nav="reference"]').click();
      await new Promise(r => setTimeout(r, 150));
      const imgs = [...document.querySelectorAll('#condGrid img')];
      imgs.forEach(i => { i.loading = 'eager'; });
      await Promise.race([Promise.all(imgs.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2000))]);
      document.querySelector('#condGrid .star-btn').click();
      return { count: document.getElementById('condCount').textContent, hasBuried: document.getElementById('condGrid').textContent.includes('Погребенный'), loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length };
    })()`);
    console.log('[QA] condRes:', condRes);
    assert.match(condRes.count, /18 из 18/);
    assert.equal(condRes.hasBuried, true);
    assert.equal(condRes.loaded, 18);
    await cdp.screenshot(path.join(WORK, 'v3-conditions-mobile.png'));

    // Reference -> Deities (27)
    console.log('[QA] testing deities...');
    const deityRes = await cdp.eval(`(async () => {
      document.querySelector('[data-ref-tab="deities"]').click();
      await new Promise(r => setTimeout(r, 200));
      const imgs = [...document.querySelectorAll('#deityGrid img')];
      imgs.forEach(i => { i.loading = 'eager'; });
      await Promise.race([Promise.all(imgs.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2500))]);
      return { count: document.getElementById('deityCount').textContent, loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length };
    })()`);
    console.log('[QA] deityRes:', deityRes);
    assert.match(deityRes.count, /27 из 27/);
    assert.equal(deityRes.loaded, 27);
    await cdp.screenshot(path.join(WORK, 'v3-deities-mobile.png'));

    // Open Sister Moon -> check detail screenshot + deity cross-link + cult jump
    await cdp.eval(`(async () => {
      const inp = document.getElementById('deitySearch');
      inp.value = 'Сестра-Луна'; inp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      document.querySelector('#deityGrid .star-btn').click();
      document.querySelector('#deityGrid .deity-card-body').click();
      await new Promise(r => setTimeout(r, 120));
    })()`);
    await cdp.screenshot(path.join(WORK, 'v3-deity-detail-mobile.png'));
    const deityJump = await cdp.eval(`(async () => {
      const rel = document.querySelector('#detailBody .term-link[data-open-kind="deity"]');
      rel.click();
      const jumpedName = document.getElementById('detailTitle').textContent;
      document.getElementById('detailBackBtn').click();
      document.querySelector('[data-explore-tradition="Сестра-Луна"]').click();
      const catVisible = !document.getElementById('view-catalog').hidden;
      const chips = document.getElementById('catActiveChips').textContent;
      document.getElementById('catResetBtn').click();
      return { jumpedName, catVisible, chips };
    })()`);
    assert.ok(deityJump.jumpedName.length > 2);
    assert.equal(deityJump.catVisible, true);
    assert.match(deityJump.chips, /Сестра-Луна/);

    // Reference -> Rules (Boon/Bane + 6 Combat + 5 Survival + Areas + Magic + Wild Magic) + Map & 5 Borderlands Guide cards
    const combatMap = await cdp.eval(`(async () => {
      document.querySelector('.bottom-nav [data-nav="reference"]').click();
      document.querySelector('[data-ref-tab="combat"]').click();
      const cards = document.querySelectorAll('#combatStack .ref-card').length;
      document.querySelector('[data-boon-delta="1"]').click();
      document.querySelector('[data-boon-delta="1"]').click();
      document.querySelector('[data-bane-delta="1"]').click();
      const boonSum = document.getElementById('boonSummary').textContent;
      document.getElementById('boonRollBtn').click();
      const boonOut = document.getElementById('boonRollOut').textContent;
      document.getElementById('rollWildBtn').click();
      const wildTxt = document.getElementById('wildRollBox').textContent;
      return { cards, boonSum, boonOut, wildTxt };
    })()`);
    assert.ok(combatMap.cards >= 15, '15+ rules cards (boon + 6 combat + 5 survival + areas + magic + wild): ' + combatMap.cards);
    assert.match(combatMap.boonSum, /1 преим/);
    assert.match(combatMap.boonOut, /Итог:\s*\d+/);
    assert.match(combatMap.wildTxt, /Выпало \d+ на к20/);
    await sleep(100);
    await cdp.screenshot(path.join(WORK, 'v3-rules-boon-mobile.png'));

    const mapGuide = await cdp.eval(`(async () => {
      document.querySelector('[data-ref-tab="map"]').click();
      await new Promise(r => setTimeout(r, 350));
      const m = document.getElementById('mapImg');
      if (m) await m.decode().catch(() => {});
      const mapW = m?.naturalWidth || 0;
      document.querySelector('[data-map-mode="guide"]')?.click();
      await new Promise(r => setTimeout(r, 80));
      const guideCards = document.querySelectorAll('#guideStack .ref-card').length;
      const gInp = document.getElementById('guideSearch');
      gInp.value = 'Сайм'; gInp.dispatchEvent(new Event('input')); await new Promise(r=>setTimeout(r,120));
      const filteredGuide = document.querySelectorAll('#guideStack .ref-card').length;
      document.getElementById('guideSearchClear').click();
      return { mapW, guideCards, filteredGuide };
    })()`);
    assert.equal(mapGuide.mapW, 4096);
    assert.equal(mapGuide.guideCards, 10, '10 expanded Borderlands guide cards under map');
    assert.equal(mapGuide.filteredGuide, 1, 'Guide search narrows to Saim Green');
    await cdp.eval(`document.querySelector('.guide-section').scrollIntoView()`);
    await sleep(100);
    await cdp.screenshot(path.join(WORK, 'v3-guide-map-mobile.png'));

    // TAB 4: Favorites (mixed types, markers, custom card, inline undo)
    const favRes = await cdp.eval(`(async () => {
      document.querySelector('.bottom-nav [data-nav="favorites"]').click();
      const before = document.getElementById('favCount').textContent;
      document.getElementById('favMarkersToggle').click();
      const dots = document.querySelectorAll('#favGrid .marker-dot').length;
      document.querySelector('#favGrid .marker-dot').click();
      const resetVis = !document.getElementById('favMarkersReset').hidden;
      document.getElementById('favAddCustomBtn').click();
      document.getElementById('customCardName').value = 'Кольцо лунной росы';
      document.getElementById('customCardCategory').value = 'Снаряжение';
      document.getElementById('customCardUses').value = '2';
      document.getElementById('customCardText').value = 'Светится в темноте, 1 преимущество на Волю.';
      document.getElementById('customCardForm').requestSubmit();
      const afterCustom = document.getElementById('favCount').textContent;
      return { before, dots, resetVis, afterCustom };
    })()`);
    assert.match(favRes.before, /5 из 5/);
    assert.ok(favRes.dots >= 2);
    assert.equal(favRes.resetVis, true);
    assert.match(favRes.afterCustom, /6 из 6/);
    await sleep(200);
    await cdp.screenshot(path.join(WORK, 'v3-favorites-mobile.png'));

    const undoRes = await cdp.eval(`(async () => {
      document.querySelector('#favGrid .star-btn').click();
      const undoVis = Boolean(document.querySelector('.undo-inline'));
      document.querySelector('[data-restore-fav]').click();
      // Test Pin to top & Reorder
      const beforeFirst = document.querySelector('#favGrid article').dataset.key;
      const lastCard = [...document.querySelectorAll('#favGrid article')].at(-1);
      const lastKey = lastCard.dataset.key;
      lastCard.querySelector('[data-pin-key]').click();
      const afterPinFirst = document.querySelector('#favGrid article').dataset.key;
      // Move second unpinned card up
      const unpinned = [...document.querySelectorAll('#favGrid article:not(.is-pinned)')];
      const u0 = unpinned[0].dataset.key, u1 = unpinned[1].dataset.key;
      unpinned[1].querySelector('[data-move-fav][data-dir="-1"]').click();
      const afterMoveU0 = document.querySelector('#favGrid article:not(.is-pinned)').dataset.key;
      return { undoVis, countAfterRestore: document.getElementById('favCount').textContent, beforeFirst, lastKey, afterPinFirst, u0, u1, afterMoveU0 };
    })()`);
    assert.equal(undoRes.undoVis, true);
    assert.match(undoRes.countAfterRestore, /6 из 6/);
    assert.equal(undoRes.afterPinFirst, undoRes.lastKey, 'Pinned item jumped to top');
    assert.equal(undoRes.afterMoveU0, undoRes.u1, 'Manual reorder moved card up');
    await sleep(150);
    await cdp.screenshot(path.join(WORK, 'v3-favorites-mobile.png'));

    // NEW v2.1: Side-by-side Compare on desktop
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const cmpRes = await cdp.eval(`(async () => {
      document.querySelector('.bottom-nav [data-nav="catalog"]').click();
      const cards = [...document.querySelectorAll('#catGrid .card-open')];
      cards[0].click();await new Promise(r=>setTimeout(r,80));
      document.getElementById('detailCompareBtn').click();
      const dockVis = !document.getElementById('compareDock').hidden;
      document.querySelector('#detailDialog [data-close="detailDialog"]').click();
      cards[1].click();await new Promise(r=>setTimeout(r,80));
      document.getElementById('detailCompareBtn').click();
      const cmpOpen = document.getElementById('compareDialog').open;
      const cols = document.querySelectorAll('#compareBody .compare-col').length;
      return { dockVis, cmpOpen, cols };
    })()`);
    assert.equal(cmpRes.dockVis, true, 'Compare dock visible after selecting 1/2');
    assert.equal(cmpRes.cmpOpen, true, 'Compare dialog opens on 2/2');
    assert.equal(cmpRes.cols, 2, 'Two side-by-side compare columns');
    await sleep(150);
    await cdp.screenshot(path.join(WORK, 'v3-compare-desktop.png'));
    await cdp.eval(`document.getElementById('compareDialog').close()`);

    // 320px narrow check
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
    await cdp.eval(`document.querySelector('.bottom-nav [data-nav="catalog"]').click()`);
    await sleep(150);
    const narrow = await cdp.eval(`({
      ov: document.documentElement.scrollWidth > window.innerWidth + 2,
      catLines: new Set([...document.querySelectorAll('#catGroups button')].map(b => Math.round(b.getBoundingClientRect().top))).size
    })`);
    assert.equal(narrow.ov, false, 'Zero overflow on 320px');
    assert.equal(narrow.catLines, 1, 'Single-line categories on 320px');

    // Desktop dark mode screenshot
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await cdp.eval(`document.getElementById('themeBtn').click(); document.querySelector('.bottom-nav [data-nav="reference"]').click(); document.querySelector('[data-ref-tab="deities"]').click(); document.getElementById('deitySearchClear').click();`);
    await sleep(250);
    await cdp.screenshot(path.join(WORK, 'v3-deities-desktop-dark.png'));

    // 2. Also verify Web preview (separate app.js + img/*.webp over HTTP just like Android WebView!)
    server = await startStaticServer(PREVIEW);
    const previewUrl = `http://127.0.0.1:${server.address().port}/index.html`;
    await page.goto(previewUrl);
    await page.waitForSelector('html[data-ready]',{timeout:6000});
    const previewRes = await cdp.eval(`(async () => {
      document.querySelector('.bottom-nav [data-nav="reference"]').click();
      document.querySelector('[data-ref-tab="deities"]').click();
      await new Promise(r => setTimeout(r, 200));
      const dImgs = [...document.querySelectorAll('#deityGrid img')];
      dImgs.forEach(i => { i.loading = 'eager'; });
      await Promise.race([Promise.all(dImgs.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2500))]);
      document.querySelector('[data-ref-tab="conditions"]').click();
      await new Promise(r => setTimeout(r, 200));
      const cImgs = [...document.querySelectorAll('#condGrid img')];
      cImgs.forEach(i => { i.loading = 'eager'; });
      await Promise.race([Promise.all(cImgs.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2000))]);
      return { deitiesLoaded: dImgs.filter(i => i.complete && i.naturalWidth > 0).length, condLoaded: cImgs.filter(i => i.complete && i.naturalWidth > 0).length };
    })()`);
    assert.equal(previewRes.deitiesLoaded, 27, 'APK preview loads all 27 deity WebPs');
    assert.equal(previewRes.condLoaded, 18, 'APK preview loads all 18 condition WebPs');

    // Check zero uncaught exceptions in CDP events
    const exceptions = cdp.events.filter(e => e.method === 'Runtime.exceptionThrown');
    assert.equal(exceptions.length, 0, 'Uncaught exceptions: ' + JSON.stringify(exceptions));

    console.log('ALL CDP CHECKS PASSED! Standalone HTML + Web preview verified across 360px, 320px, and 1280px dark.');
  } finally {
    await browser.close()
    if(server)server.close()
  }
})()

