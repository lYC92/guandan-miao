const G=require('./game'), assert=require('node:assert/strict')
const testView=(m,hand)=>({...G.view(G.deal(m),0),hand})
const kind=(m,h)=>G.verdict(testView(m,h),h).type
assert.equal(kind('gd',[0,13,26,25]),'炸弹')
assert.equal(kind('gd',[0,1,2,3,4]),'同花顺')
assert.equal(kind('gd',[52,53,106,107]),'四王炸')
assert.equal(kind('gd',[25]),'单张')
assert.equal(kind('gd',[11,12,0,1,15]),'顺子')
assert.deepEqual(Object.keys(G.modes),['gd'])
const wild=G.verdict(testView('gd',[0,1,25,3,4]),[0,1,25,3,4])
assert.deepEqual(wild.as,[0,1,2,3,4])
assert.equal(wild.type,'同花顺')
const testWild=G.deal('gd')
testWild.hands=[[11,65,25,0],[1],[2],[3]]
assert.equal(G.play(testWild,0,[11,65,25]),'')
assert.equal(G.remaining(G.view(testWild,1),11),6)
assert.equal(G.remaining(G.view(testWild,1),12),7)
assert.deepEqual(testWild.events[0].as,[11,11,11])
const g=G.deal('gd')
g.hands=[[11,0,14],[53,10],[52,25,9],[107,21]]
for(const cs of [[11],[53],[],[],[]])assert.equal(G.play(g,g.turn,cs),'')
assert.equal(g.round,2)
assert.equal(g.turn,1)
assert.equal(G.remaining(G.view(g,3),14),0)
assert.equal(G.remaining(G.view(g,0),14),1)
for(const m of Object.keys(G.modes)){
 for(let i=0;i<270;i++){
  const g=G.deal(m,i%3)
  while(g.win===null){
    const v=G.view(g,g.turn)
    assert(!('hands' in v||'bottom' in v))
    for(const r of [11,12,13,14])assert.equal(G.remaining(v,r),g.hands.filter((_,p)=>p!==g.turn).flat().filter(c=>G.rank(c)===r).length)
    const a=G.suggest(v,i%3)
    assert.equal(G.play(g,v.seat,a.cards),'',JSON.stringify([v,a]))
    assert.ok(g.events.length<500)
  }
  assert.equal(g.win,g.done[0]%2)
  const all=g.hands.flat().concat(g.events.flatMap(e=>e.cards))
  assert.deepEqual(all.sort((a,b)=>a-b),G.deck(m))
 }
 console.log(m,'270 games passed')
}
