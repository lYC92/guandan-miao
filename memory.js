// Each row is a record of cards seen over several plays, not one combination.
// Draw without replacement from both packs, including the player's own cards.
function memorySet(game,difficulty,random=Math.random){
 const pick=n=>Math.floor(random()*n)
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){
   const j=pick(i+1)
   ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
 }
 const kings=shuffle([14,13]),trump=difficulty?pick(12):12
 const grade=trump===11?12:trump
 // Mix the targets independently from where their cards will be shown.
 const counts=shuffle([grade,11,kings[0]]),owners=shuffle([grade,kings[1]])
 const targets=difficulty?[counts[0],owners[0],counts[1],owners[1],counts[2]]:[14,13,...kings,13+pick(2)]
 return targets.map((rank,i)=>{
  const who=i%2===1, size=[2,4,6][difficulty]
  const pool=shuffle(game.deck('gd'))
  const rows=[[],[],[]],own=[]
  const others=[14,13,grade,11].filter(r=>r!==rank)
  const watch=difficulty===2?shuffle([rank,others[pick(others.length)]]):[rank]
  // Place the owner question first so a second target can only fill free slots.
  for(const r of [rank,...watch.filter(r=>r!==rank)]){
   const cards=pool.filter(c=>game.rank(c)===r)
   const isWho=who&&r===rank
   const held=difficulty?pick(r>12?2:4):0
   own.push(...cards.splice(0,held))
   const max=Math.min(cards.length,isWho?size:3*size)
   const n=isWho?1+pick(max):!difficulty&&i===0?1+pick(2):pick(max+1)
   const slots=isWho?Array(n).fill(pick(3)):shuffle(rows.flatMap((row,i)=>Array(size-row.length).fill(i)))
   for(let j=0;j<n;j++)rows[slots[j]].push(cards.pop())
  }
  const filler=pool.filter(c=>!watch.includes(game.rank(c)))
  for(const row of rows){
   while(row.length<size)row.push(filler.pop())
   shuffle(row)
  }
  const hit=c=>game.rank(c)===rank
  const total=rank>12?2:8, held=own.filter(hit).length, played=rows.flat().filter(hit).length
  const answer=who?rows.findIndex(row=>row.some(hit))+1:total-held-played
  return {rows,watch,rank,grade,who,total,held,played,answer,own}
 })
}
if(typeof module!=='undefined')module.exports=memorySet

