import {fold} from './normalize.ts'
type Custom={id:string;name:string;category:string;text:string;uses:number}
interface List {
 id:string
 name:string
 items:string[]
 pinned:string[]
 markersOn:boolean
 used:Record<string,number>
 maxOverrides:Record<string,number>
 notes:Record<string,string>
 custom:Record<string,Custom>
}
interface Profile {
 lists:List[]
 activeListId:string
 tagOverrides:Record<string,string[]>
}
function addList(profile:Profile,list:List){
 if(profile.lists.some(l=>l.id===list.id))list.id=crypto.randomUUID()
 profile.lists.push(list)
}
export function appendList<P extends Profile>(base:P,incoming:List){
 const next=structuredClone(base),list=structuredClone(incoming)
 addList(next,list)
 next.activeListId=list.id
 return next
}
function sameCard(a:Custom,b:Custom){
 return a.name===b.name&&a.category===b.category&&a.text===b.text&&a.uses===b.uses
}
function mergeList(target:List,source:List){
 const remap=new Map<string,string>()
 for(const card of Object.values(source.custom)){
  const old=target.custom[card.id]
  if(old&&!sameCard(old,card)){
   const id=crypto.randomUUID()
   remap.set('custom:'+card.id,'custom:'+id)
   card.id=id
  }
  target.custom[card.id]=card
 }
 const key=(id:string)=>remap.get(id)??id
 target.markersOn ||= source.markersOn
 target.items=[...new Set([...target.items,...source.items.map(key)])]
 target.pinned=[...new Set([...target.pinned,...source.pinned.map(key)])]
 for(const field of ['used','maxOverrides'] as const)
  for(const [id,n] of Object.entries(source[field]))target[field][key(id)]??=n
 for(const [id,note] of Object.entries(source.notes))target.notes[key(id)]??=note
}
// Work on copies. A failed write must not mutate the active profile or the import.
export function mergeProfiles<P extends Profile>(base:P,incoming:Profile):P{
 const next=structuredClone(base)
 for(const list of structuredClone(incoming.lists)){
  const match=next.lists.find(l=>fold(l.name)===fold(list.name))
  if(match)mergeList(match,list)
  else addList(next,list)
 }
 Object.assign(next.tagOverrides,structuredClone(incoming.tagOverrides))
 return next
}
