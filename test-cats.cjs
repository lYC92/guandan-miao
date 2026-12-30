const path=require('node:path')
let chromium
try{chromium=require('playwright').chromium}catch{chromium=require(path.join(path.dirname(process.execPath),'..','node_modules','playwright')).chromium}
const server=require('./server.cjs')
const assert=require('node:assert/strict')
server.listen(0,'127.0.0.1',async()=>{
 let browser
 try{
 const url='http://127.0.0.1:'+server.address().port
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 let page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(3500)
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(()=>{
   const start=AudioBufferSourceNode.prototype.start
   window.spoken=[]
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer.duration>.22&&!this.loop){
      const b=this.buffer.getChannelData(0)
      spoken.push([b.length,b[Math.floor(b.length*.4)],this.playbackRate.value])
     }
     return start.apply(this,args)
   }
 })
 await page.goto(url)
 const click=id=>page.locator('[data-go="'+id+'"]:visible').last().click()
 const shot=name=>page.screenshot({path:name+'.png'})
 await click('sound')
 for(const [width,height] of [[320,568],[568,320],[853,384],[384,762]]){
   await page.setViewportSize({width,height})
   await shot('cats-'+width)
   assert.ok(await page.evaluate(()=>modal.scrollWidth<=modal.clientWidth+1))
 }
 await page.evaluate(()=>{spoken=[]})
 for(let i=1;i<=3;i++){
   await click('sample-'+i)
   await page.waitForTimeout(230)
   assert.equal(await page.locator('.catTile .pet[data-mood]').getAttribute('data-kitty'),String(i))
   assert.equal(await page.locator('.catTile .pet[data-mood] .catMouth:visible').count(),1)
   await shot('cast-'+i)
 }
 assert.equal(new Set(await page.evaluate(()=>spoken.map(v=>JSON.stringify(v)))).size,3)
 await click('close')
 await click('train')
 await click('select');await click('play')
 for(const [i,mood] of [[1,'play'],[2,'play'],[3,'pass']]){
   const k='.seat.pos'+i+' .pet'
   await page.waitForSelector(k+'[data-mood="'+mood+'"]')
   assert.equal(await page.locator('.seat .pet[data-mood]').count(),1)
   await page.waitForTimeout(210);await shot('acting-'+i)
 }
 await page.waitForFunction(()=>lessonStep===1&&hint!==null)
 await click('pass')
 await page.waitForSelector('.seat.pos2 .pet[data-mood=win]')
 await page.waitForTimeout(180);await shot('cat-win')
 await page.waitForFunction(()=>lessonStep===2&&hint!==null)
 await click('select');await click('play')
 await page.waitForSelector('.seat.pos1 .pet[data-mood=power]')
 await page.waitForTimeout(230);await shot('cat-power')
 await click('sound')
 await page.locator('[data-mix=motion]').click();await click('sample-2')
 assert.equal(await page.locator('.pet[data-mood]').count(),0)
 await page.locator('[data-mix=motion]').click()
 await page.emulateMedia({reducedMotion:'reduce'})
 await click('sample-2')
 assert.equal(await page.locator('.pet[data-mood]').count(),0)
 await click('close')
 await page.evaluate(()=>{
   home();local=G.deal('gd')
   local.hands[0]=[3,16,29,42,0,13,26,5,18]
   local.best={seat:3,cards:[53],as:[14],value:14,bomb:0,type:'单张',round:1}
   local.events=[local.best]
   update()
 })
 await click('why')
 assert.equal(await page.locator('.twoPlays .mini').count(),2)
 assert.equal(await page.evaluate(()=>hint.followUp.type),'三带二')
 await shot('coach-plan')
 assert.deepEqual(errors,[])
 console.log('Three different calls, previews, table, pass, finish, bomb and reduced motion OK')
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})