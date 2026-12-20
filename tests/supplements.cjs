const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),JSZip=require('jszip')
;(async()=>{
 const zip=await JSZip.loadAsync(fs.readFileSync('private/Shadow-RU.gpack'),{checkCRC32:true})
 const rs=(await zip.file('ru/records.jsonl').async('string')).split('\n').map(JSON.parse)
 const ref=JSON.parse(await zip.file('ru/reference.json').async('string'))
 const ledger=JSON.parse(fs.readFileSync('private/ids.json','utf8'))
 for(const [k,v] of Object.entries({records:rs,...ref})){
  if(!ledger[k])continue
  const ids=new Map(v.map(row=>[row.id,row.name]))
  for(const [id,title] of Object.entries(ledger[k]))assert.equal(ids.get(id),title)
 }
 assert.equal(rs.length,2300);assert.equal(ref.equipment.length,376)
 assert.equal(ref.survivalCards.length,45);assert.equal(ref.magicRules.length,14)
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:390,height:780}})
  const errs=[];p.on('pageerror',e=>errs.push(e.message))
  await p.goto(require('url').pathToFileURL(path.resolve('release/Grimoire-3.html')).href)
  await p.waitForSelector('html[data-ready]')
  for(const name of ['Молот предков','Обряд духовного наставления']){
   const record=rs.find(r=>r.name===name)
   await p.fill('#catSearch',name)
   await p.locator('#catGrid [data-key="record:'+record.id+'"] .card-open').click()
   await p.waitForFunction(name=>document.querySelector('#detailDialog').textContent.includes(name),name); assert.match(await p.innerText('#detailDialog'),new RegExp(name))
   assert.match(await p.innerText('#detailDialog'),/Честь в жизни, слава в смерти/)
   await p.locator('#detailDialog [data-close="detailDialog"]').click()
   await p.click('#catSearchClear')
  }
  await p.click('[data-nav=equipment]')
  for(const name of ['Камень возможностей','Топор-пистолет']){
   await p.fill('#eqSearch',name)
   const e=ref.equipment.find(r=>r.name===name)
   assert(e,name)
   await p.locator('#eqGrid [data-key="equip:'+e.id+'"] .card-open').click()
   await p.waitForFunction(name=>document.querySelector('#detailDialog').textContent.includes(name),name); assert.match(await p.innerText('#detailDialog'),new RegExp(name))
   await p.locator('#detailDialog [data-close="detailDialog"]').click()
   await p.click('#eqSearchClear')
  }
  assert.deepEqual(errs,[])
  console.log('PASS: new spell, rite, equipment and stable ID ledger')
 }finally{await b.close()}
})()
