// Prior holdout is now diagnostic data. Use a new seed for final comparisons.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {Worker,isMainThread,parentPort}=require('node:worker_threads')
const A=require('./v130.cjs'),B=require('./v140.cjs')
const [name='flips',path='../game.js',seed='891721',count='1200',mode='same']=process.argv.slice(2)
const bot=require(path)
const copy=g=>({...g,hands:g.hands.slice(),events:g.events.slice(),done:g.done.slice()})
const play=(g,a)=>assert.equal(A.play(g,g.turn,a.cards),'')
const same=(a,b)=>a.length===b.length&&a.every(c=>b.includes(c))
const line=g=>g.events.map(e=>[e.seat,e.cards])
function simulate(g,engine,history,times){
 while(!g.done.length){
  const v=A.view(g,g.turn)
  if(v.seat){play(g,A.suggest(v,v.level));continue}
  const start=performance.now(),a=engine.coach(v)
  if(times)times.push(performance.now()-start)
  if(history)history.push({before:copy(g),a})
  play(g,a)
 }
 return g
}
function flip({id,g,prior}){
 const regressed=prior.first%2===1
 const worse=regressed?B:A,better=regressed?A:B
 const history=[]
 const loss=simulate(copy(g),worse,history),win=simulate(copy(g),better)
 assert.equal(loss.done[0]%2,1);assert.equal(win.done[0]%2,0)
 assert.deepEqual(line(regressed?loss:win),prior.line)
 assert.equal((regressed?win:loss).done[0],prior.previous)
 const changes=[]
 let example=null
 for(const {before,a} of history){
  const v=A.view(before,0),alt=better.coach(v)
  if(same(a.cards,alt.cards))continue
  const t=copy(before)
  play(t,alt);simulate(t,worse)
  const rescued=t.done[0]%2===0
  const kind=!v.best?'领出':v.best.seat===2?'搭档最大':'对手最大'
  const cs=a.cards,other=alt.cards
  const reason=!cs.length?(alt.bomb?'过→炸':'过→接'):!other.length?(a.bomb?'炸→过':'接→过'):a.bomb&&!alt.bomb?'收炸':!a.bomb&&alt.bomb?'改炸':a.type!==alt.type?'换牌型':a.value>alt.value?'换小':a.value<alt.value?'换大':'同型换牌'
  changes.push({i:before.events.length,round:v.round,counts:v.counts,kind,reason,cs,other,rescued,first:t.done[0],from:a.type,to:alt.type,read:a.read,alt:alt.read})
  if(rescued&&!example)example=line(t)
 }
 assert(changes.length)
 return {id,level:g.level,regressed,trump:g.trump,changes,example,win:line(win),loss:line(loss),hand:g.hands[0]}
}
function work(job){
 if(mode==='flips')return flip(job)
 const {id,g,prior}=job,times=[]
 const before=prior?prior.first:simulate(copy(g),B).done[0]
 const after=simulate(copy(g),bot,null,times)
 const first=after.done[0]
 return {id,level:g.level,before,first,older:prior?prior.previous:simulate(copy(g),A).done[0],times,line:mode==='same'&&prior.first%2!==prior.previous%2?line(after):undefined}
}
if(isMainThread){
 let s=+seed
 const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 const old=mode==='retest'?require('./independent.json').map(x=>({first:x.before,previous:x.older})):mode==='fresh'?null:require('./holdout.json')
 const jobs=[]
 for(let l=0;l<2;l++)for(let i=0;i<(old?old.length/2:+count);i++){
  const g=A.deal('gd',l,random);g.turn=i%4;g.trump=Math.floor(random()*13)
  const prior=old?.[l*(old.length/2)+i]
  if(mode==='flips'&&prior.previous%2===prior.first%2)continue
  if(i<+count)jobs.push({id:l+'-'+(i+1),g,prior})
 }
 let k=0,t=0
 const results=[]
 function next(w){
  if(k===jobs.length){w.terminate();return}
  w.postMessage([k,jobs[k]]);k++
 }
 for(let p=0;p<8;p++){
  const w=new Worker(__filename,{argv:process.argv.slice(2)})
  w.on('message',([i,r])=>{
   results[i]=r;t++
   if(t===jobs.length){
    fs.writeFileSync(__dirname+'/'+name+'.json',JSON.stringify(results))
    for(const level of [0,1]){
     const d=results.filter(x=>x.level===level)
     if(mode==='flips'){console.log(level,d.length,d.filter(x=>x.regressed).length);continue}
     const times=d.flatMap(r=>r.times).sort((a,b)=>a-b)
     console.log({level,n:d.length,before:d.filter(x=>!(x.before%2)).length,wins:d.filter(x=>!(x.first%2)).length,
       rescued:d.filter(r=>r.before%2&&!(r.first%2)).length,lost:d.filter(r=>!(r.before%2)&&r.first%2).length,
       restored:d.filter(r=>r.before%2&&r.older%2===0&&!(r.first%2)).length,retained:d.filter(r=>!(r.before%2)&&r.older%2&&!(r.first%2)).length,
       p95:times[Math.floor(times.length*.95)].toFixed(1),max:times.at(-1).toFixed(1)})
    }
   }
   next(w)
  })
  next(w)
 }
}else parentPort.on('message',([i,row])=>parentPort.postMessage([i,work(row)]))

