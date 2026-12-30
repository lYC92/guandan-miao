const fs=require('node:fs'),assert=require('node:assert/strict')
const G=require('./v140.cjs')
const flip=new Map(require('./diagnosis.json').filter(x=>x.regressed).map(x=>[x.id,x]))
const combo=require('./combined.json'),fresh=require('./validated.json')
const rates=d=>['older','before','first'].map(k=>d.filter(x=>x[k]%2===0).length)
function row(name,rows){
 return '<tr><td>'+name+'</td>'+rates(rows).map(n=>'<td>'+n+'</td>').join('')+'</tr>'
}
let s=891721
const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
for(let l=0;l<=1;l++)for(let i=0;i<1200;i++){
 const g=G.deal('gd',l,random);g.turn=i%4;g.trump=Math.floor(random()*13)
 const d=flip.get(l+'-'+(i+1))
 if(!d)continue
 const c=combo[l*1200+i]
 assert.equal(d.id,c.id)
 d.live=c.line;d.saved=c.first%2===0
 d.count=d.changes[0].rescued?1:d.example?2:3
 for(const k of ['live','example','win','loss']){
   if(!d[k])continue
   const t=structuredClone(g)
   d[k]=d[k].map(([p,h])=>{
     assert.equal(t.done.length,0)
     assert.equal(G.play(t,p,h),'')
     return [p,h,t.events.at(-1).round]
   })
   assert.equal(t.done[0]%2===0,k==='live'?d.saved:k!=='loss')
 }
}
const data=[...flip.values()]
assert.equal(data.length,107)
assert.deepEqual([1,2,3].map(n=>data.filter(x=>x.count===n).length),[94,5,8])
const output='<table><tr><th>样本</th><th>1.3 胜</th><th>1.4 胜</th><th>合并胜</th></tr>'+row('原 2400 副',combo)+[0,1].map(l=>row('新'+(l?'中级':'初级')+' 2400',fresh.filter(x=>x.level===l))).join('')+row('新 4800 副',fresh)+'</table>'
const html=fs.readFileSync(__dirname+'/compare-template.html','utf8').replace('__DATA__',()=>JSON.stringify(data)).replace('__CAT__','data:image/svg+xml;base64,'+fs.readFileSync(__dirname+'/../cat.svg').toString('base64')).replace('__REC__',data.filter(x=>x.saved).length).replace('__RESULTS__',output)
fs.writeFileSync(__dirname+'/../compare.html',html)
console.log('Validated',data.length,'regressions, wins',rates(combo),rates(fresh))
