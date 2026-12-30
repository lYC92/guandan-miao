// Independently replay the original and every rescued line through first place.
// Check all decisions, including the recommendation at each overridden turn.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {base,step}=require('./analyze.cjs'),G=require('./v130.cjs')
const all=[...require('./single.json'),...require('./search.json'),...require('./triple.json')].filter(x=>x.line)
const eq=(a,b)=>a.length===b.length&&a.every(c=>b.includes(c))
const cards=cs=>cs.map(G.label).join(' ')||'过'
function trace(orig,seq,changes,first){
 const g=structuredClone(orig.deal)
 const events=[]
 for(const [i,[p,cs]] of seq.entries()){
   assert(!g.done.length)
   assert.equal(p,g.turn)
   const v=G.view(g,p)
   const a=p?G.suggest(v,g.level):G.coach(v)
   const alt=changes.find(c=>c.at===i)
   if(alt){
     assert.equal(p,0)
     assert(eq(alt.was,a.cards)&&eq(alt.to,cs)&&!eq(cs,a.cards))
     alt.round=g.round
     alt.inHand=v.hand.slice()
     alt.against=g.best&&[g.best.seat,g.best.cards]
     alt.counts=v.counts
     alt.oldType=a.type
     alt.newType=G.verdict(v,cs).type
   }else assert(eq(a.cards,cs),orig.id+' '+i+' '+cards(a.cards)+' / '+cards(cs))
   assert.equal(G.play(g,p,cs),'')
   const e=g.events.at(-1)
   events.push([p,cs,e.round,e.type])
 }
 assert.equal(g.done[0],first)
 return events
}
const data=[]
const counts={};let kings=[0,0,0],loss=[0,0,0]
for(const orig of base.values()){
 const g=orig.deal
 const n=g.hands[0].filter(c=>G.wildCard(c,g.trump)).length
 kings[n]++
 loss[n]+=orig.first%2
}
for(const row of all){
 const {orig,pos,kind}=step(row)
 const changes=row.changes||[{at:row.at,was:orig.line[row.at][1],to:row.line[row.at][1]}]
 assert(orig.first%2&&! (row.first%2))
 assert.deepEqual(orig.line.slice(0,row.at),row.line.slice(0,row.at))
 const original=trace(orig,orig.line,[],orig.first),result=trace(orig,row.line,changes,row.first)
 counts[changes.length]=(counts[changes.length]||0)+1
 data.push({id:row.id,level:orig.deal.level,trump:orig.deal.trump,hand:orig.deal.hands[0],pos,kind,changes,original,result})
}
assert.equal(new Set(data.map(x=>x.id)).size,475)
assert.equal(data.length,475)
console.log('verified',counts,'wild distribution',kings,'losses',loss)
fs.writeFileSync(__dirname+'/verified.json',JSON.stringify(data))
