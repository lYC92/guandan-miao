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
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setViewportSize({width:384,height:762})
 await click('train')
 await shot('coach-first')
 await click('card-5');await click('play');await click('fixdrill')
 for(let i=0;i<4;i++){
   await page.waitForFunction(i=>lessonStep===i&&v.turn===0&&!!hint,i)
   if(i===2)await shot('coach-live')
   if(i===3){await page.setViewportSize({width:853,height:384});await shot('coach-last')}
   const ids=await page.evaluate(()=>hint.cards)
   if(ids.length){
     for(const id of ids){
       const b=await page.locator('[data-go="card-'+id+'"]').boundingBox()
       await page.mouse.click(b.x+b.width/2,b.y+5)
     }
     assert.equal(await page.locator('.pile .selected').count(),ids.length)
     await click('play')
   }else await click('pass')
 }
 assert.match(await page.locator('dialog').innerText(),/双上/)
 await click('series')
 await page.setViewportSize({width:390,height:844})
 await shot('match-start')
 const first=await page.evaluate(()=>v.hand)
 await page.reload();await click('series')
 assert.deepEqual(await page.evaluate(()=>v.hand),first)
 const auto=async()=>page.evaluate(()=>{
   clearTimeout(timer)
   while(local.win===null){
     const a=G.suggest(G.view(local,local.turn))
     const error=G.play(local,local.turn,a.cards)
     if(error)throw Error(error)
   }
   update()
 })
 await auto();await shot('match-score')
 for(let i=0;i<60;i++){
   if(await page.evaluate(()=>local.series.champion!==null))break
   await click('nextdeal')
   if(!i){await shot('match-trade');await page.locator('.matchBadge').click();await shot('match-chart');await click('close')}
   if(await page.evaluate(()=>G.pending(v)&&v.turn===0)){
     await click('select')
     await click('play')
   }
   await auto()
 }
 assert.match(await page.locator('dialog h2').innerText(),/过 A/)
 assert.equal(await page.evaluate(()=>savedGame()),null)
 await shot('match-finish')
 await click('exit')
 await page.evaluate(()=>{
   home()
   local=G.series()
   local.trump=1
   local.series.scores[0]=1
   for(const c of [14,25]){
     if(local.hands[0].includes(c))continue
     const src=local.hands.find(a=>a.includes(c))
     const j=local.hands[0].findIndex(x=>x!==14&&x!==25)
     src[src.indexOf(c)]=local.hands[0][j];local.hands[0][j]=c
   }
   update()
 })
 assert.equal(await page.locator('[data-go="card-14"].wild').count(),1)
 assert.equal(await page.locator('[data-go="card-25"].wild').count(),0)
 await click('guide')
 assert.match(await page.locator('.guideGrid .wild').innerText(),/4/)
 await click('close')
 await click('ledger');assert.match(await page.locator('dialog').innerText(),/♥4/);await click('close')
 await page.evaluate(()=>{
   local=G.series()
   const req=[[107,0],[53],[],[52]],pool=G.deck().filter(c=>!req.flat().includes(c))
   local.hands=req.map(h=>[...h,...pool.splice(0,27-h.length)])
   G.prepareExchange(local,[0,2])
   update()
 })
 assert.equal(await page.locator('[data-go="card-53"]:disabled').count(),1)
 await shot('match-return')
 await click('card-0');await click('play')
 assert.equal(await page.evaluate(()=>local.exchange.pairs[0].back),0)
 await click('back');await click('exit')
 await click('series')
 assert.equal(await page.evaluate(()=>local.exchange.kind),'双贡')
 assert.deepEqual(errors,[])
 console.log('Live tutorial, restore, solo series through A and return restore passed')
 }catch(err){console.error(err);process.exitCode=1}
 finally{await browser?.close();server.close()}
})