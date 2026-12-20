import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import JSZip from 'jszip'
import {searchPlan} from '../src/search.ts'
import {fold} from '../src/normalize.ts'
import {rollDiceExpr} from '../src/dice.ts'
const pack=await JSZip.loadAsync(readFileSync('private/Shadow-RU.gpack'),{checkCRC32:true})
const records=(await pack.file('ru/records.jsonl').async('string')).split('\n').map(x=>JSON.parse(x))
const rows=records.map(r=>[r.id,fold([r.name,r.tradition,r.path,r.ancestry,r.source,r.rank,r.requirements,...(r.aliases||[]),...r.paragraphs,...(r.readingParagraphs||[])].join(' '))])
assert.equal(rows.length,2300)
assert.equal(Object.keys(pack.files).filter(s=>s.endsWith('.webp')).length,378)
assert(!Object.keys(pack.files).some(s=>s.endsWith('.pdf')))
for(const trigram of [true,false]){
 const db=new DatabaseSync(':memory:')
 db.exec(trigram?"CREATE VIRTUAL TABLE docs USING fts5(id UNINDEXED,body,tokenize='trigram')":"CREATE TABLE docs_plain(id TEXT PRIMARY KEY,body TEXT NOT NULL)")
 const ins=db.prepare('INSERT INTO '+(trigram?'docs':'docs_plain')+' VALUES (?,?)')
 db.exec('BEGIN')
 for(const row of rows)ins.run(...row)
 db.exec('COMMIT')
 for(const value of ['сестра луна','какОФония','фония','оглох','1к6','грохочет каждое','к2','Призыв','погребён','теряете 2','огонь лёд','*','"','a"b','1к6 - 2','Ё','урон огнём']){
  const q=fold(value),plan=searchPlan(q,trigram,trigram?'docs':'docs_plain')
  const found=db.prepare(plan.sql).all(...plan.params).map(r=>r.id).sort()
  const expected=rows.filter(r=>q.split(' ').every(w=>r[1].includes(w))).map(r=>r[0]).sort()
  assert.deepEqual(found,expected)
 }
 db.close()
}
assert.equal(rollDiceExpr('2к6 − 2',()=>.999).total,10)
assert.equal(rollDiceExpr('1к6 - 2',()=>0).total,-1)
assert.equal(rollDiceExpr('d20',()=>.999).total,20)
assert.equal(rollDiceExpr('1d6 + 2',()=>0).total,3)
console.log('PASS: SQLite FTS5 + instr, 32 result sets, dice, archive CRC, no PDF')
