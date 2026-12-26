import React,{useRef,useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {openReader,type Reader} from './db'
import {fetchPack} from './pack'
import {boot} from './reader'
import {localize} from './locale'
import {Views} from './views'
import './styles.css'
import './shell.css'

function Packages({r}:{r:Reader}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const file=useRef<HTMLInputElement>(null),url=useRef<HTMLInputElement>(null)
 const tr=(ru:string,en:string)=>r.ui==='en'?en:ru
 const handle=async(fn:()=>Promise<void>)=>{
  setBusy(true);setError('')
  try{await fn()}catch(e){console.error(e);setError(tr('Не удалось открыть пакет. Проверьте файл, версию или доступ к ссылке.','Cannot open pack. Check the file, version or link access.'));setBusy(false)}
 }
 const choose=async(bytes:ArrayBuffer)=>{
   const {unpack}=await import('./pack')
   const checked=await unpack(bytes)
   const existing=r.packs.find(p=>p.packId===checked.info.packId)
   if(existing){
    const version=existing.version+' → '+checked.info.version
    const prompt=tr('Заменить пакет «'+existing.name+'» '+version+'?','Replace pack “'+existing.name+'” '+version+'?')
    if(!confirm(prompt)){setBusy(false);return}
   }
   await r.load(checked)
 }
 return <fieldset disabled={busy} className="pack-box">
  <legend>{tr('Язык и материалы','Language and content')}</legend>
  <label>{tr('Интерфейс','Interface')}<select id="uiLang" value={r.ui} onChange={e=>handle(()=>r.change('ui',e.target.value))}>
   <option value="ru">Русский</option><option value="en">English</option></select></label>
  <label>{tr('Активный пакет','Active pack')}<select id="packChoice" value={r.info.packId} onChange={e=>handle(()=>r.change('active',e.target.value))}>
   {r.packs.map(p=><option key={p.packId} value={p.packId}>{p.name} · {p.version}</option>)}</select></label>
  <label>{tr('Язык карточек','Cards')}<select id="textLang" value={r.lang} onChange={e=>handle(()=>r.change('lang:'+r.info.packId,e.target.value))}>
   {r.info.locales.map(l=><option key={l} value={l}>{l==='ru'?'Русский':'English'}</option>)}</select></label>
  <small className="muted">{tr('У каждого пакета свои списки и заметки. При обновлении они сохраняются.','Each pack keeps its own lists and notes across updates.')}</small>
  <input ref={file} type="file" hidden id="packFile" accept=".gpack,.zip,application/zip,application/octet-stream" onChange={e=>{
   const f=e.target.files?.[0];e.target.value=''
   if(f)void handle(async()=>{if(f.size>201326592)throw Error('192 MB');await choose(await f.arrayBuffer())})
  }}/>
  <button className="btn-primary" id="installPack" onClick={()=>file.current?.click()}>{tr('Установить из файла','Install from file')} · .gpack</button>
  <details><summary>{tr('Загрузить по ссылке','Import from URL')}</summary>
   <div className="url-row"><input type="url" placeholder="https://…" ref={url} aria-label="HTTPS URL"/>
   <button onClick={()=>handle(async()=>{const link=new URL(url.current!.value);if(link.protocol!=='https:')throw Error('HTTPS');await choose(await fetchPack(link.href))})}>{tr('Загрузить','Import')}</button></div>
  </details>
  {(busy||error)&&<small role="status">{error||tr('Проверка и установка…','Checking and installing…')}</small>}
 </fieldset>
}
const tabs=[['catalog','Каталог','Catalog','M4 5h6l2 2 2-2h6v15h-6l-2 1-2-1H4zM12 7v14M7 10h2M7 13h2M15 10h2M15 13h2'],
 ['equipment','Снаряжение','Gear','M14.5 4.5 19.5 9.5 9 20H4v-5L14.5 4.5zM12.5 6.5l5 5'],
 ['reference','Памятка','Reference','M12 3a9 9 0 1 0 .01 0M12 7l1.8 3.7L18 12l-4.2 1.3L12 17l-1.8-3.7L6 12l4.2-1.3z'],
 ['favorites','Избранное','Favorites','m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z']]
function Navigation({r}:{r:Reader}){
 return <nav className="bottom-nav" aria-label={r.ui==='ru'?'Разделы':'Sections'}>{tabs.map(([id,ru,en,d])=>
 <button key={id} type="button" data-nav={id}><svg viewBox="0 0 24 24" aria-hidden><path d={d}/></svg>
 <span>{r.ui==='ru'?ru:en}</span>{id==='favorites'&&<span id="navFavBadge" className="nav-badge"/>}</button>)}</nav>
}
function App({r}:{r:Reader}){
 useEffect(()=>{
  document.documentElement.lang=r.ui
  let active=true
  queueMicrotask(()=>{
   if(!active)return
   boot(r)
   if(r.ui==='en')localize()
   document.documentElement.dataset.ready='true'
  })
  return ()=>{active=false}
 },[r])
 return <Views navigation={<Navigation r={r}/>} packages={<Packages r={r}/>}/>
}
const root=createRoot(document.getElementById('root')!)
root.render(<div className="loading"><strong>Гримуар Странного Волшебника</strong><small>Загружаю материалы… При первом открытии база (~73 МБ) сохранится в память устройства для работы без интернета.</small></div>)
openReader().then(r=>root.render(<App r={r}/>)).catch(e=>{
 console.error(e)
 root.render(<div className="loading"><strong>Не удалось открыть Гримуар Странного Волшебника</strong><small>{String(e).slice(0,320)}</small><button onClick={()=>location.reload()}>Повторить</button></div>)
})
if(location.protocol!=='file:'&&!window.AndroidApp&&!(window as any).Capacitor?.isNativePlatform?.()&&'serviceWorker' in navigator)
 navigator.serviceWorker.register('./sw.js').catch(console.error)
