let index
self.onmessage=async({data:{key,q}})=>{
 try{
  if(!index)index=new Promise((ok,fail)=>{
   const req=indexedDB.open('grimoire-3')
   req.onerror=()=>fail(req.error)
   req.onsuccess=()=>{
    const read=req.result.transaction('search').objectStore('search').get(key)
    read.onsuccess=()=>{req.result.close();ok(read.result)}
    read.onerror=()=>fail(read.error)
   }
  })
  const rows=await index
  const words=q.split(' ')
  self.postMessage({q,ids:rows.filter(([,s])=>words.every(w=>s.includes(w))).map(([id])=>id)})
 }catch{ self.postMessage({q,error:true}) }
}
