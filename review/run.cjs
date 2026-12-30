// Reproduce bench-coach's exact deal order. The grade and starting seat
// rotate; only seat zero ever deviates, and the other cats keep their policy.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads')
const old=require('./v130.cjs'),now=require('../game.js')
const [mode='base',tag=mode,n='1200',seed='120783',engine='../game.js']=process.argv.slice(2)
const file=name=>__dirname+'/'+name+'.json'
const clone=g=>({...g,hands:g.hands.slice(),done:g.done.slice(),events:g.events.slice()})
const apply=(g,cs)=>assert.equal(old.play(g,g.turn,cs),'')
const auto=g=>{while(!g.done.length&&g.turn)apply(g,old.suggest(old.view(g,g.turn),g.level).cards)}
const turns=g=>g.events.map(e=>[e.seat,e.cards])
function finish(g,bot){
 while(!g.done.length){
   auto(g)
   if(!g.done.length)apply(g,bot.coach(old.view(g,0)).cards)
 }
 return g
}
function alternatives(g){
 const opts=old.moves(old.view(g,0))
 if(g.best)opts.push({cards:[],type:'过'})
 return opts
}
function replay(row){
 const g=clone(row.deal),steps=[]
 for(const [seat,cs] of row.line){
   assert.equal(seat,g.turn)
   if(seat===0)steps.push([clone(g),cs])
   apply(g,cs)
 }
 assert.equal(g.done[0],row.first)
 let tried=0,options=0
 for(const [st,cs] of steps.reverse()){
   const moves=alternatives(st).filter(m=>m.cards.length!==cs.length||m.cards.some(c=>!cs.includes(c)))
   options+=moves.length
   for(const a of moves){
     const t=clone(st)
     apply(t,a.cards)
     finish(t,old)
     tried++
     if(t.done[0]%2===0)return {id:row.id,tried,at:st.events.length,line:turns(t),first:t.done[0]}
   }
 }
 return {id:row.id,tried,options}
}
function job(row){
 if(mode==='single')return replay(row)
 if(mode==='search'||mode==='triple')return require('./search.cjs')(row,{clone,apply,auto,turns,alternatives,finish,old})
 if(mode==='base'){
   const g=finish(clone(row.deal),old)
   return {...row,line:turns(g),first:g.done[0]}
 }
 if(mode==='fresh')row.first=finish(clone(row.deal),old).done[0]
 const bot=require(engine),g=finish(clone(row.deal),bot)
 return {id:row.id,level:row.deal.level,first:g.done[0],line:turns(g),previous:row.first}
}
if(isMainThread){
 let rng=+seed
 const random=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296)
 let jobs=[]
 if(mode==='base'||mode==='fresh'){
   for(let level of [0,1])for(let i=0;i<+n;i++){
     const g=old.deal('gd',level,random)
     g.turn=i%4;g.trump=Math.floor(random()*13)
     jobs.push({id:level+'-'+(i+1),deal:g})
   }
 }else{
   jobs=JSON.parse(fs.readFileSync(file('base')))
   if(mode==='single'||mode==='search')jobs=jobs.filter(j=>j.first%2)
   if(mode==='triple')jobs=jobs.filter(j=>j.id==='1-1019')
   if(mode==='search'){
     const ids=new Set(JSON.parse(fs.readFileSync(file('single'))).filter(j=>!j.line).map(j=>j.id))
     jobs=jobs.filter(j=>ids.has(j.id))
   }
   if(mode==='eval'&&+n<1200)jobs=jobs.filter(j=>Number(j.id.split('-')[1])<=+n)
 }
 let k=0,complete=0,started=Date.now()
 fs.writeFileSync(file(tag)+'.log','')
 const results=[]
 function send(w){
   if(k===jobs.length){w.terminate();return}
   w.postMessage([k,jobs[k]]);k++
 }
 for(let p=0;p<Math.min(8,jobs.length);p++){
   const w=new Worker(__filename,{argv:process.argv.slice(2)})
   w.on('message',([i,r])=>{
     results[i]=r;complete++
     fs.appendFileSync(file(tag)+'.log',JSON.stringify(r)+'\n')
     if(complete%200===0)console.log(complete,Math.round((Date.now()-started)/1000)+'s')
     if(complete===jobs.length){
       fs.writeFileSync(file(tag),JSON.stringify(results))
       for(let l of [0,1]){
         const rows=results.filter(r=>r.id.startsWith(l+'-'))
         console.log(l,rows.length,rows.filter(r=>r.first%2===0).length,'wins',rows.filter(r=>r.previous%2===1&&r.first%2===0).length,'rescued',rows.filter(r=>r.previous%2===0&&r.first%2===1).length,'lost')
       }
     }
     send(w)
   })
   send(w)
 }
}else parentPort.on('message',([i,r])=>parentPort.postMessage([i,job(r)]))

