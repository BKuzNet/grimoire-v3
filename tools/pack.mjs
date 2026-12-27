import {deityLinks} from './links.mjs'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import JSZip from 'jszip'
const demo=process.argv.includes('--demo')
const root=process.env.GRIMOIRE_SOURCE || '../tmp/grimoire_ux'
const version=process.env.PACK_VERSION||(demo?'1.0.0':'1.10.0')
const zip = new JSZip()
const manifest={schemaVersion:1,minAppVersion:demo?'3.0.0':'3.4.0',packId:demo?'grimoire.demo':'shadow.weird-wizard',systemId:demo?'demo':'weird-wizard',version,
 name:demo?'Маяк на отмели · The Shoal Beacon':'Тень Странного Волшебника',
 defaultLocale:'ru',locales:demo?['ru','en']:['ru'],license:demo?'Original sample':'Private local pack. Not for distribution.',checksums:{},counts:{}}
function add(file,content){
 zip.file(file,content,{date:new Date(2020,0,1),createFolders:false})
 manifest.checksums[file]=crypto.createHash('sha256').update(content).digest('hex')
}
function sample(en){
 const tr=(a,b)=>en?b:a
 const source=tr('Маяк на отмели','The Shoal Beacon')
 const records=[
 ['chime','Колокол прилива','Tide Bell','Выберите корабль. До рассвета его команда слышит колокол сквозь туман. Бросьте 1к6, чтобы узнать дальность в милях.','Choose a ship. Until dawn its crew hears the bell through fog. Roll 1d6 for the distance in miles.'],
 ['spark','Соляная искра','Salt Spark','Искра освещает отмель на 2к6 минут.','A spark illuminates the shoal for 2d6 minutes.'],
 ['step','Шаг по воде','Water Step','Вы можете пройти по воде 1к6 + 2 ярда.','Walk 1d6 + 2 yards over water.'],
 ['lantern','Хранитель маяка','Beacon Keeper','Один раз за ночь вы можете зажечь погасший огонь на расстоянии.','Once a night you can relight an extinguished fire from a distance.']
 ].map(([id,ru,name,p,q],i)=>({id,name:tr(ru,name),kind:i===3?'Талант':'Заклинание',action:'Действие',tradition:'Прилив',rank:['Новичок','Эксперт','Мастер',''][i],source,page:1,paragraphs:[tr(p,q)],tags:[['Обнаружение','Создание','Мобильность','Усиление'][i]],semanticTagsReviewed:true,uses:'1',maxUses:1}))
 const equipment=[{id:'lamp',name:tr('Фонарь смотрителя','Keeper’s Lamp'),category:'Походные принадлежности',price:'5',copper:5,rarity:tr('Обычный','Common'),text:tr('Горит даже под дождём.','Burns even in rain.'),page:1,source}]
 return {records,equipment,equipmentFull:{lamp:{paragraphs:[equipment[0].text],rules:[]}},equipmentRules:{},conditions:[],deities:[],traps:[],monsters:[],magicRules:[],combatCards:[{id:'watch',title:source,subtitle:tr('Ночная вахта','Night watch'),source,items:[[tr('У маяка','At the beacon'),tr('Бросьте к20 перед началом вахты.','Roll d20 before the watch begins.')]]}],survivalCards:[],borderlandsGuide:[],areaReference:{title:tr('Области','Areas'),subtitle:'',source,notes:[]},wildMagic:{intro:tr('Высота прилива','Tide height'),page:1,rows:Array.from({length:20},(_,i)=>({roll:i+1,text:(i+1)+tr(' фут.',' ft')}))}}
}
for(const locale of manifest.locales){
 const data=demo?sample(locale==='en'):JSON.parse(fs.readFileSync(path.join(root,'ux_datasets.json'),'utf8'))
 if(!demo){
   data.deityAliases=deityLinks(data)
   for(const row of data.records){delete row.sourceFile}
   for(const e of data.equipment){
    if(e.name.startsWith('Надпись ')){e.name=e.name.replace('Надпись','Свиток');const full=data.equipmentFull[e.id];if(full.name)full.name=e.name}
   }
   data.traps=[]
   data.monsters=fs.existsSync('private/monsters.json')?JSON.parse(fs.readFileSync('private/monsters.json','utf8')):[]
   if(fs.existsSync('private/guide-expanded.json')){
    const ge=JSON.parse(fs.readFileSync('private/guide-expanded.json','utf8'))
    if(Array.isArray(ge.borderlandsGuide)&&ge.borderlandsGuide.length)data.borderlandsGuide=ge.borderlandsGuide
    if(Array.isArray(ge.extraCombatCards)&&ge.extraCombatCards.length){
     const byId=new Map(data.combatCards.map(c=>[c.id,c]))
     for(const c of ge.extraCombatCards)byId.set(c.id,c)
     data.combatCards=[...byId.values()]
    }
   }
   for(const k of [...data.conditions,...data.deities,...data.monsters,...data.borderlandsGuide.filter(g=>g.img),{img:'borderlands_map'}]){
     const file=k.img+'.webp'
     add('media/'+file,fs.readFileSync(path.join(root,'assets_cache',file)))
   }
   const delta=JSON.parse(fs.readFileSync('private/audit-update.json','utf8'))
   for(const k of ['records','equipment','magicRules','survivalCards']){
    const rows=new Map(data[k].map(r=>[r.id,r]))
    for(const r of delta[k])rows.set(r.id,r)
    data[k]=[...rows.values()]
   }
   Object.assign(data.equipmentFull,delta.equipmentFull)
   if(fs.existsSync('private/audit-303.json')){
    const p303=JSON.parse(fs.readFileSync('private/audit-303.json','utf8'))
    for(const r of data.records){if(p303.recordPatches?.[r.id])Object.assign(r,p303.recordPatches[r.id])}
    for(const e of data.equipment){if(p303.equipmentPatches?.[e.id])Object.assign(e,p303.equipmentPatches[e.id])}
    for(const [id,fp] of Object.entries(p303.equipmentFullPatches||{})){if(data.equipmentFull[id])Object.assign(data.equipmentFull[id],fp)}
    for(const s of data.survivalCards){if(p303.survivalCardPatches?.[s.id])Object.assign(s,p303.survivalCardPatches[s.id])}
    if(p303.wildMagicRowsPatch&&data.wildMagic?.rows){
     for(const row of data.wildMagic.rows){const t=p303.wildMagicRowsPatch[String(row.roll)];if(t)row.text=t}
    }
   }
   if(fs.existsSync('private/audit-304.json')){
    const p304=JSON.parse(fs.readFileSync('private/audit-304.json','utf8'))
    for(const r of data.records){if(p304.recordPatches?.[r.id])Object.assign(r,p304.recordPatches[r.id])}
    for(const e of data.equipment){if(p304.equipmentPatches?.[e.id])Object.assign(e,p304.equipmentPatches[e.id])}
    for(const [id,fp] of Object.entries(p304.equipmentFullPatches||{})){if(data.equipmentFull[id])Object.assign(data.equipmentFull[id],fp)}
    for(const m of data.magicRules){if(p304.magicRulePatches?.[m.id])Object.assign(m,p304.magicRulePatches[m.id])}
   }
   if(fs.existsSync('private/deities-lore.json')){
    const dl=JSON.parse(fs.readFileSync('private/deities-lore.json','utf8'))
    for(const d of data.deities){if(dl[d.id])Object.assign(d,dl[d.id])}
   }
   const stable=Object.fromEntries(['records','equipment','conditions','deities'].map(k=>[k,Object.fromEntries(data[k].map(e=>[e.id,e.name]))]))
   fs.mkdirSync('private',{recursive:true})
   const ledger='private/ids.json'
   if(!fs.existsSync(ledger))fs.writeFileSync(ledger,JSON.stringify(stable,null,2))
   else for(const [kind,ids] of Object.entries(JSON.parse(fs.readFileSync(ledger,'utf8')))){
    for(const [id,label] of Object.entries(ids))if(!stable[kind][id]||stable[kind][id]!==label)throw Error('Review changed ID or title in private/ids.json: '+kind+' '+id+' '+label)
   }
 }
 const {records,...ref}=data
 manifest.counts[locale]={records:records.length,equipment:ref.equipment.length,conditions:ref.conditions.length,deities:ref.deities.length,traps:(ref.traps||[]).length,monsters:(ref.monsters||[]).length}
 add(locale+'/records.jsonl',records.map(r=>JSON.stringify(r)).join('\n'))
 add(locale+'/reference.json',JSON.stringify(ref))
}
zip.file('manifest.json',JSON.stringify(manifest,null,2),{date:new Date(2020,0,1)})
const out=demo?'public/demo.gpack':'private/Shadow-RU.gpack'
const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:8}})
fs.writeFileSync(out,bytes)
console.log(out,bytes.length,manifest.counts)
