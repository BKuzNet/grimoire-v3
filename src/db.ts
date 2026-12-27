import {extraEffects} from './effects'
import {unpack,fetchPack,type Pack,type Manifest} from './pack'
import source from './search.worker.js?raw'
import {mobile} from './mobile'
import {fold} from './normalize'
export {fold}
function req<T>(r:IDBRequest<T>){return new Promise<T>((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function end(t:IDBTransaction){return new Promise<void>((ok,no)=>{t.oncomplete=()=>ok();t.onabort=()=>no(t.error)})}
const uuid=()=>crypto.randomUUID()
const stores=['meta','packs','ref','heads','details','search','media']
function objects(s:any){
 const out=new Map<string,string>()
 const add=(k:string,v:any)=>out.set(k,JSON.stringify(v))
 for(const l of s.lists){
  add('list/'+l.id,[l.name,l.markersOn])
  l.items.forEach((k:string,i:number)=>add('item/'+l.id+'/'+k,[i,l.pinned.indexOf(k),l.used[k],l.maxOverrides[k]]))
  for(const k of ['notes','custom'])for(const [id,v] of Object.entries(l[k]))add(k+'/'+l.id+'/'+id,v)
 }
 for(const [id,v] of Object.entries(s.tagOverrides))add('tag/'+id,v)
 return out
}
export async function openReader(){
 const op=indexedDB.open('grimoire-3',1)
 op.onupgradeneeded=()=>[...stores,'profiles','changes'].forEach(k=>op.result.createObjectStore(k))
 const db=await req(op)
 db.onversionchange=()=>db.close()
 const read=(s:string,k:string)=>req(db.transaction(s).objectStore(s).get(k))
 async function put(k:string,v:string){
  const t=db.transaction('meta','readwrite');t.objectStore('meta').put(v,k);await end(t)
 }
 async function install({info,collections,media}:Pack,activate=true){
  const pack=info.packId,gen=uuid(),old=await read('meta','gen:'+pack)
  if(old&&(await read('packs',pack)).systemId!==info.systemId)throw Error('System ID')
  const t=db.transaction(stores,'readwrite'),done=end(t)
  const store=(k:string)=>t.objectStore(k)
  try{
   if(old)for(const s of stores.slice(2))store(s).delete(IDBKeyRange.bound(old+'/',old+'/\uffff'))
   for(const [name,blob] of Object.entries(media))store('media').put(blob,gen+'/'+name)
   for(const [lg,{records,ref}] of Object.entries(collections)){
    const key=gen+'/'+lg,heads=[],index=[]
    for(const r of records){
     const {paragraphs,readingParagraphs,loreParagraphs,rolls,scaling,actionDetail,recovery,target,duration,...head}=r
     store('details').put({paragraphs,readingParagraphs,loreParagraphs,rolls,scaling,actionDetail,recovery,target,duration},key+'/'+r.id)
     if(!r.semanticTagsReviewed)head.tags=Array.from(new Set([...(r.tags||[]),...extraEffects(r)]))
     heads.push({...head,preview:paragraphs[0]||''})
     index.push([r.id,fold([r.name,r.tradition,r.path,r.ancestry,r.source,r.rank,r.requirements,...(r.aliases||[]),...paragraphs,...(readingParagraphs||[])].join(' '))])
    }
    store('search').put(index,key);store('heads').put(heads,key);store('ref').put(ref,key)
   }
   store('meta').put(gen,'gen:'+pack);store('packs').put(info,pack)
   if(activate)store('meta').put(pack,'active')
  }catch(e){t.abort();await done.catch(()=>{});throw e}
  await done
 }
 let active=await read('meta','active')
 const ui:string=await read('meta','ui')||'ru'
 const decodePack=(b64:string)=>{const bin=atob(b64),out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out.buffer}
 const bundled=async()=>unpack(window.__pack?decodePack(window.__pack):await fetchPack(__PERSONAL__?'Shadow-RU.gpack':'demo.gpack'))
 const newer=(a:string,b:string)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const diff=(x[i]||0)-(y[i]||0);if(diff)return diff>0}return false}
 if(!active){
  const pack=await bundled()
  if(__PERSONAL__&&location.protocol!=='file:')await install(await unpack(await fetchPack('demo.gpack')),false)
  await install(pack);active=pack.info.packId
 }else if(__PERSONAL__){
  const installed:Manifest|undefined=await read('packs','shadow.weird-wizard')
  if(!installed||newer(__PACK_VERSION__,installed.version)){
   const next=await bundled()
   if(next.info.packId==='shadow.weird-wizard'&&(!installed||newer(next.info.version,installed.version)))await install(next,false)
  }
 }
 delete window.__pack
 const info:Manifest=await read('packs',active),gen=await read('meta','gen:'+active)
 const pref=await read('meta','lang:'+active)||ui,lang=info.locales.includes(pref)?pref:info.defaultLocale,key=gen+'/'+lang
 const [records,ref,prev,device,packs]=await Promise.all([read('heads',key),read('ref',key),read('profiles',active),read('meta','device'),req(db.transaction('packs').objectStore('packs').getAll()) as Promise<Manifest[]>])
 const deviceId=device||uuid()
 if(!device)await put('device',deviceId)
 ref.traps=ref.traps||[]
 ref.monsters=ref.monsters||[]
 const media:Record<string,string>={}
 await Promise.all([...ref.conditions,...ref.deities,...ref.monsters,...ref.traps.filter((t:any)=>t.img),...(ref.borderlandsGuide||[]).filter((g:any)=>g.img),{img:'borderlands_map'}].map(async c=>{
   const b=await read('media',gen+'/'+c.img);if(b)media[c.img]=URL.createObjectURL(b)
 }))
 let native:Awaited<ReturnType<typeof mobile>>
 try{native=await mobile()}catch(e){console.warn('Native index unavailable, using browser search',e);native=null}
 const getIndex=()=>read('search',key)
 const indexed=native?await native.index(key,getIndex).then(()=>true).catch(()=>false):false
 const pending=new Map<string,{resolve:(ids:string[])=>void,reject:(error:unknown)=>void}>()
 let worker:Worker|undefined
 async function fallback(q:string){
  const work=pending.get(q)
  if(!work)return
  pending.delete(q)
  try{
   const words=q.split(' '),rows=await getIndex()
   work.resolve(rows.filter((v:string[])=>words.every(w=>v[1].includes(w))).map((v:string[])=>v[0]))
  }catch(error){work.reject(error)}
 }
 function stopWorker(){
  worker?.terminate()
  worker=undefined
  for(const q of pending.keys())void fallback(q)
 }
 let failed=false
 function webSearch(q:string){
  return new Promise<string[]>((resolve,reject)=>{
   pending.set(q,{resolve,reject})
   if(failed)return void fallback(q)
   try{
    if(!worker){
     const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
     try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
     worker.onerror=()=>{failed=true;stopWorker()}
     worker.onmessage=({data:{error,q,ids}})=>{
      if(error)void fallback(q)
      else{pending.get(q)?.resolve(ids);pending.delete(q)}
     }
    }
    worker.postMessage({key,q})
   }catch{failed=true;stopWorker()}
  })
 }
 const searches=new Map<string,Promise<string[]>>()
 function search(q:string){
  const prior=searches.get(q)
  if(prior)return prior
  const result=(indexed&&native?native.search(q).catch(()=>webSearch(q)):webSearch(q)).finally(()=>searches.delete(q))
  searches.set(q,result)
  return result
 }
 let queue=Promise.resolve(),revision=prev?.revision||0,old=prev?objects(prev.state):new Map()
 const ids=prev?.ids||{}
 const recoveryKey='before-import:'+active
 const recovery=await read('meta',recoveryKey)
 function save(value:any,checkpoint?:{before:unknown}|null){
  const snapshot=structuredClone(checkpoint)
  const state=structuredClone(value)
  queue=queue.catch(()=>{}).then(async()=>{
   const t=db.transaction(['profiles','changes','meta'],'readwrite'),done=end(t),store=t.objectStore('profiles')
   const stored=await req(store.get(active))
   if((stored?.revision||0)!==revision){t.abort();await done.catch(()=>{});throw Error('Newer changes in another tab')}
   const next=objects(state),now=new Date().toISOString()
   for(const k of new Set([...old.keys(),...next.keys()]))if(old.get(k)!==next.get(k)){
    const id=ids[k]??=uuid()
    t.objectStore('changes').put({id,packId:active,key:k,value:next.get(k),deviceId,revision:revision+1,updatedAt:now,deletedAt:next.has(k)?null:now},id)
   }
   if(snapshot===null)t.objectStore('meta').delete(recoveryKey)
   else if(snapshot)t.objectStore('meta').put(snapshot.before,recoveryKey)
   store.put({state,ids,revision:revision+1,updatedAt:now},active)
   await done;old=next;revision++
  })
  return queue
 }
 return {ui,lang,info,packs,recovery,data:{...ref,records},media,initial:prev?.state,save,native,search,detail:(id:string)=>read('details',key+'/'+id),
  async change(k:string,v:string){await queue;await put(k,v);location.reload()},
  async load(pack:Pack){await queue;await install(pack);location.reload()}}
}
export type Reader=Awaited<ReturnType<typeof openReader>>


