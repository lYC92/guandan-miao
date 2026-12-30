const G=require('./game'),assert=require('node:assert/strict')
const reply=(hand,cs=[],others=[15,16,17],seat=3,played=[])=>{
 const g=G.deal('gd')
 g.hands[0]=hand
 const v=G.view(g,0)
 v.counts=[hand.length,...others]
 if(cs.length)v.best={...G.verdict({...v,hand:cs},cs),seat}
 v.events=played.map(cards=>({cards})).concat(v.best?[v.best]:[])
 const before=structuredClone(v)
 const a=G.coach(v)
 assert.deepEqual(v,before)
 assert.equal(typeof G.verdict(v,a.cards),'object')
 console.log(hand.map(G.label).join(' '),'→',a.cards.map(G.label).join(' ')||'过',a.why)
 return a
}
const bomb=[3,16,29,42]
const plan=reply([...bomb,0,13,26,5,18],[53])
assert.equal(plan.type,'炸弹')
assert.equal(plan.followUp.type,'三带二')
assert.equal(new Set([...plan.cards,...plan.followUp.cards]).size,9)
assert.equal(reply([0,13,53],[ ],[1,9,10]).cards[0],53)
assert.equal(reply([...bomb,0,13,26,5,18]).type,'炸弹')
assert.equal(reply([0,13,7,53],[8],[1,10,8]).cards[0],53)
assert.notEqual(reply([0,13,7,9],[ ],[1,10,8]).type,'单张')
assert.equal(reply([4,17,6,53],[3],[13,1,8],2).type,'过')
assert.equal(reply([3,16],[2,15],[15,1,16],2).type,'对子')
assert.equal(reply([0,13,26,1,14,3],[53]).type,'过')
assert.equal(reply([0,13,26,1,14,52],[],[9,9,9],3,[[53,107]]).cards[0],52)
assert.equal(reply([0,13,26,1,14,53]).cards[0],53)
assert.equal(reply([0,13,26,1,14,52,53,106,107],[4,5,19,20,21]).type,'四王炸')
console.log('Coach endgame cases passed')

// Run a real game. The current player never receives hidden cards, even
// when a branch considers the full sequence through the next few leads.
for(const start of [71,74]){
let seed=start
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const table=G.deal('gd',1,rng)
let inferred=false,deep=false,compared=false
while(table.win===null){
 const v=G.view(table,table.turn)
 assert.equal('hands' in v,false)
 const before=structuredClone(v)
 const a=v.seat?G.suggest(v,1):G.coach(v)
 assert.deepEqual(v,before)
 if(a.read){
   const hidden=structuredClone(table)
   if(hidden.hands[1].length&&hidden.hands[3].length){
     const temp=hidden.hands[1][0]
     hidden.hands[1][0]=hidden.hands[3][0];hidden.hands[3][0]=temp
     assert.deepEqual(G.coach(G.view(hidden,0)),a)
   }
   if(a.read.clue){
     const c=a.read.clue
     assert(v.events.some(e=>e.seat===c.seat&&e.type==='过'))
     assert(!G.ally(v,c.seat))
     inferred=true
   }
   assert(a.read.count>0&&a.read.alternatives>=2)
   deep||=a.read.horizon>0
   compared||=a.read.alternatives>=3
 }
 assert.equal(G.play(table,table.turn,a.cards),'')
}
assert(deep&&compared)
if(start===74)assert(inferred)
}
console.log('Live prediction, pass evidence, multiple choices and hidden-hand independence passed')

// Deal 72 in the original junior sample. Playing all five tens saves a
// turn. Both opponents must pass and A finishes before a joker can reply.
{
 const row=require('./review/base.json').find(r=>r.id==='0-72')
 const g=structuredClone(row.deal)
 for(const [seat,cs] of row.line.slice(0,45))assert.equal(G.play(g,seat,cs),'')
 const a=G.coach(G.view(g,0))
 assert.equal(a.type,'炸弹')
 assert.equal(a.cards.length,5)
 while(!g.done.length){
   const v=G.view(g,g.turn)
   assert.equal(G.play(g,g.turn,(g.turn?G.suggest(v,g.level):G.coach(v)).cards),'')
 }
 assert.equal(g.done[0],0)
 console.log('Five tens regression passed')
}