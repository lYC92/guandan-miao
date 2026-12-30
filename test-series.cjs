const G=require('./game'), assert=require('node:assert/strict')
const sorted=a=>a.slice().sort((a,b)=>a-b)
let seed=1988
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function exchange(done,req,t=12){
 const g=G.series(0,rng),pool=G.deck().filter(c=>!req.flat().includes(c))
 g.trump=t
 g.hands=req.map(h=>[...h,...pool.splice(0,27-h.length)])
 G.prepareExchange(g,done)
 return g
}
function finish(g){
 while(G.pending(g)){
   const seat=g.turn,v=G.view(g,seat)
   assert.equal(v.hand.length,28)
   assert.ok(G.play(g,seat,[]))
   const a=G.suggest(v)
   assert.equal(G.play(g,seat,a.cards),'')
 }
 assert.equal(g.turn,g.exchange.lead)
 assert.deepEqual(g.hands.map(h=>h.length),[27,27,27,27])
 assert.deepEqual(sorted(g.hands.flat()),G.deck())
}
let g=exchange([0,1,2],[[107],[],[],[53,25]])
assert.equal(g.exchange.kind,'单贡');assert.equal(g.exchange.pairs[0].card,53)
assert.ok(G.play(g,0,[53]));finish(g)
g=exchange([0,2],[[],[53],[],[107]])
assert.equal(g.exchange.kind,'抗贡');finish(g)
g=exchange([0,1,2],[[],[],[],[53,107]])
assert.equal(g.exchange.kind,'抗贡');finish(g)
g=exchange([0,2],[[107],[53],[],[52]])
assert.equal(g.exchange.kind,'双贡');assert.equal(g.exchange.lead,1);finish(g)
g=exchange([0,2],[[107,53],[52],[],[106]])
assert.equal(g.exchange.lead,1);finish(g)
g=exchange([1,3],[[106],[53,107],[52],[]])
assert.equal(g.exchange.lead,2);finish(g)
assert.deepEqual(G.returnable({hand:[11,8,10,9],trump:8}),[9])
assert.deepEqual(G.returnable({hand:[11,8,10,9,12],trump:8}),[12])
for(let t=0;t<=12;t++){
 const wild=13+t,other=(t+1)%12
 const read=cs=>G.verdict({win:null,turn:0,seat:0,hand:cs,trump:t},cs)
 assert.equal(read([wild]).value,12)
 assert.equal(read([other,other+26,wild]).type,'三张')
 assert.equal(read([0,1,2,3,4]).type,'同花顺')
 assert.equal(read([wild,53]).type,undefined)
 assert.equal(read([53]).value,14)
 assert.equal(read([52]).value,13)
 assert.deepEqual(sorted(Array.from({length:15},(_,i)=>G.power(i,t))),Array.from({length:15},(_,i)=>i))
}
for(const [owner,places,pass] of [[0,[0,2],true],[0,[0,1,2],true],[0,[0,1,3],false],[1,[0,2],false]]){
 const g=G.series(0,rng)
 g.series.scores=[11,11];g.series.owner=owner;g.trump=11
 g.done=places.slice(0,-1);g.turn=places.at(-1)
 g.hands[g.turn]=[0]
 assert.equal(G.play(g,g.turn,[0]),'')
 assert.equal(g.series.champion,pass?0:null)
 if(pass)assert.throws(()=>G.next(g,rng))
 else assert.equal(G.next(g,rng).trump,11)
}
let count=0
for(let i=0;i<24;i++){
 let g=G.series(i%3,rng)
 while(true){
  count++
  while(g.win===null){
   const v=G.view(g,g.turn)
   assert.ok(!('hands' in v))
   assert.equal(G.play(g,g.turn,G.suggest(v,i%3).cards),'')
   assert.ok(g.events.length<400)
  }
  assert.deepEqual(sorted(g.hands.flat().concat(g.events.flatMap(e=>e.cards))),G.deck())
  const last=g.series.log.at(-1)
  assert.equal(g.win,g.done[0]%2)
  assert.equal(g.series.owner,g.win)
  assert.ok(g.series.log.length<100)
  if(g.series.champion!==null){assert.equal(last.trump,11);assert.ok(g.raise>=2);break}
  g=G.next(g,rng)
  assert.equal(g.trump,last.to);finish(g)
 }
}
console.log('24 complete matches,',count,'deals passed')

