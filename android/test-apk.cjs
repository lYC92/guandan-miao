const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.join(path.dirname(process.execPath),'..')]}))
const windows=process.platform==='win32'
const apk=process.argv[2]||(windows?'GuandanMiao-v1.1.apk':'GuandanMiao-Coach-v1.2.apk')
const body=execFileSync(windows?'tar.exe':'unzip',[windows?'-xOf':'-p',apk,'assets/game.html'],{maxBuffer:32*1024*1024})
const bytes=fs.readFileSync(apk)
const arsc=bytes.indexOf('resources.arsc')-30
assert.equal(bytes.readUInt32LE(arsc),0x04034b50)
assert.equal(bytes.readUInt16LE(arsc+8),0,'resources.arsc must be uncompressed')
assert.equal((arsc+30+bytes.readUInt16LE(arsc+26)+bytes.readUInt16LE(arsc+28))%4,0)
async function main(){
 // Mirror the offline WebView's media policy in the desktop test engine.
 const executablePath=process.env.CHROME_PATH||(windows?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/chromium')
 const browser=await chromium.launch({executablePath,headless:true,args:['--autoplay-policy=no-user-gesture-required']})
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
  const page=await ctx.newPage()
  page.setDefaultTimeout(5000)
  const origin='https://appassets.androidplatform.net/'
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.route('**/*',route=>{
   if(route.request().url()===origin)return route.fulfill({contentType:'text/html;charset=utf-8',body})
   errors.push(route.request().url());return route.abort()
  })
  await page.addInitScript(()=>{
   window.loops=0
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop)window.loops++
    return start.apply(this,args)
   }
   const connect=GainNode.prototype.connect
   GainNode.prototype.connect=function(dest,...args){
    if(dest===this.context.destination){
     if(!window.meter)window.meter=this.context.createAnalyser()
     connect.call(this,meter)
    }
    return connect.call(this,dest,...args)
   }
   window.audible=()=>{
    if(!window.meter||meter.context.state!=='running')return false
    const pcm=new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(pcm)
    return pcm.some(x=>Math.abs(x)>.0005)
   }
   // Observe launch inside the page, before Playwright evaluates any code
   // (an evaluation can itself activate the document).
   window.addEventListener('load',()=>{
    const timer=setInterval(()=>{
     if(!audible())return
     clearInterval(timer)
     console.log('cold-start-audio '+navigator.userActivation.hasBeenActive)
    },30)
   })
  })
  const startup=page.waitForEvent('console',msg=>msg.text().startsWith('cold-start-audio '))
  await page.goto(origin)
  assert.equal((await startup).text(),'cold-start-audio false')
  await page.evaluate(()=>tablePause(true))
  await page.waitForFunction(()=>meter.context.state==='suspended')
  await page.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));tablePause(false);tablePause(false)})
  await page.waitForFunction(()=>audible())
  assert.equal(await page.evaluate(()=>loops),1)
  await page.evaluate(()=>TableFX.set('music',0))
  await page.reload()
  await page.waitForTimeout(250)
  assert.deepEqual(await page.evaluate(()=>[loops,audible()]),[0,false])
  await page.evaluate(()=>TableFX.set('music',32))
  await page.reload()
  await page.waitForFunction(()=>audible())
  console.log('Menu audio before input, suspend/resume, single loop and saved volume passed')
  const click=id=>page.locator('[data-go="'+id+'"]:visible').last().click()
  const back=()=>page.evaluate(()=>window.gameBack())
  assert.equal(await page.locator('h1').innerText(),'掼蛋喵')
  assert.equal(await back(),false)
  assert.ok(await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth)))
  await click('rules');assert.equal(await back(),true)
  await click('drill');await click('recall-start0')
  for(let i=0;i<5;i++){
   assert.equal(await page.locator('.recFace').count(),6)
   await click('recall-hide')
   assert.equal(await page.locator('.recBack').count(),6)
   await click('recall-1');await click('recall-next')
  }
  assert.match(await page.locator('.recScore b').innerText(),/\d \/ 5/)
  assert.equal(await back(),true)
  await click('drill');await click('recall-start2')
  assert.equal(await page.locator('.recTimer').count(),1)
  assert.equal(await back(),true)
  console.log('APK memory challenge, hidden cards, scoring and back passed')
  await click('sound')
  for(const i of [1,2,3]){
   await click('sample-'+i)
   assert.equal(await page.locator('.catTile .pet[data-mood]').getAttribute('data-kitty'),String(i))
  }
  await click('close')
  await click('train')
  for(let i=0;i<4;i++){
   await page.waitForFunction(i=>lessonStep===i&&v.turn===0&&!!hint,i)
   if(i===3)await page.setViewportSize({width:844,height:390})
   if(await page.evaluate(()=>hint.cards.length)){await click('select');await click('play')}
   else await click('pass')
  }
  assert.match(await page.locator('dialog').innerText(),/双上/)
  await click('series')
  await page.setViewportSize({width:390,height:844})
  assert.equal(await page.locator('dialog[open] .openPlan').count(),2)
  assert.equal(await page.locator('.openGroups .pip').count(),54)
  assert.equal(await page.locator('.openPick').count(),2)
  await click('pickopening-1')
  assert.equal(await page.evaluate(()=>sel.join()===openingReport.plans[1].first.cards.join()&&!v.events.length),true)
  await click('clear')
  console.log('APK opening plans and preview without submission passed')
  await click('why')
  assert.match(await page.locator('.forecast').innerText(),/比较了/)
  assert.match(await page.locator('.coachSteps').innerText(),/为什么这样打[\s\S]+如果[\s\S]+接下来/)
  assert.ok((await page.locator('.coachSteps .risk div').innerText()).trim())
  await page.locator('.teamNote summary').click()
  assert.match(await page.locator('.teamNote').innerText(),/我方拿头游/)
  assert.equal(await page.locator('.teamNote tbody tr').count(),3)
  console.log('APK coach reasoning, alternative risk and three opponent styles passed')
  await click('close')
  await click('select');await click('play')
  await page.waitForFunction(()=>v.turn===0&&v.events.length>=4)
  const hand=await page.evaluate(()=>v.hand)
  assert.equal(await back(),true)
  await click('exit');await page.reload()
  await click('series')
  assert.deepEqual(await page.evaluate(()=>v.hand),hand)
  assert.deepEqual(errors,[])
  console.log('APK resources, offline play, tutorial, rotation, back, first round and save restore passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
