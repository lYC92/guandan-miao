const assert=require('node:assert/strict')
const G=require('./game')
const memorySet=require('./memory')
let seed=20261230
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(let d=0;d<3;d++){
 const seen=new Set()
 for(let run=0;run<1000;run++){
  const set=memorySet(G,d,random)
  assert.equal(set.length,5)
  assert.equal(set.filter(q=>q.who).length,2)
  for(const q of set){
   const all=q.own.concat(q.rows.flat())
   assert.equal(new Set(all).size,all.length)
   assert.ok(all.every(c=>Number.isInteger(c)&&c>=0&&c<108))
   assert.ok(q.rows.every(cards=>cards.length===2+d*2))
   assert.equal(q.rows.length,3)
   assert.ok(q.watch.includes(q.rank))
   assert.equal(new Set(q.watch).size,d===2?2:1)
   assert.ok(q.watch.every(r=>r>=13||d>0&&(r===11||r===q.grade)))
   const hit=c=>G.rank(c)===q.rank
   assert.equal(q.held,q.own.filter(hit).length)
   assert.equal(q.total,G.deck().filter(hit).length)
   assert.equal(q.played,q.rows.flat().filter(hit).length)
   if(q.who){
    assert.deepEqual(q.rows.map((row,i)=>row.some(hit)?i+1:0).filter(Boolean),[q.answer])
   }else{
    assert.equal(q.answer,G.deck().filter(c=>hit(c)&&!all.includes(c)).length)
    seen.add(q.answer)
   }
  }
 }
 assert.deepEqual([...seen].sort(),Array.from({length:d?9:3},(_,i)=>i))
}
console.log('15,000 memory questions passed, including every count and unambiguous seat answers')
