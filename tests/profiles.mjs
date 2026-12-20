import assert from 'node:assert/strict'
import {appendList,mergeProfiles} from '../src/profiles.ts'
import {moveVisible} from '../src/order.ts'
const a='custom:same',b='record:test',c='record:other',d='record:d'
const list={id:'primary',name:'Моё',items:[a,b],pinned:[b],notes:{[a]:'local'},used:{[b]:0},maxOverrides:{[b]:4},markersOn:false,
 custom:{same:{id:'same',name:'A',text:'local',category:'Заметка',uses:1}}}
const base={activeListId:'primary',lists:[list],tagOverrides:{test:['old']}}
const incoming={...base,lists:[{...list,name:'мое',items:[a,c,b,d],pinned:[a],used:{[b]:4,[a]:2},maxOverrides:{[a]:3},markersOn:true,notes:{[a]:'new'},
 custom:{same:{...list.custom.same,text:'incoming'}}}],tagOverrides:{test:['updated']}}
const clean=structuredClone({base,incoming})
const merged=mergeProfiles(base,incoming)
assert.deepEqual(clean,{base,incoming})
assert.equal(merged.lists.length,1)
const result=merged.lists[0],key=result.items[2]
assert.notEqual(key,a)
assert.equal(result.custom[key.split(':')[1]].text,'incoming')
assert.equal(result.notes[key],'new')
assert.equal(result.notes[a],'local')
assert.equal(result.used[b],0)
assert.equal(result.used[key],2)
assert.equal(result.maxOverrides[key],3)
assert.deepEqual(result.pinned,[b,key])
assert.deepEqual(merged.tagOverrides,incoming.tagOverrides)
assert.equal(moveVisible(result.items,[a,b,d],result.pinned,d,-1),true)
assert.deepEqual(result.items,[d,b,key,c,a])
assert.equal(moveVisible(result.items,[a,b,d],result.pinned,b,-1),false)
const other=appendList(base,list)
assert.notEqual(other.activeListId,list.id)
assert.equal(other.activeListId,other.lists[1].id)
console.log('PASS: merge collisions, markers, pins, notes, tags, list IDs and filtered moves')
