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
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start
  window.heard=[]
  AudioBufferSourceNode.prototype.start=function(...args){
    heard.push({n:this.buffer.length,loop:this.loop,rate:this.playbackRate.value})
    window.context=this.context
    return start.apply(this,args)
  }
 })
 await page.addInitScript(()=>localStorage.setItem('autoOpening','off'))
 await page.goto(url)
 const click=id=>page.locator('[data-go="'+id+'"]:visible').last().click()
 const snapshot=name=>page.screenshot({path:name+'.png'})
 assert.deepEqual(await page.evaluate(()=>heard.map(a=>a.loop)),[true])
 await page.locator('h1').tap()
 await page.waitForFunction(()=>window.context?.state==='running')
 await click('sound');await snapshot('audio-options')
 await click('listen')
 await page.waitForFunction(()=>window.context?.state==='running')
 assert.equal(await page.evaluate(()=>heard.filter(x=>x.loop).length),1)
 assert.equal(await page.evaluate(()=>Object.keys(TABLE_AUDIO).length),213)
 await click('close');await click('start')
 await page.waitForSelector('.tableFlight .cardback')
 await page.waitForTimeout(140);await snapshot('deal-preview')
 await page.waitForTimeout(720)
 await page.evaluate(()=>{
   clearTimeout(timer)
   const g=G.deal('gd')
   g.hands=[[12,1,14,4,17,30,43,9],[11,3],[8,7],[5,32]]
   local=g;update()
   window.track=()=>{
    const lengths=Object.fromEntries(Object.entries(TABLE_AUDIO).map(([k,s])=>[k,(atob(s).length-44)/2]))
    return heard.map(a=>Object.keys(lengths).filter(k=>lengths[k]===a.n))
   }
 })
 const run=async(cs,key)=>{
   await page.evaluate(cs=>{
    clearTimeout(timer);local.turn=0;local.best=null;local.round++
    update();heard.length=0;submit(cs);clearTimeout(timer)
   },cs)
   assert(await page.evaluate(key=>track().some(k=>k.includes(key)),key),'missing '+key)
 }
 await run([12],'one12')
 await run([1,14],'pair1')
 await run([4,17,30,43],'炸弹')
 assert(await page.evaluate(()=>track().some(k=>k.includes('boom'))))
 await page.waitForSelector('.powStar')
 await page.waitForTimeout(170)
 await snapshot('bomb-preview')
 await page.evaluate(()=>{heard.length=0;render();render()})
 assert.equal(await page.evaluate(()=>heard.length),0)
 await click('sound');await click('quiet')
 await page.evaluate(()=>{heard.length=0;TableFX.action({type:'炸弹',cards:[1,2,3,4],seat:0})})
 assert.equal(await page.evaluate(()=>heard.length),0)
 await page.locator('[data-mix=motion]').click()
 await page.reload()
 assert.deepEqual(await page.evaluate(()=>TableFX.settings),{music:0,effect:0,voice:0,motion:0})
 await click('start')
 assert.equal(await page.locator('.tableFlight').count(),0)
 assert.equal(await page.evaluate(()=>heard.length),0)
 assert.deepEqual(errors,[])
 console.log('Audio, dealing, real card calls, boom, no replay, mute and persistence passed')
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})
