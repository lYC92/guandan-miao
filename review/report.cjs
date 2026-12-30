// Plain mobile HTML. Regenerate after review/verify.cjs and the paired runs.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {base}=require('./analyze.cjs'),G=require('./v130.cjs')
const test=require('./holdout.json'),replayed=require('./updated.json')
const updated=new Map(replayed.map(x=>[x.id,x]))
const data=require('./verified.json').sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}))
for(const d of data){
 const r=updated.get(d.id),g=structuredClone(base.get(d.id).deal)
 d.live=r.line.map(([p,h])=>{
   assert.equal(G.play(g,p,h),'')
   const e=g.events.at(-1)
   return [p,h,e.round,e.type]
 })
 assert.equal(g.done[0],r.first)
 d.saved=r.first%2===0
}
const result=rows=>{
 const before=rows.filter(r=>r.previous%2===0).length,after=rows.filter(r=>r.first%2===0).length
 const rescued=rows.filter(r=>r.previous%2===1&&r.first%2===0).length
 return [rows.length,before,after,rescued,rescued+before-after]
}
assert.deepEqual(result(replayed),[2400,1925,1996,169,98])
assert.deepEqual(result(test),[2400,1923,1980,164,107])
assert.equal(data.filter(x=>x.saved).length,169)
const html=fs.readFileSync(__dirname+'/report-template.html','utf8').replace('__DATA__',()=>JSON.stringify(data))
 .replace('__CAT__','data:image/svg+xml;base64,'+fs.readFileSync(__dirname+'/../cat.svg').toString('base64'))
fs.writeFileSync(__dirname+'/../review.html',html)
console.log(data.length,'verified reviews',html.length)

