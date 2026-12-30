// Paired deals, changing only the advice followed by seat 0.
const G=require('./game'),assert=require('node:assert/strict')
const n=Number(process.argv[2]||100),seed=Number(process.argv[3]||139)
let s=seed
const random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
function simulate(g,coach,level,stats){
 while(g.win===null){
   const v=G.view(g,g.turn),start=performance.now()
   const a=g.turn?G.suggest(v,level):G.coach(v,coach)
   if(!g.turn){
     stats.ms.push(performance.now()-start)
     if(!v.best)stats.leads++
     if(v.best&&!G.ally(v,v.best.seat)&&a.cards.length&&g.hands[v.best.seat].length)stats.replies++
   }
   assert.equal(G.play(g,g.turn,a.cards),'')
   assert.ok(g.events.length<500)
 }
 stats.first+=Number(g.done[0]===0)
 stats.wins+=Number(g.win===0)
 stats.grade+=(g.win===0?1:-1)*g.raise
 return g.win
}
for(const level of [0,1]){
 const data=[0,1].map(()=>({first:0,wins:0,grade:0,leads:0,replies:0,ms:[]}))
 let gains=0,losses=0
 for(let i=0;i<n;i++){
  const g=G.deal('gd',level,random)
  g.turn=i%4;g.trump=Math.floor(random()*13)
  const a=simulate(structuredClone(g),false,level,data[0]),b=simulate(g,true,level,data[1])
  gains+=Number(a>b);losses+=Number(a<b)
 }
 console.log({level,seed,n,gains,losses},data.map(({ms,...d})=>({...d,p95:ms.sort((a,b)=>a-b)[Math.floor(ms.length*.95)].toFixed(1),max:ms.at(-1).toFixed(1)})))
}
