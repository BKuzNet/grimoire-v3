import JSZip from 'jszip'
import {z} from 'zod'
const id=z.string().regex(/^[A-Za-z0-9_-]{1,80}$/).refine(s=>!Object.hasOwn(Object.prototype,s))
const ver=z.string().regex(/^\d{1,6}\.\d{1,6}\.\d{1,6}$/)
const manifest=z.object({schemaVersion:z.literal(1),minAppVersion:ver,packId:z.string().regex(/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/).max(100),systemId:id,name:z.string().min(1).max(120),version:ver,defaultLocale:z.enum(['ru','en']),locales:z.array(z.enum(['ru','en'])).min(1).max(2),checksums:z.record(z.string(),z.string().regex(/^[a-f0-9]{64}$/)),counts:z.record(z.string(),z.record(z.string(),z.number().int().nonnegative()))})
export type Manifest=z.infer<typeof manifest>
export type Pack={info:Manifest,collections:Record<string,{ref:any,records:any[]}>,media:Record<string,Blob>}
const words=z.array(z.string())
const entity=z.looseObject({id,name:z.string().trim().min(1),page:z.number().int().optional()})
const ability=entity.extend({kind:z.string(),textCardFile:z.string().optional(),textCardPage:z.number().int().optional(),maxUses:z.number().int().nullish(),action:z.string().optional(),uses:z.string().optional(),area:z.string().optional(),range:z.string().optional(),tradition:z.string().optional(),path:z.string().optional(),rank:z.string().optional(),ancestry:z.string().optional(),source:z.string().optional(),paragraphs:words,tags:words.optional(),actions:words.optional(),aliases:words.nullish(),parentId:id.nullish(),minimumLevel:z.number().int().nullish(),readingParagraphs:words.nullish(),loreParagraphs:words.nullish()})
const art=z.string().regex(/^(conditions|deities|monsters|traps|guide)\/[a-zA-Z0-9_-]+$/)
const cards=z.array(z.looseObject({id,title:z.string(),img:art.optional(),items:z.array(z.tuple([z.string(),z.string()]))}))
const refSchema=z.looseObject({
 deityAliases:z.array(z.object({term:z.string().min(1).max(120),id})).max(3000).optional(),
 equipment:z.array(entity.extend({category:z.string(),text:z.string()})),equipmentFull:z.record(id,z.looseObject({paragraphs:words,rules:words.optional()})),
 equipmentRules:z.record(id,z.looseObject({name:z.string(),terms:words.optional(),paragraphs:words})),
 conditions:z.array(entity.extend({img:art,svg:z.string().max(5000),pattern:z.string().max(120),chips:words,text:z.string()})),
 deities:z.array(entity.extend({img:art,lore:words.optional()})),
 traps:z.array(entity.extend({category:z.string(),categoryLabel:z.string(),lethality:z.string(),summary:z.string(),text:z.string(),img:art.optional(),source:z.string().optional(),bookPage:z.string().optional()})).default([]),
 monsters:z.array(entity.extend({img:art,description:z.string().optional(),source:z.string().optional()})).default([]),
 magicRules:z.array(entity.extend({text:z.string()})),combatCards:cards,survivalCards:cards,borderlandsGuide:cards,
 areaReference:z.looseObject({title:z.string(),notes:words}),wildMagic:z.looseObject({page:z.number().int(),rows:z.array(z.object({roll:z.number().int().positive().max(20),text:z.string()})).length(20)})})
