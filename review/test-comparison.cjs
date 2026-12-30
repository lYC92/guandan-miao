const path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.dirname(process.execPath)+'/..']}))
const server=require('../server.cjs')
server.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(5000)
  const url='http://127.0.0.1:'+server.address().port
  await page.goto(url+'/compare.html')
  assert.equal(await page.locator('#pick option').count(),107)
  assert.equal(await page.locator('#pick').inputValue(),'0-514')
  await page.screenshot({path:'comparison.png'})
  for(const key of ['loss','win','example','live'])await page.locator('[data-key='+key+']').click()
  assert.match(await page.locator('#timeline b').first().innerText(),/我头游/)
  await page.locator('#expand').click()
  for(const [i,n] of [[1,94],[2,5],[3,8]]){
    await page.selectOption('#count',String(i))
    assert.equal(await page.locator('#pick option').count(),n)
  }
  assert.equal(await page.locator('[data-key=example]').count(),0)
  await page.locator('#prev').click()
  await page.setViewportSize({width:320,height:610})
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.goto(url)
  await page.locator('[data-go=start]').click()
  const d=require('./diagnosis.json').find(r=>r.id==='0-514')
  await page.evaluate(d=>{
    home()
    let seed=891721
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<514;i++){
      local=G.deal('gd',0,random)
      local.turn=i%4;local.trump=Math.floor(random()*13)
    }
    for(const [p,h] of d.loss.slice(0,d.changes[0].i))if(G.play(local,p,h))throw Error('invalid history')
    update()
  },d)
  await page.locator('.coachFace').click()
  await page.screenshot({path:'coach-recheck.png'})
  assert.equal(await page.locator('.recheck').count(),1)
  assert(await page.evaluate(()=>hint.cards[0]===98&&modal.scrollWidth<=modal.clientWidth+1))
  assert.deepEqual(errors,[])
  console.log('107 cases, swap filters, timelines and live re-evaluation on 320px screen passed')
 }finally{await browser.close();server.close()}
})
