import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
export function sw(dir){
 // Exclude large .gpack bundles from SW CacheStorage (iOS Safari caps CacheStorage at ~50 MB; packs persist in IndexedDB)
 const files=fs.readdirSync(dir,{recursive:true}).filter(f=>!fs.statSync(path.join(dir,f)).isDirectory()&&f!=='sw.js'&&!f.endsWith('.gpack')).sort()
 const hash=createHash('sha256')
 for(const name of files)hash.update(name).update(fs.readFileSync(path.join(dir,name)))
 const code="const key='grimoire-'+ "+JSON.stringify(hash.digest('hex').slice(0,16))+",urls="+JSON.stringify(files.map(f=>'./'+f.replaceAll('\\','/')))+";\n"
 fs.writeFileSync(path.join(dir,'sw.js'),code+[
 "self.oninstall=e=>{self.skipWaiting();e.waitUntil(caches.open(key).then(c=>c.addAll(urls)))}",
 "self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('grimoire-')&&k!==key).map(k=>caches.delete(k))))]))",
 "self.onfetch=e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(key).then(async c=>(await c.match(e.request.mode==='navigate'?'./index.html':e.request))||fetch(e.request)))}"
 ].join('\n'))
}
if(process.argv[1]?.endsWith('sw.mjs'))sw(process.argv[2])
