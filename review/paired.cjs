// Compare two coaches on identical deals. Keep rules and all three bots fixed.
const {Worker,isMainThread,parentPort}=require('node:worker_threads')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const [engine,output,n='500',seed='603117',reference,opponents]=process.argv.slice(2)
const path=require('node:path')
assert.ok(engine&&output&&Number.isSafeInteger(+n)&&+n>0&&Number.isInteger(+seed),
 'Usage: node review/paired.cjs engine output count seed [baseline.json|-] [frozen-opponents.cjs]')
const stress=!!opponents
const G=require('../game.js')
if(isMainThread){
 const rows=[],jobs=[]
 let s=Number(seed),next=0,finished=0
 const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<Number(n);i++)for(let level=0;level<2;level++){
   const g=G.deal('gd',level,random)
   g.turn=i%4;g.trump=Math.floor(random()*13)
   jobs.push(g)
 }
 const baseline=reference&&reference!=='-'&&JSON.parse(fs.readFileSync(reference))
 if(baseline){
   assert.equal(baseline.seed,seed)
   assert.equal(baseline.stress,stress)
   assert.equal(baseline.rows.length,jobs.length)
   baseline.rows.forEach((r,id)=>{
     assert.equal(r.id,id)
     assert.equal(r.level,jobs[id].level)
   })
 }
 function report(level){
   const sample=rows.filter(r=>level==='all'||r.level===level)
   const count=f=>sample.filter(f).length
   const wins=count(r=>r.win),first=count(r=>r.first===0)
   const times=sample.flatMap(r=>r.ms).sort((a,b)=>a-b)
   const result={level,n:sample.length,wins,first,p95:times[Math.floor(.95*times.length)],max:times.at(-1)}
   if(baseline){
     const before=r=>baseline.rows[r.id].win
     const gains=count(r=>r.win&&!before(r)),losses=count(r=>!r.win&&before(r))
     // Paired outcomes are +1, 0 or -1. Estimate the uncertainty of their mean.
     const total=sample.length,delta=(gains-losses)/total
     const error=1.96*Math.sqrt(((gains+losses)/total-delta**2)/(total-1))
     const pp=x=>+(x*100).toFixed(2)
     Object.assign(result,{before:count(before),gains,losses,deltaPP:pp(delta),
       ci95PP:total>1?[pp(delta-error),pp(delta+error)]:null})
   }
   console.log(result)
 }
 function send(w){
   if(next===jobs.length){w.terminate();return}
   w.postMessage({id:next,g:jobs[next++]})
 }
 for(let i=0;i<Math.min(4,jobs.length);i++){
   const w=new Worker(__filename,{argv:process.argv.slice(2)})
   w.on('message',r=>{
     rows[r.id]=r
     if(++finished%100===0)console.log(finished,Math.round(process.uptime())+'s')
     if(finished===jobs.length){
       fs.writeFileSync(output,JSON.stringify({seed,stress,rows}))
       report(0);report(1);report('all')
     }
     send(w)
   })
   send(w)
 }
}else{
 const bot=require(path.resolve(engine))
 const other=stress?require(path.resolve(opponents)):G
 function choose(v){
   if(!v.seat)return bot.coach(v)
   if(!stress||v.seat===2)return G.suggest(v,v.level)
   // Keep the teammate on its normal level. Only the two opponents change.
   return v.level===0?other.suggest(v,2):other.coach(v,false)
 }
 parentPort.on('message',({id,g})=>{
   const ms=[]
   while(!g.done.length){
     const v=G.view(g,g.turn),start=performance.now()
     const a=choose(v)
     if(!v.seat)ms.push(+((performance.now()-start).toFixed(2)))
     assert.equal(G.play(g,g.turn,a.cards),'')
     assert.ok(g.events.length<500)
   }
   parentPort.postMessage({id,level:g.level,first:g.done[0],win:g.done[0]%2===0,ms})
 })
}
