const G=require('./game.js'),N=require('./coach-notes.js'),assert=require('node:assert/strict')
let seed=2937
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function exercise(v,selected){
 const original=structuredClone(v),advice=G.coach(v)
 const n=N.explain(v,advice,selected)
 for(const p of [n.why,n.risk,n.next]){
   assert.ok(p&&p.length>4)
   assert.doesNotMatch(p,/undefined|NaN|null|Infinity/)
 }
 if(n.other){
   assert.equal(typeof G.verdict(v,n.other.cards),'object')
   assert.notDeepEqual([...advice.cards].sort(),[...n.other.cards].sort())
 }
 if(n.team){
   const t=n.team,count=t.samples.reduce((a,b)=>a+b)
   for(const field of ['mateNext','foeNext','lead','foeLead','otherMateNext','otherFoeNext','otherLead','otherFoeLead'])
     assert(t[field]>=0&&t[field]<=count)
   assert(t.mateNext+t.foeNext+t.lead<=count)
   assert(t.otherMateNext+t.otherFoeNext+t.otherLead<=count)
   assert.deepEqual(t.wins,advice.read.team.wins)
   assert.deepEqual(t.samples,advice.read.team.samples)
   assert.deepEqual(t.alternative.cards.slice().sort(),n.other.cards.slice().sort())
 }
 assert.deepEqual(v,original)
 return {n,advice}
}
const bomb=[3,16,29,42]
function position(hand,played,seat=3){
 const g=G.deal('gd',0,random)
 g.hands[0]=hand
 const v=G.view(g,0)
 if(played){
   v.best={...G.verdict({...v,hand:played},played),seat,round:1}
   v.events=[v.best]
 }
 return v
}
{
 const v=position([...bomb,0,13,26,5,18],[53])
 const {n,advice}=exercise(v,[])
 assert.equal(advice.type,'炸弹')
 assert.match(n.risk,/不能一手走完/)
 assert.match(n.next,/三个 3 带一对 8/)
 assert.ok(exercise(v,[0]).n.error)
 assert.ok(exercise(v,bomb.slice().reverse()).n.matched)
}
{
 const {n}=exercise(position([0,13],[2]))
 assert.equal(n.other,undefined)
 assert.match(n.risk,/没有合法/)
 const v=position([4,17,6,53],[3],2)
 assert.match(exercise(v,[53]).n.risk,/搭档/)
 assert.match(exercise(position([3,16],[2,15]),[]).n.risk,/走完/)
 const due=G.deal('gd',1,random)
 due.exchange={pairs:[{to:0,from:1,card:53,back:null}]}
 due.hands[0]=[0,1,14,53]
 assert.match(exercise(G.view(due,0),[1]).n.risk,/拆成单张/)
}
for(const level of [0,1]){
 const g=G.deal('gd',level,random)
 const v=G.view(g,0)
 const {n,advice}=exercise(v)
 const moves=G.moves(v)
 const alt=moves.find(a=>a.cards.length===1&&a.cards[0]!==advice.cards[0]&&a.cards[0]!==n.other.cards[0])
 assert(alt)
 const custom=exercise(v,alt.cards).n
 assert(custom.custom&&custom.team)
 const hidden=structuredClone(g)
 ;[hidden.hands[1],hidden.hands[2]]=[hidden.hands[2],hidden.hands[1]]
 assert.deepEqual(exercise(G.view(hidden,0),alt.cards).n,custom)
 assert.equal(G.compare(v,advice,[]),null)
 assert.equal(G.compare(v,advice,advice.cards),null)
 const {team}=n
 assert.deepEqual(G.compare(v,advice,team.alternative.cards),team)
 // Recreate the actual player's position even after closing a series and
 // restoring it at the end of a deal. Later choices cannot enter the advice.
 const saved=[]
 while(g.win===null){
   const view=G.view(g,g.turn)
   if(!g.turn)saved.push(structuredClone(view))
   const a=G.suggest(view,level)
   assert.equal(G.play(g,g.turn,a.cards),'')
 }
 const final=G.view(g,0)
 for(const before of saved){
   const prior=G.decisionView(final,before.events.length)
   for(const key of ['events','hand','best','counts','done','seat','turn','round','win','trump'])
     assert.deepEqual(prior[key],before[key],key)
   assert(!('hands' in prior))
 }
 assert.deepEqual(G.coach(G.decisionView(final,0)),advice)
}
console.log('Compared custom moves, forced passes, finishes, tribute, hidden cards and restored history')
