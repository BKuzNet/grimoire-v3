const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const path=require('node:path')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:390,height:800}})
  p.setDefaultTimeout(6000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const db=new DatabaseSync(':memory:')
  db.exec("CREATE VIRTUAL TABLE docs USING fts5(id UNINDEXED,body,tokenize='trigram')")
  const insert=db.prepare('INSERT INTO docs VALUES(?,?)')
  await p.exposeFunction('index',rows=>{db.exec('BEGIN');for(const row of rows)insert.run(...row);db.exec('COMMIT')})
  await p.exposeFunction('search',async q=>{
    const {searchPlan}=await import('../src/search.ts')
    const {sql,params}=searchPlan(q)
    return db.prepare(sql).all(...params).map(r=>r.id)
  })
  await p.addInitScript(()=>{
   window.rows=[]
   window.AndroidApp={
    hasIndex:()=>false,beginIndex:()=>{},indexRows:s=>rows.push(...JSON.parse(s)),commitIndex:()=>{},
    searchIndex:q=>JSON.stringify(window.matches),setTheme:()=>{},setKeepScreenOn:on=>window.awake=on,
    touch:()=>window.touched=true,share:s=>window.shared=s,copyText:s=>window.copied=s,exportJson:s=>window.exported=s
   }
  })
  await p.route('https://appassets.androidplatform.net/assets/www/*',route=>{
    const name=path.basename(route.request().url())
    const headers={'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https:; img-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'"}
    return route.fulfill({path:path.join('personal',name),headers})
  })
  await p.goto('https://appassets.androidplatform.net/assets/www/index.html')
  await p.waitForSelector('html[data-ready]')
  await p.evaluate(async()=>{await window.index(rows);window.matches=await window.search('какoфония'.replace('o','о'))})
  assert.equal(db.prepare('SELECT count(*) AS n FROM docs').get().n,2300)
  await p.fill('#catSearch','Какофония')
  await p.locator('#catGrid .card-open').first().click()
  await p.click('#shareCard')
  assert.match(await p.evaluate(()=>window.shared),/Какофония/)
  await p.click('#detailStarBtn')
  assert(await p.evaluate(()=>window.touched))
  await p.evaluate(()=>grimoireAndroidBack())
  await p.click('#infoBtn')
  await p.click('#optKeepAwake')
  assert(await p.evaluate(()=>window.awake))
  await p.click('#exportAllBtn')
  const saved=JSON.parse(await p.evaluate(()=>window.exported))
  assert(saved.lists[0].items.includes('record:468b0b53dec9'))
  const chunks=Buffer.from(JSON.stringify({...saved,lists:[{...saved.lists[0],name:'Суббота'}]}))
  await p.evaluate(([a,b])=>{grimoireBeginImport('all');grimoireAppendImport(a);grimoireAppendImport(b);grimoireFinishImport()},[chunks.subarray(0,17).toString('base64'),chunks.subarray(17).toString('base64')])
  await p.click('#importReplaceBtn')
  await p.evaluate(()=>grimoireAndroidBack())
  await p.click('[data-nav="favorites"]')
  assert.match(await p.innerText('#favCount'),/Суббота/)
  assert.deepEqual(errors,[])
  console.log('PASS: simulated Android bridge, CSP, SQLite index, share, wake lock, back, chunked UTF-8 import, export')
 } finally {await browser.close()}
})()
