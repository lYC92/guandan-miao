const path=require('node:path')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.join(path.dirname(process.execPath),'..')]}))
const assert=require('node:assert/strict')
const server=require('./server.cjs')
const fs=require('node:fs')
server.listen(0,'127.0.0.1',async()=>{
 let browser
 try{
   browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
   const page=await browser.newPage({viewport:{width:360,height:760},isMobile:true,hasTouch:true})
   page.setDefaultTimeout(10000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.addInitScript(()=>{
     localStorage.setItem('autoOpening','off')
     let s=419
     Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
     const wait=window.setTimeout
     window.setTimeout=(fn,t,...args)=>wait(fn,[850,1010,180].includes(t)?10:t,...args)
   })
   await page.goto('http://127.0.0.1:'+server.address().port)
   const click=id=>page.locator('[data-go="'+id+'"]:visible').last().click()
   const shot=async id=>{
     fs.mkdirSync('outputs/notes',{recursive:true})
     await page.screenshot({path:'outputs/notes/'+id+'.png',animations:'disabled'})
   }
   const modal=page.locator('dialog')
   const fit=async()=>{
     assert(await modal.evaluate(d=>d.open&&d.scrollWidth<=d.clientWidth+1))
     assert.doesNotMatch(await modal.innerText(),/undefined|NaN|null|Infinity/)
   }
   await click('train');await click('why')
   assert.match(await modal.innerText(),/只出一张 3/)
   await click('close');await click('back');await click('exit')
   await click('series');await click('why')
   await fit()
   assert.equal(await modal.locator('.coachSteps .coachPoint').count(),3)
   await shot('first')
   await modal.locator('#autoExplain').check()
   await click('close')
   const id=await page.evaluate(()=>v.hand.find(c=>!hint.cards.includes(c)))
   await click('card-'+id);await click('why')
   assert.match(await modal.innerText(),/你的选择/)
   assert.equal(await modal.locator('.teamNote tbody tr').count(),3)
   await shot('custom')
   await click('close')
   assert.deepEqual(await page.evaluate(()=>sel),[id])
   await click('play')
   await page.waitForFunction(()=>v.turn===0&&v.events.length>=4&&modal.open)
   await fit()
   await click('close')
   await click('history')
   await click('reviewstep-0')
   assert.match(await modal.innerText(),/实际后续/)
   const original=await modal.locator('.coachSteps').innerText()
   await shot('history')
   await page.reload();await click('series')
   await fit()
   assert.equal(await modal.locator('#autoExplain').isChecked(),true)
   await modal.locator('#autoExplain').uncheck()
   await click('close');await click('history');await click('reviewstep-0')
   assert.equal(await modal.locator('.coachSteps').innerText(),original)
   await click('close')
   await page.evaluate(()=>{
     const cs=hint.cards
     submit(cs)
   })
   await page.waitForFunction(()=>v.turn===0&&v.events.length>=8&&!modal.open)
   await click('history');await click('reviewstep-0');await click('reviewstep-4')
   assert.match(await modal.innerText(),/我的第 2 手/)
   await click('reviewstep-0')
   assert.match(await modal.innerText(),/我的第 1 手/)
   await click('close')
   // Use a fixed public single with several possible replies.
   await page.evaluate(()=>{
     home();local=G.deal('gd',0)
     local.turn=3
     G.play(local,3,[local.hands[3][0]])
     update()
   })
   await click('why');await fit()
   if(await modal.locator('[data-go="ifpass"]').count()){
     await click('ifpass')
     assert.match(await modal.innerText(),/如果过牌/)
     await click('why')
   }
   for(const [width,height] of [[320,568],[568,320],[390,844]]){
     await page.setViewportSize({width,height})
     await fit()
   }
   await click('close');await click('back');await click('exit')
   await click('level-1');await click('start');await click('hint');await click('why')
   await modal.locator('#autoExplain').check()
   await click('close');await click('back');await click('exit')
   await click('level-2');await click('start')
   assert.equal(await page.locator('dialog[open],.coach').count(),0)
   assert.deepEqual(errors,[])
   console.log('Turn coaching, chosen cards, auto prompts, saved history, navigation and independent mode passed')
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})
