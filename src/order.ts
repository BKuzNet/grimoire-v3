/** Move across visible neighbours while preserving hidden slots and pin groups. */
export function moveVisible(items:string[], visible:string[], pins:string[], key:string, dir:number):boolean {
 if(Math.abs(dir)!==1)return false
 const pinned=new Set(pins)
 const group=visible.filter(id=>pinned.has(id)===pinned.has(key))
 const pos=group.indexOf(key)
 if(pos<0||!group[pos+dir])return false
 const a=items.indexOf(key),b=items.indexOf(group[pos+dir])
 if(a<0||b<0)return false
 ;[items[a],items[b]]=[items[b],items[a]]
 return true
}
