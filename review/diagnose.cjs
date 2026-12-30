// One-factor swaps at the first divergence. Effects can overlap.
const fs=require('node:fs'),assert=require('node:assert/strict')
const A=require('./v130.cjs'),B=require('./v140.cjs')
const both=fs.readFileSync(__dirname+'/dual1.cjs','utf8')
function testPlan(src){
 return new Function(src.replace(" return {coach,power"," return {plan,coach,power")+";return Game.plan")()
}
const swaps={
  belief:testPlan(both.replace('const model=possibleHands(v,short)','const model=possibleHands(v,true)')),
  search:testPlan(both.replace('const horizon=short?', 'const horizon=true?').replace('const tries=short?','const tries=true?').replace('work>(short?', 'work>(true?').replace('row.value+(short?', 'row.value+(true?')),
  choices:testPlan(both.replace('if(!short&&!v.best&&v.hand.length<=14)','if(false)')),
  bomb:testPlan(both.replace("if(!short&&!last&&a.type==='炸弹'", "if(false&&!last&&a.type==='炸弹'"))
}
const full=testPlan(both)
const eq=(x,y)=>x.length===y.length&&x.every(c=>y.includes(c))
const traces=new Map(require('./flips.json').map(x=>[x.id,x]))
let s=891721
const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
for(let level=0;level<2;level++)for(let i=1;i<=1200;i++){
 const g=A.deal('gd',level,random);g.turn=(i-1)%4;g.trump=Math.floor(random()*13)
 const row=traces.get(level+'-'+i)
 if(!row)continue
 const c=row.changes[0]
 for(const [p,h] of row.loss.slice(0,c.i))assert.equal(A.play(g,p,h),'')
 const v=A.view(g,0),a=A.coach(v),b=B.coach(v)
 assert(eq(a.cards,full(v,true,true).cards)&&eq(b.cards,full(v,true,false).cards))
 assert(eq(row.regressed?a.cards:b.cards,c.other))
 row.state={cards:v.hand,against:v.best&&[v.best.seat,v.best.cards]}
 row.switches=Object.keys(swaps).filter(k=>eq(swaps[k](v,true,false).cards,a.cards))
}
const out=[...traces.values()]
for(const regressed of [true,false]){
 const rows=out.filter(r=>r.regressed===regressed)
 console.log(regressed,rows.length,'none',rows.filter(x=>!x.switches.length).length)
 for(const k of Object.keys(swaps)){
   const arr=rows.filter(x=>x.switches.includes(k))
   console.log(k,arr.length,arr.filter(x=>x.changes[0].rescued).length)
 }
}
fs.writeFileSync(__dirname+'/diagnosis.json',JSON.stringify(out))