const Memory=(()=>{
 const record=d=>Number(get('memoryBest'+d,'0'))||0
 const action=(key,label,cls='primary',extra='')=>btn('recall-'+key,label,cls,extra)
 const stage=['认识大小王','盯住 A 和级牌','同时记两种牌']
 const timing=['慢慢看','慢慢看','8 秒盖牌']
 let run,frame
 const current=()=>run.questions[run.results.length]
 function panel(title,html){
  cancelAnimationFrame(frame)
  popup(title,html)
  modal.classList.add('memoryBox')
  modal.classList.toggle('animateCards',!!TableFX.settings.motion)
 }
 function menu(){
  run=null
  panel('记牌挑战','<div class="recMenu"><div class="recCoach">'+cat+
   '<strong>看三家出过的牌<br>盖起来，答 5 题！</strong></div><div class="recLevels">'+
   levels.map((label,i)=>action('start'+i,
    '<span class="recEmblem">'+pet(i+1)+'</span><span><b>'+label+'</b> '+stars(i+1)+
    '<small>'+stage[i]+'</small></span><span class="recBest">'+timing[i]+'<small>最佳 '+record(i)+'/5</small></span>'+icon('next'),'recLevel')).join('')+
   '</div></div>')
 }
 function start(d,missed){
  run={d,questions:missed||memorySet(G,d),results:[],practice:!!missed}
  show()
 }
 function progress(){
  const {results,questions}=run
  return '<div class="recProgress" aria-label="第 '+(results.length+1)+' 题，共 '+questions.length+' 题">'+
    questions.map((q,i)=>'<i class="'+(i<results.length?results[i].ok?'hit':'miss':i===results.length?'now':'')+'"></i>').join('')+'</div>'
 }
 const rankTag=q=>q.rank===q.grade?'级牌 '+G.ranks[q.rank]:G.ranks[q.rank]
 function field(q,phase){
  return '<div class="recField '+phase+'">'+q.rows.map((cards,i)=>{
   const has=cards.some(c=>G.rank(c)===q.rank)
   return '<div class="recRow'+(phase==='result'&&has?' found':'')+'"><div class="recPlayer">'+pet(i+1)+'<b>'+cats[i+1]+'</b></div>'+
   '<div class="recCards">'+cards.map(c=>{
    if(phase==='ask')return '<span class="recBack" aria-hidden="true">♠</span>'
    const match=phase==='result'&&G.rank(c)===q.rank
    return '<span class="recFace'+(match?' match':'')+'">'+smallFace(c,q.grade)+'</span>'
   }).join('')+'</div></div>'
  }).join('')+'</div>'
 }
 function show(){
  const q=current()
  run.phase='look'
  const timed=run.d===2&&!run.practice
  const target=q.watch.map(r=>mark(r)+(r===q.grade?'级牌':!run.d?G.ranks[r]:'')).join(' 和 ')
  const header='<h3>记住 '+target+'</h3><span>'+(q.watch.length>1?'待会儿随机考一种':q.who?'看谁出过这张牌':'数数三家一共出了几张')+'</span>'
  const timer=timed?'<div class="recTimer"><i></i></div>':''
  draw(q,'look',header,action('hide','记好了，盖牌'+(timed?' <b>8s</b>':''))+timer)
  if(timed){
   let last=performance.now(),left=8000
   const clock=modal.querySelector('.recTimer i'),count=modal.querySelector('[data-go=recall-hide] b')
   function tick(now){
    if(!modal.open||!clock.isConnected||run.phase!=='look')return
    if(!document.hidden)left-=Math.max(0,Math.min(250,now-last))
    last=now
    if(left<=0)return hide()
    count.textContent=Math.ceil(left/1000)+'s'
    clock.style.transform='scaleX('+left/8000+')'
    frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
  }
 }
 function draw(q,phase,head,foot){
  const {d,practice,results,questions}=run
  panel((practice?'错题重练':levels[d]+' · 记牌挑战')+'　'+(results.length+1)+'/'+questions.length,
   progress()+'<div class="recPlay"><div class="recPrompt" aria-live="polite">'+head+'</div>'+
   field(q,phase)+'<div class="recFoot">'+foot+'</div></div>')
 }
 function hide(){
  if(run.phase!=='look')return
  run.phase='ask'
  const q=current()
  const prompt=q.who?'谁出过 '+mark(q.rank)+' ？':mark(q.rank)+' 还有几张没见过？'
  const tip=q.who?'选一只猫咪':rankTag(q)+' 共 '+q.total+' 张，你手里有 '+q.held+' 张'
  const choices=q.who?[1,2,3].map(i=>action(i,pet(i)+cats[i],'soft')).join(''):
   Array.from({length:q.total+1},(_,i)=>action(i,i+' 张','soft')).join('')
  draw(q,'ask','<h3>'+prompt+'</h3><span>'+tip+'</span>','<div class="recChoices'+(q.who?' recWho':'')+'">'+choices+'</div>')
 }
 function check(n){
  if(run.phase!=='ask')return
  const q=current(),ok=n===q.answer
  run.phase='result'
  const wording=q.who?cats[n]:n+' 张'
  const detail=q.who?cats[q.answer]+' 出过 '+rankTag(q):
   rankTag(q)+'　'+q.total+' − '+q.held+' − '+q.played+' = '+q.answer+' 张'
  const tip=q.who?'把猫咪和牌面一起记住':
   !q.played?'三家都没出过，只减手里的牌':
   q.rank===14&&!q.answer?'外面没大王了，小王不怕单张':
   q.rank===q.grade?'红桃级牌当百搭，也要记作级牌':
   '总数减掉手里和已出的牌'
  const last=run.results.length+1===run.questions.length
  draw(q,'result','<h3 class="'+(ok?'gold':'recMiss')+'">'+(ok?'记对啦！':('你选了'+wording+'，再看看'))+'</h3><strong>'+mark(q.rank)+' '+detail+'</strong>',
   '<div class="recTip">'+cat+tip+'</div>'+action('next',last?'看成绩':'下一题'))
  run.results.push({q,ok})
  if(last&&!run.practice){
   const score=run.results.filter(r=>r.ok).length
   if(score>record(run.d))save('memoryBest'+run.d,score)
  }
  if(ok)TableFX.test('effect')
 }
 function finish(){
  const {results,d,practice}=run
  run.phase='finish'
  const score=results.filter(r=>r.ok).length,missed=results.length-score
  const phrase=!missed?'全对！记牌高手':score?'记得不错，继续加油':'再试试，先盯一种牌'
  panel(practice?'重练完成':levels[d]+' · 挑战完成',
   '<div class="recDone"><div class="recScore">'+cat+'<div><b>'+score+' / '+results.length+'</b><strong>'+phrase+'</strong></div></div>'+
   '<div class="recStamps">'+results.map(({q,ok})=>'<span class="'+(ok?'right':'miss')+'">'+mark(q.rank)+icon(ok?'tick':'close')+'</span>').join('')+'</div>'+
   '<div class="recReplay"><span>本机最佳　'+record(d)+' / 5</span>'+
   (missed?action('redo','重练错题 · '+missed+' 题'):'')+
   action('start'+d,'再来一组',missed?'soft':'primary')+action('menu','换个难度','flat')+'</div></div>')
 }
 function go(key){
  if(key==='menu')return menu()
  if(/^start[012]$/.test(key))return start(+key.slice(-1))
  if(!run)return
  if(key==='hide')return hide()
  if(/^\d$/.test(key))return check(+key)
  if(key==='next'&&run.phase==='result')return current()?show():finish()
  if(key==='redo'&&run.phase==='finish')return start(run.d,run.results.filter(r=>!r.ok).map(r=>r.q))
 }
 return {menu,go}
})()
