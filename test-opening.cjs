const G=require('./game.js'),N=require('./coach-notes.js'),assert=require('node:assert/strict')
let seed=6380
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
function checked(g,seat=0){
 const v=G.view(g,seat),before=structuredClone(v)
 const result=N.opening(v)
 assert.deepEqual(v,before)
 assert.equal(result.plans.length,2)
 const {hand,leader,plans,simulation}=result
 assert.equal(hand.length,27)
 assert.equal(leader,v.events[0]?.seat??v.turn)
 assert.equal(result.wild,hand.filter(c=>G.wildCard(c,g.trump)).length)
 assert.equal(result.jokers,hand.filter(c=>G.rank(c)>12).length)
 assert.notDeepEqual(plans[0].first.cards.slice().sort(),plans[1].first.cards.slice().sort())
 assert.notEqual(plans[0].name,plans[1].name)
 assert.notEqual(plans[0].first.type,plans[1].first.type)
 for(const plan of plans){
   const lead={...v,hand,turn:seat,win:null,best:null}
   assert.deepEqual(plan.first,plan.groups[0])
   assert.deepEqual(plan.groups.flatMap(a=>a.cards).sort(),hand.slice().sort())
   assert.ok(plan.why&&plan.risk&&plan.next)
   for(const a of plan.groups){
     const b=G.verdict(lead,a.cards)
     assert.equal(b.type,a.type)
     assert.equal(b.value,a.value)
     lead.hand=lead.hand.filter(c=>!a.cards.includes(c))
   }
   assert.equal(lead.hand.length,0)
 }
 if(leader!==seat)assert.equal(simulation,null)
 else if(v.level<2){
   assert.ok(simulation.samples>0)
   assert.ok(simulation.wins.every(x=>x>=0&&x<=simulation.samples))
 }
 assert.doesNotMatch(JSON.stringify(result),/undefined|NaN|Infinity/)
 return result
}
for(let i=0;i<52;i++){
 const g=G.deal('gd',i%2,random)
 g.trump=i%13
 g.turn=i%4
 const result=checked(g)
 if(i===0){
   assert.deepEqual(result.plans[0].first.cards,G.coach(G.view(g,0)).cards)
   ;[g.hands[1],g.hands[2]]=[g.hands[2],g.hands[1]]
   assert.deepEqual(result,checked(g))
   for(let j=0;j<12;j++)assert.equal(G.play(g,g.turn,G.suggest(G.view(g,g.turn)).cards),'')
   assert.deepEqual(result,checked(g))
 }
}
for(const done of [[0,2],[1,0,2],[3,1]]){
 const g=G.series(1,random)
 G.prepareExchange(g,done)
 while(G.pending(g)){
   assert.equal(N.opening(G.view(g,0)),null)
   assert.equal(G.play(g,g.turn,[G.returnable(G.view(g,g.turn))[0]]),'')
 }
 checked(g)
}
for(const need of [[25,79,52,53,106,107],G.deck().filter(c=>G.rank(c)<3),G.deck().slice(0,27)]){
 const g=G.deal('gd',1,random),pool=G.deck().filter(c=>!need.includes(c))
 g.hands=[need.concat(pool.splice(0,27-need.length)),pool.splice(0,27),pool.splice(0,27),pool]
 checked(g)
}
console.log('Opening plans cover every card once, follow the rules, handle tribute and replay, and ignore hidden hands')
