const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.join(path.dirname(process.execPath),'..')]}))
const server=require('./server.cjs')
server.listen(0,'127.0.0.1',async()=>{
 let browser
 try{
 const url='http://127.0.0.1:'+server.address().port
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(4000)
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)})
 const click=id=>page.locator('[data-go="'+id+'"]:visible').last().click()

 await page.addInitScript(()=>{
  let seed=830
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 })
 await page.addInitScript(()=>localStorage.setItem('autoOpening','off'))
 await page.goto(url)
 const fit=async()=>{
  const overflow=await page.evaluate(()=>{
   const box=document.querySelector('dialog')
   return [...box.querySelectorAll('.recRow,.recPlayer,.recCards,.recLevel,.recPlay'),box].filter(el=>
    el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>[el.className,el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
  })
  assert.deepEqual(overflow,[])
 }
 const resize=async(width,height)=>{await page.setViewportSize({width,height});await fit()}
 const read=()=>page.locator('.recRow').evaluateAll(rows=>rows.map(row=>
  [...row.querySelectorAll('.pip')].map(c=>c.getAttribute('aria-label').replace(/^[♠♥♣♦]/,''))))
 await click('series')
 await click('back');await click('exit')
 const saved=await page.evaluate(()=>localStorage.series1)
 assert.ok(saved)
 await click('drill')
 await resize(320,568)
 await resize(568,320)
 for(let d=0;d<3;d++){
  await click('recall-start'+d)
  let missed
  for(let i=0;i<5;i++){
   await resize(320,568)
   const shown=await read()
   if(i===2)missed=shown
   assert.ok(shown.every(row=>row.length===2+d*2))
   if(d===2&&i===0){
    await page.locator('.recField.ask').waitFor({timeout:12000})
   }else await click('recall-hide')
   assert.equal(await page.locator('.recField .pip').count(),0)
   assert.equal(await page.locator('.recBack').count(),6*(d+1))
   await fit()
   await resize(568,320)
   const rank=await page.locator('.recPrompt .mark').getAttribute('title')
   const who=await page.locator('.recWho').count()
   let answer
   if(who)answer=shown.findIndex(row=>row.includes(rank))+1
   else{
    const tip=await page.locator('.recPrompt > span').innerText()
    const [,total,held]=tip.match(/共 (\d+) 张，你手里有 (\d+)/)
    answer=+total-held-shown.flat().filter(r=>r===rank).length
   }
   const choice=i===2?(answer===0?1:0):answer
   await click('recall-'+choice)
   await fit()
   assert.equal(await page.locator('.recMiss').count(),Number(i===2))
   assert.deepEqual(await read(),shown)
   assert.equal(await page.locator('.recFace.match').count(),shown.flat().filter(r=>r===rank).length)
   await click('recall-next')
  }
  await fit()
  assert.equal(await page.locator('.recScore b').innerText(),'4 / 5')
  await click('recall-redo')
  assert.deepEqual(await read(),missed)
  assert.equal(await page.locator('.recTimer').count(),0)
  await click('recall-hide');await click('recall-0');await click('recall-next')
  await click('recall-menu')
  assert.match(await page.locator('.recBest').nth(d).innerText(),/4\/5/)
 }
 await click('recall-start2');await click('close')
 await click('drill');await click('recall-start0')
 await page.waitForTimeout(8300)
 assert.equal(await page.locator('.recField.look').count(),1)
 await page.reload();await click('drill')
 assert.deepEqual(await page.locator('.recBest small').allTextContents(),Array(3).fill('最佳 4/5'))
 assert.equal(await page.evaluate(()=>localStorage.series1),saved)
 await click('close');await click('series');await click('memory')
 await click('answer-0');await click('close')
 assert.deepEqual(errors,[])
 console.log('All memory levels, timer, reveal, score, mistakes, record, exit, series save and table quiz passed')
 }catch(err){console.error(err);process.exitCode=1}finally{await browser?.close();server.close()}
})
