const G=require('./game.js'),assert=require('node:assert/strict')
let s=15652
const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
function check(g){
 const v=G.view(g,g.turn),before=structuredClone(v)
 const a=G.coach(v),r=a.read
 assert.deepEqual(v,before)
 assert.equal(typeof G.verdict(v,a.cards),'object')
 assert.ok(r?.team)
 const {samples,wins,alternative,otherWins}=r.team
 assert.equal(typeof G.verdict(v,alternative.cards),'object')
 assert.notDeepEqual(a.cards.slice().sort(),alternative.cards.slice().sort())
 assert.equal(samples.reduce((x,y)=>x+y),r.count)
 assert.equal(wins.reduce((x,y)=>x+y),r.win)
 assert.equal(r.win+r.lose,r.count)
 for(const [i,n] of samples.entries()){
   assert.ok(wins[i]>=0&&wins[i]<=n)
   assert.ok(otherWins[i]>=0&&otherWins[i]<=n)
 }
 return a
}
// Rotating the players must not give a seat special access to information.
for(let level=0;level<2;level++){
 const g=G.deal('gd',level,random)
 g.trump=level?5:12
 const first=check(g)
 assert.ok(first.read.team.samples.every(n=>n>0))
 for(let i=1;i<4;i++){
   g.hands.unshift(g.hands.pop());g.turn=i
   const a=check(g)
   assert.deepEqual(a.cards,first.cards)
   assert.deepEqual(a.read.team,first.read.team)
 }
}
// An opponent passed a low single and later showed a higher card.
// A policy that always beats it if able is inconsistent with the evidence.
{
 const g=G.deal('gd',0,random)
 const required=[[0,1,53],[11],[],[]]
 const rest=G.deck().filter(c=>!required.flat().includes(c))
 g.hands=required.map(h=>h.concat(rest.splice(0,27-h.length)))
 for(const cs of [[0],[],[],[],[1],[11],[],[]])assert.equal(G.play(g,g.turn,cs),'')
 const a=check(g)
 assert.equal(a.read.team.samples[0],0)
 assert.ok(a.read.team.samples.slice(1).every(n=>n>0))
 const hidden=structuredClone(g)
 ;[hidden.hands[1][0],hidden.hands[3][0]]=[hidden.hands[3][0],hidden.hands[1][0]]
 assert.deepEqual(G.coach(G.view(hidden,0)),a)
}
console.log('Team forecasts, seat rotation, concealed strength and hidden-card independence passed')

// Deal 18 on the development table. Both the partner and the preceding
// opponent have one card. Overtaking the 6 can block our partner as well.
{
 s=603117
 let g
 for(let i=0;i<=34;i++){
   g=G.deal('gd',i%2,random)
   g.turn=(i>>1)%4
   g.trump=Math.floor(random()*13)
 }
 const line=[
   [65,20,12,25,13,39],[79,92,54,80,55,74],[26,93,68,27,56,28],[],[],[59,18,31,98],[11,24,78,91],[],
   [],[],[38],[3],[17],[62],[63],[],
   [],[64],[46],[52],[],[],[53],[],
   [],[],[82,83,30,72,6],[29,4,5,73,100],[71,44,19,61,21],[7,75,89,36,104],[],[],
   [],[15,95],[60,32],[8,47],[22,35],[33,87],[],[],
   [],[58,97],[23,77],[37,50],[],[],[],[66,51,105],
   [57,16,42],[],[],[],[1,14],[34,88],[],[],
   [],[70],[76],[106],[],[],[107],[],
   [],[],[96]
 ]
 for(const cards of line)assert.equal(G.play(g,g.turn,cards),'')
 assert.deepEqual(g.hands.map(h=>h.length),[12,8,1,1])
 const a=check(g)
 assert.equal(a.type,'过')
 assert.ok(a.read.team.mateNext>a.read.team.otherMateNext)
 assert.match(a.why,/搭档/)
 const explanation=require('./coach-notes.js').explain(G.view(g,0),a,[90])
 assert.match(explanation.risk,/搭档/)
 assert.ok(explanation.team.mateNext>explanation.team.otherMateNext)
 assert.equal(G.play(g,0,a.cards),'')
 while(!g.done.length){
   const v=G.view(g,g.turn)
   assert.notEqual(g.turn,0)
   assert.equal(G.play(g,g.turn,G.suggest(v,g.level).cards),'')
 }
 assert.deepEqual(g.done,[2])
 console.log('Partner finish passed')
}
