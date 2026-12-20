export interface Mobile{
 index(key:string,load:()=>Promise<string[][]>):Promise<void>
 search(q:string):Promise<string[]>
 share(text:string):Promise<void>
 vibrate():void
 keep(on:boolean):void
 exportFile?(data:string,name:string):Promise<void>
}
export async function mobile():Promise<Mobile|null>{
 const host=window.AndroidApp
 if(host?.searchIndex)return {
  async index(key,load){
   if(host.hasIndex(key))return
   const rows=await load()
   host.beginIndex()
   try{
    for(let i=0;i<rows.length;i+=80)host.indexRows(JSON.stringify(rows.slice(i,i+80)))
    host.commitIndex(key)
   }catch(e){host.abortIndex();throw e}
  },
  async search(q){return JSON.parse(host.searchIndex(q))},
  async share(text){host.share(text)},vibrate(){host.touch()},keep(on){host.setKeepScreenOn(on)}
 }
 if(__CAP__){
  return (await import('./capacitor')).capacitor()
 }
 return null
}