const safeSvg=/^(?:<(?:path|circle|ellipse|rect)(?: (?:d|cx|cy|r|rx|ry|x|y|width|height)="[ 0-9MmLlSsCcTtHhVvZzAaQq.,-]+")+ *\/>)*$/
const conditionPattern=/^(?:[а-яёa-z -]|\[её\]|\(\?:вашим \)\?)+(?:\[а-яё\]\*)?$/i
const utf=new TextDecoder('utf-8',{fatal:true})
const versionValue=(v:string)=>v.split('.').reduce((n,s)=>n*1000000+Number(s),0)
export async function unpack(buffer:ArrayBuffer):Promise<Pack>{
 if(buffer.byteLength>192*1024**2)throw Error('192 MB')
 const zip=await JSZip.loadAsync(buffer)
 let remaining=256*1024**2
 const entries=Object.values(zip.files)
 if(entries.length>1024)throw Error('Too many entries')
 for(const entry of entries){
  const size=(entry as any)._data.uncompressedSize
  if(entry.dir||entry.unsafeOriginalName!==entry.name||!Number.isSafeInteger(size)||size<0||(remaining-=size)<0||! /^(manifest\.json|(ru|en)\/(reference\.json|records\.jsonl)|media\/((conditions|deities|monsters|traps|guide)\/[a-zA-Z0-9_-]+|borderlands_map)\.webp)$/.test(entry.name))throw Error('Invalid entry')
 }
 const manifestFile=zip.file('manifest.json')
 if(!manifestFile)throw Error('manifest.json')
 if((manifestFile as any)._data.uncompressedSize>262144)throw Error('Manifest size')
 const info=manifest.parse(JSON.parse(await manifestFile.async('string')))
 if(!info.locales.includes(info.defaultLocale)||new Set(info.locales).size!==info.locales.length||versionValue(info.minAppVersion)>versionValue('3.9.0'))throw Error('Incompatible pack')
 const checked=async(name:string)=>{
   const f=zip.file(name);if(!f)throw Error(name)
   const bytes=await f.async('arraybuffer')
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
   if(digest!==info.checksums[name])throw Error('Checksum: '+name)
   return bytes
 }
 const media:Pack['media']={},collections:Pack['collections']={}
 const mediaFiles=entries.filter(e=>e.name.startsWith('media/'))
 for(let i=0;i<mediaFiles.length;i+=4){
  await Promise.all(mediaFiles.slice(i,i+4).map(async file=>{
   const buf=await checked(file.name)
   if(utf.decode(buf.slice(0,4))!=='RIFF'||utf.decode(buf.slice(8,12))!=='WEBP')throw Error('WebP')
   const blob=new Blob([buf],{type:'image/webp'})
   const img=await createImageBitmap(blob)
   if(img.width*img.height>20000000)throw Error('Image size')
   img.close();media[file.name.slice(6,-5)]=blob
  }))
 }
 let ids:string|undefined
 for(const lang of info.locales){
   const records=utf.decode(await checked(lang+'/records.jsonl')).trim().split(/\r?\n/).filter(Boolean).map(line=>ability.parse(JSON.parse(line)))
   const ref=refSchema.parse(JSON.parse(utf.decode(await checked(lang+'/reference.json'))))
   for(const [kind,rows] of Object.entries({records,equipment:ref.equipment,conditions:ref.conditions,deities:ref.deities})){
     if(rows.length!==info.counts[lang]?.[kind]||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('IDs: '+kind)
   }
   for(const [kind,rows] of Object.entries({traps:ref.traps,monsters:ref.monsters})){
     if((info.counts[lang]?.[kind]!=null&&rows.length!==info.counts[lang]?.[kind])||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('IDs: '+kind)
   }
   const keys=new Set(records.map(x=>x.id))
   for(const row of [...ref.combatCards,...ref.survivalCards,...ref.borderlandsGuide])if(!/^(combat-|rule-|guide-|watch$)/.test(row.id))throw Error('Reserved ID')
   if(records.length>30000||ref.conditions.length>200||ref.deities.length>500||ref.traps.length>500||ref.monsters.length>2000)throw Error('Pack size')
   if(records.some(r=>r.parentId&&!keys.has(r.parentId))||ref.equipment.some(e=>!ref.equipmentFull[e.id])||ref.wildMagic.rows.some((r,i)=>r.roll!==i+1))throw Error('Broken links')
   for(const c of ref.conditions)if(!safeSvg.test(c.svg)||!conditionPattern.test(c.pattern))throw Error('Icon or term: '+c.id)
   for(const c of [...ref.conditions,...ref.deities,...ref.monsters,...ref.traps.filter(t=>t.img),...ref.borderlandsGuide.filter(g=>g.img)])if(!media[c.img!])throw Error(c.img)
   const identity=JSON.stringify([records,ref.equipment,ref.conditions,ref.deities,ref.traps,ref.monsters].map(ar=>ar.map(x=>x.id).sort()))
   if(ids&&ids!==identity)throw Error('Locale IDs')
   ids=identity;collections[lang]={records,ref}
 }
 return {info,media,collections}
}
export async function fetchPack(url:string){
 const u=new URL(url,location.href)
 if(u.protocol!=='https:'&&u.origin!==location.origin)throw Error('HTTPS')
 const response=await fetch(u,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'})
 if(!response.ok||!response.body)throw Error('HTTP '+response.status)
 const reader=response.body.getReader(),chunks:BlobPart[]=[]
 let size=0
 while(true){
  const {value,done}=await reader.read(); if(done)break
  if((size+=value.byteLength)>201326592){await reader.cancel();throw Error('192 MB')}
  chunks.push(value)
 }
 return new Blob(chunks).arrayBuffer()
}
