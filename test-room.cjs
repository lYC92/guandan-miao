// Single-player builds serve only static assets, including over Wi-Fi.
const server=require('./server.cjs'),assert=require('node:assert/strict')
server.listen(0,'127.0.0.1',async()=>{
 try{
   const base='http://127.0.0.1:'+server.address().port
   const r=await fetch(base+'/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'make',name:'test',mode:'gd'})})
   assert.equal(r.status,404)
   for(const path of ['/','/app.js','/coach-notes.js','/manifest.webmanifest']){
     const page=await fetch(base+path)
     assert.equal(page.status,200)
     assert.doesNotMatch(await page.text(),/好友|新牌友|网名|nickname|\/room/)
   }
   console.log('Static-only preview passed')
 }finally{server.close()}
})
