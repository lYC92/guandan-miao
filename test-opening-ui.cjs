const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.join(path.dirname(process.execPath),'..')]}))
const server=require('./server.cjs')
server.listen(0,'127.0.0.1',async()=>{
 let browser
 try{
   browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true})
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(8000)
   await page.addInitScript(()=>{
     let s=691
     Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
   })
   await page.goto('http://127.0.0.1:'+server.address().port)
   const click=id=>page.locator('[data-go="'+id+'"]:visible').last().click()
   const box=page.locator('dialog[open]')
   const fit=async()=>{
     assert.equal(await box.locator('.openPlan').count(),2)
     assert.equal(await box.locator('.openGroups .pip').count(),54)
     assert.doesNotMatch(await box.innerText(),/undefined|NaN|null/)
     assert(await box.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   }
   fs.mkdirSync('outputs/opening',{recursive:true})
   const shot=name=>page.screenshot({path:'outputs/opening/'+name+'.png',animations:'disabled'})
   await click('series')
   const first=(await box.locator('.openPlans').innerText()).replaceAll('选这手\n','')
   assert.equal(await box.locator('.openPick').count(),2)
   await fit()
   await shot('mobile')
   for(const [width,height] of [[320,568],[568,320],[844,390],[1100,800]]){
     await page.setViewportSize({width,height})
     await fit()
     await shot('width-'+width)
     await box.locator('.openPlan summary').first().click()
     await fit()
     await box.locator('.openPlan summary').first().click()
   }
   await page.setViewportSize({width:390,height:844})
   await click('pickopening-1')
   assert(await page.evaluate(()=>!modal.open&&!v.events.length&&sel.join()===openingReport.plans[1].first.cards.join()))
   await click('opening')
   await click('close')
   await click('play')
   await click('history');await click('opening')
   assert.equal(await box.locator('.openPick').count(),0)
   assert.equal(await box.locator('.openPlans').innerText(),first)
   await page.reload();await click('series')
   assert.equal(await box.count(),0)
   await click('history');await click('opening')
   assert.equal(await box.locator('.openPlans').innerText(),first)
   await click('close')
   // Complete this deal, then let the game handle the real tribute sequence.
   await page.evaluate(()=>{
     clearTimeout(timer)
     while(local.win===null){
       const a=G.suggest(G.view(local,local.turn))
       const error=G.play(local,local.turn,a.cards)
       if(error)throw Error(error)
     }
     update()
   })
   await click('nextdeal')
   await page.waitForFunction(()=>modal.open||!!G.pending(v)&&v.turn===0)
   if(await page.evaluate(()=>!!G.pending(v))){
     assert.equal(await box.count(),0)
     await click('select');await click('play')
   }
   await page.waitForSelector('dialog[open] .openingNotes')
   await fit()
   assert(await page.evaluate(()=>!G.pending(v)&&!v.events.length&&openingReport.hand.length===27))
   await shot('tribute')
   if(await page.evaluate(()=>v.turn!==0)){
     assert.equal(await box.locator('.openPick').count(),0)
     await page.waitForTimeout(1100)
     assert.equal(await page.evaluate(()=>v.events.length),0)
   }
   await box.locator('#autoOpening').uncheck()
   await click('close');await click('back');await click('exit')
   await page.reload()
   await click('level-1');await click('start')
   assert.equal(await box.count(),0)
   await click('opening')
   await box.locator('#autoOpening').check()
   await click('close');await click('back');await click('exit')
   await click('level-1');await click('start')
   assert.equal(await box.locator('.openPlan').count(),2)
   await page.evaluate(()=>{
     modal.close()
     home()
     local=G.deal('gd',level)
     local.turn=3
     pendingOpening=true
     update()
   })
   await fit()
   await shot('follow')
   assert.match(await box.innerText(),/等你能领出时/)
   assert.equal(await box.locator('.openPick,.openSim').count(),0)
   await page.waitForTimeout(1200)
   assert.equal(await page.evaluate(()=>v.events.length),0)
   await click('close')
   await page.waitForFunction(()=>v.events.length===1&&v.turn===0)
   await click('back');await click('exit')
   await click('level-2');await click('start')
   assert.equal(await box.count(),0)
   await click('history');await click('opening')
   await fit()
   assert.deepEqual(errors,[])
   console.log('Opening analysis, portrait/landscape, selection, resume, tribute, pause, settings and independent play passed')
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser?.close();server.close()}
})
