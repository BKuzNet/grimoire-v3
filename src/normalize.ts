export const fold=(v:any)=>String(v??'').toLowerCase().replaceAll('ё','е').replace(/[–—-]+/g,' ').replace(/\s+/g,' ').trim()
