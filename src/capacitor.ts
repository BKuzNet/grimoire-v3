import {searchPlan} from './search'
import type { Mobile } from './mobile'
export async function capacitor():Promise<Mobile|null>{
  const {Capacitor}=await import('@capacitor/core')
  if(!Capacitor.isNativePlatform())return null
  const [{CapacitorSQLite,SQLiteConnection},{App},{Share},{Haptics},{KeepAwake},{Filesystem,Directory,Encoding}]=await Promise.all([
   import('@capacitor-community/sqlite'),import('@capacitor/app'),import('@capacitor/share'),import('@capacitor/haptics'),import('@capacitor-community/keep-awake'),import('@capacitor/filesystem')])
  async function connect(){
   const sqlite=new SQLiteConnection(CapacitorSQLite)
   const db=await sqlite.createConnection('grimoire',false,'no-encryption',1,false)
   await db.open()
   await db.execute("CREATE TABLE IF NOT EXISTS edition(k TEXT PRIMARY KEY);")
   let trigram=true
   try {
    await db.execute("CREATE VIRTUAL TABLE IF NOT EXISTS docs USING fts5(id UNINDEXED,body,tokenize='trigram');",false)
    await db.query("SELECT id FROM docs WHERE docs MATCH ? LIMIT 1",['"abc"'])
   }catch{
    trigram=false
    await db.execute("CREATE TABLE IF NOT EXISTS docs_plain(id TEXT PRIMARY KEY,body TEXT NOT NULL);")
   }
   return {db,trigram,table:trigram?'docs':'docs_plain'} as const
  }
  // A missing tokenizer or DB must not disable share, haptics or the back button.
  const connection=connect().catch(()=>null)
  App.addListener('backButton',()=>{if(!window.grimoireAndroidBack?.())App.minimizeApp()})
  return {
   async index(key,load){
    const index=await connection
    if(!index)throw Error('SQLite unavailable')
    const {db,table}=index
    key=table+'/'+key
    if((await db.query('SELECT k FROM edition WHERE k=?',[key])).values?.length)return
    const rows=await load()
    await db.beginTransaction()
    try{
     await db.execute('DELETE FROM edition; DELETE FROM '+table+';',false)
     for(let n=0;n<rows.length;n+=100)await db.executeSet(rows.slice(n,n+100).map(values=>({statement:'INSERT INTO '+table+'(id,body) VALUES (?,?)',values})),false)
     await db.run('INSERT INTO edition VALUES(?)',[key],false)
     await db.commitTransaction()
    }catch(e){await db.rollbackTransaction();throw e}
   },
   async search(q){
    const index=await connection
    if(!index)throw Error('SQLite unavailable')
    const {db,table,trigram}=index
    const {sql,params}=searchPlan(q,trigram,table)
    return (await db.query(sql,params)).values?.map((r:{id:string})=>r.id)||[]
   },
   async share(text){await Share.share({text})},vibrate(){void Haptics.selectionChanged()},keep(on){void(on?KeepAwake.keepAwake():KeepAwake.allowSleep())},
   async exportFile(data,name){
    const {uri}=await Filesystem.writeFile({directory:Directory.Cache,path:name.replace(/[^\p{L}\d ._-]/gu,'_'),data,encoding:Encoding.UTF8})
    await Share.share({files:[uri]})
   }
  }
}
