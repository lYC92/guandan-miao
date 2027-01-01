const path=require('node:path')
let chromium
try{chromium=require('playwright').chromium}catch{chromium=require(path.join(path.dirname(process.execPath),'..','node_modules','playwright')).chromium}
const server=require('./server.cjs')
const assert=require('node:assert/strict')
server.listen(0,'127.0.0.1',async()=>{
 let browser
 try{
 const url='http://127.0.0.1:'+server.address().port
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 let page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(3500)
 page.on('pageerror',err=>console.error(err))
 await page.addInitScript(()=>localStorage.setItem('autoOpening','off'))
 await page.goto(url)
 const click=id=>page.locator('[data-go="'+id+'"]').last().click()
 const shot=name=>page.screenshot({path:name+'.png',animations:'disabled',fullPage:true})
 assert.equal(await page.locator('.tabs').count(),0)
 assert.equal(await page.locator('h1').innerText(),'掼蛋喵')
 await shot('mobile')
 await click('guide');await shot('guide');await click('close')
 await click('rules')
 assert.equal(await page.locator('.lesson').count(),9)
 await shot('learn');await click('lesson-2')
 await click('pick-1')
 await click('pick-0')
 await shot('lesson')
 await click('close')
 await page.setViewportSize({width:1350,height:820})
 await shot('desktop')
 const badge=await browser.newPage({viewport:{width:512,height:512}});await badge.goto(url+'/icon.svg');await badge.screenshot({path:'badge.png',omitBackground:true});await badge.setViewportSize({width:192,height:192});await badge.screenshot({path:'island.png',omitBackground:true});await badge.close()
 await page.setViewportSize({width:360,height:760})
 await click('start')
 assert.deepEqual(await page.locator('.seat .playerTag').allTextContents(),['三花','搭大橘','蓝猫'])
 await shot('start')
 await page.locator('.coachFace').click()
 assert.equal(await page.locator('dialog h2').textContent(),'喵教练提示')
 assert.match(await page.locator('.forecast').innerText(),/比较了/)
 await shot('coach-forecast')
 await page.locator('.teamNote summary').click()
 assert.equal(await page.locator('.teamNote tbody tr').count(),3)
 assert.match(await page.locator('.teamNote').innerText(),/头游/)
 assert(await page.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 await shot('coach-team')
 await click('close')
 await page.evaluate(()=>{
   let seed=74
   local=G.deal('gd',1,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
   while(local.win===null){
     const state=G.view(local,local.turn)
     const a=local.turn?G.suggest(state,1):G.coach(state)
     if(a.read?.clue&&a.followUp&&a.read.horizon)break
     if(G.play(local,local.turn,a.cards))throw Error('prediction game')
   }
   update()
 })
 await click('why')
 assert.equal(await page.locator('.forecast small').count(),1)
 assert.equal(await page.locator('.twoPlays .mini').count(),2)
 await shot('coach-evidence')
 await click('close')
 await page.evaluate(()=>{
   const required=[[5,52],[11],[12],[53]]
   const rest=G.deck().filter(c=>!required.flat().includes(c))
   const g=G.deal('gd')
   let seat=0
   for(const c of rest){
    while(required[seat].length>=27)seat=(seat+1)%4
    required[seat].push(c);seat=(seat+1)%4
   }
   g.hands=required.map(h=>h.sort((a,b)=>G.rank(a)-G.rank(b)))
   for(const cs of [[5],[11],[12],[53]])if(G.play(g,g.turn,cs))throw Error('demo')
   local=g;update()
 })
 assert.equal(await page.locator('.roundScroll .actionRow').count(),4)
 assert.equal(await page.locator('.tracking svg.jewel').count(),2)
 await click('why');await shot('coach');assert.match(await page.locator('dialog').innerText(),/大王是最大的单张/);await click('close')
 await shot('game')
 await click('detail-1');await click('close')
 await page.setViewportSize({width:390,height:844})
 await shot('game390')
 await page.evaluate(()=>{const example=structuredClone(local)
 example.events=[]; example.best=null; example.turn=0
 example.hands=[[0,13,1,14,10,23,53],[2,15,4],[9,22,7],[12,38,11]]
 for(const cs of [[0,13],[2,15],[9,22],[12,38]])if(G.play(example,example.turn,cs))throw Error('pair case')
 window.oldGame=local;local=example;update()})
 await shot('pairs')
 await page.evaluate(()=>{local=window.oldGame;update()})
 await click('ledger')
 await shot('ledger')
 assert.equal(await page.locator('.countRow').count(),8)
 await click('whoQuiz')
 await click('guess-3')
 assert.match(await page.locator('dialog').innerText(),/记对了/)
 await click('ledger')
 await page.locator('dialog [data-go=memory]').click()
 await click('answer-0');await click('close')
 await page.evaluate(()=>{
  for(let j=0;j<3;j++)G.play(local,local.turn,[])
  v=G.view(local,0);render()
 })
 assert.equal(await page.locator('.roundScroll .actionRow').count(),7);await shot('multi')
 await click('back');await click('exit')
 await click('start')
 await click('select');await click('play')
 await click('back');await click('exit')
 await click('level-1');await click('start');await click('hint')
 await click('memory');await click('answer-0');await click('close')
 await click('back');await click('exit')
 await click('level-2');await click('start')
 assert.equal(await page.locator('.coach,.seen,.tracking').count(),0)
 await click('back');await click('exit')
 assert.equal(await page.locator('[data-go=profile],[data-go=friend],input').count(),0)
 assert.deepEqual(await page.locator('.actions button').allTextContents(),['小课堂','记牌挑战'])
 const off=await browser.newPage({viewport:{width:320,height:660},isMobile:true,hasTouch:true})
 const errors=[]
 off.on('pageerror',err=>errors.push(err.message))
 await off.addInitScript(()=>{
  localStorage.setItem('autoOpening','off')
  const timer=window.setTimeout
  window.setTimeout=(fn,t,...args)=>timer(fn,[850,1010,180].includes(t)?1:t,...args)
 })
 // Some managed browsers cannot navigate to file URLs. Serve the same
 // bytes in memory and abort any requests the offline build tries to make.
 const offline=path.resolve('掼蛋喵-离线试玩.html')
 if(process.env.CHROME_PATH){
   await off.route('**/*',route=>route.request().isNavigationRequest()
     ?route.fulfill({path:offline,contentType:'text/html; charset=utf-8'}):route.abort())
   await off.goto('http://127.0.0.1/offline.html')
 }else await off.goto(require('url').pathToFileURL(offline).href)

 assert.equal(await off.locator('[data-go=profile],[data-go=friend],input').count(),0)
 await off.screenshot({path:'small.png',fullPage:true})

 await off.locator('[data-go="start"]').click()
 await off.evaluate(()=>{
  local=G.deal('gd',0)
  const missing=[52,53,106,107,25].filter(c=>!local.hands[0].includes(c))
  for(const c of missing){
   const src=local.hands.find(h=>h.includes(c)),idx=src.indexOf(c)
   src[idx]=local.hands[0].shift();local.hands[0].push(c)
  }
  update()
 })
 await off.screenshot({path:'smallgame.png',fullPage:true})
 await off.evaluate(()=>{
   const cards=[0,13,1,14,2,15];hint={cards,type:'连对'};render()
 })
 assert.equal(await off.locator('.hintBtn .mini b:visible').count(),6)
 await off.evaluate(()=>update())
 console.log('small table size',await off.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]))
 assert(await off.evaluate(()=>document.body.scrollWidth<=innerWidth))
 await off.evaluate(async()=>{
  for(let i=0;i<450&&v.win===null;i++){
   if(v.turn===0)submit(hint.cards)
   await new Promise(r=>setTimeout(r,5))
  }
 })
 await off.locator('[data-go="retry"]').click({timeout:3000})
 assert(await off.evaluate(()=>v.turn===0&&v.win===null))
 assert.deepEqual(errors,[])
 console.log('Standalone and retry passed')
 console.log('UI passed')
 }finally{await browser?.close();server.close()}
})
