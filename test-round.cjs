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
 await click('start')
 const checkFit=async()=>{
  const fit=await page.evaluate(()=>{
    const board=document.querySelector('.roundScroll'),area=board.getBoundingClientRect()
    const boxes=[...board.querySelectorAll('.actionRow')].filter(x=>x.offsetHeight).map(x=>x.getBoundingClientRect())
    return {screen:[innerWidth,innerHeight],height:area.height,rows:boxes.length,overflow:document.documentElement.scrollHeight-innerHeight,board:board.scrollHeight-board.clientHeight,overlap:boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)),clipped:boxes.some(r=>r.top<area.top-1||r.bottom>area.bottom+1||r.left<area.left-1||r.right>area.right+1)}
  })
  console.log(JSON.stringify(fit))
  assert.ok(!fit.overlap&&!fit.clipped&&fit.overflow<=1&&fit.board<=1)
 }
 await page.evaluate(()=>{
  const pool=G.deck(),take=(r,s)=>{let i=pool.findIndex(c=>G.rank(c)===r&&(s===undefined||G.suit(c)===s));if(i<0)throw Error('cards '+r);return pool.splice(i,1)[0]}
  const hand=[[1,2],[6,3],[6,3],[7,0],[7,1],[7,2],[7,3],[7,3],[8,0],[8,1],[9,3],[10,2],[10,1],[10,3],[13]].map(a=>take(...a))
  const run=r=>[r,r,r+1,r+1,r+2,r+2].map(n=>take(n))
  const wild=[take(3,3),take(12,1),take(4,2),take(4,1),take(5,3),take(5,1)]
  const actions=[run(0),run(1),run(2),wild,run(4),run(8),run(9),[0,1,2,3].map(s=>take(11,s))]
  const g=G.deal('gd')
  g.hands=[hand,pool.splice(0,15),pool.splice(0,15),pool]
  actions.forEach((cs,i)=>g.hands[i%4].push(...cs))
  for(const cs of actions){const err=G.play(g,g.turn,cs);if(err)throw Error(err)}
  local=g;update()
 })
 for(const [width,height] of [[384,762],[360,720],[390,844],[320,568],[320,660],[375,667],[412,915],[576,1143],[853,384],[760,360],[568,320],[932,430]]){
   await page.setViewportSize({width,height})
   if(width===853)await shot('long-landscape')
   await checkFit()
   assert.equal(await page.locator('.playSet:visible').count(),8)
 }
 await page.setViewportSize({width:384,height:762})
 await shot('long-round')
 await click('roundlog-0')
 assert.equal(await page.locator('.chron').count(),8)
 assert.equal(await page.evaluate(()=>modal.scrollHeight-modal.clientHeight),0)
 await click('close')
 await click('why');await shot('save-bomb')
 assert.match(await page.locator('dialog').innerText(),/5 张 10 炸弹能压住/)
 await click('close')
 await page.evaluate(()=>{
  const g=G.deal('gd'),pool=G.deck().slice(12)
  g.hands=[0,1,2,3].map(i=>[i,i+4,i+8,...pool.splice(0,24)])
  for(let i=0;i<12;i++){const err=G.play(g,g.turn,[i]);if(err)throw Error(err)}
  local=g;update()
 })
 await checkFit()
 assert.equal(await page.locator('.playSet:visible').count(),8)
 await click('roundlog-0')
 await shot('round-page')
 assert.equal(await page.locator('.chron:last-child>span').innerText(),'12')
 await click('roundlog-1')
 assert.equal(await page.locator('.chron:first-child>span').innerText(),'1')
 await click('detail-0');await click('close')
 await page.evaluate(()=>{
   for(let i=0;i<3;i++)G.play(local,local.turn,[])
   v=G.view(local,0);render()
 })
 await checkFit()
 await click('roundlog-0')
 assert.equal(await page.locator('.chron .passed').count(),3)
 await click('close')
 await click('rules');await click('manual-1')
 assert.equal(await page.locator('.typeTile').count(),10)
 await shot('rule-types')
 assert.deepEqual(await page.evaluate(()=>types.map(([name,cs])=>G.verdict({win:null,hand:cs,turn:0,seat:0},cs).type)),['单张','对子','三张','三带二','顺子','连对','钢板','炸弹','同花顺','四王炸'])
 for(let i=0;i<10;i++){
   await click('type-'+i);await click('manual-1')
 }
 for(const i of [0,2,3,4]){
   await click('manual-'+i)
   if(i===2)await shot('rule-bombs')
 }
 await click('close');await click('back');await click('exit')
 await page.setViewportSize({width:800,height:360});await click('start');await shot('land-start')
 assert.equal(await page.locator('.pile .card').count(),27)
 await checkFit()
 await page.setViewportSize({width:360,height:800})
 await page.waitForSelector('.pile')
 await checkFit()
 console.log('Round tests passed')
 }catch(err){console.error(err);process.exitCode=1}
 finally{await browser?.close();server.close()}
})