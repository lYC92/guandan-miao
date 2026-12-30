const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const types={'/compare.html':'text/html','/review.html':'text/html','/':'text/html','/audio-data.js':'text/javascript','/table-fx.js':'text/javascript','/game.js':'text/javascript','/coach-notes.js':'text/javascript','/app.js':'text/javascript','/memory.js':'text/javascript','/style.css':'text/css','/cat.svg':'image/svg+xml','/icon.svg':'image/svg+xml','/manifest.webmanifest':'application/manifest+json','/sw.js':'text/javascript'}
let lastRequest=Date.now()
const server=http.createServer((req,res)=>{
 lastRequest=Date.now()
 const url=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 if((req.method==='GET'||req.method==='HEAD')&&url==='/app.apk'){
   const coach='GuandanMiao-Coach-v1.1.1.apk'
   const filename=fs.existsSync(path.join(__dirname,coach))?coach:'GuandanMiao-v1.1.apk'
   fs.readFile(path.join(__dirname,filename),(err,data)=>{
     if(err){res.writeHead(404).end();return}
     res.setHeader('Content-Type','application/vnd.android.package-archive')
     res.setHeader('Content-Disposition','attachment; filename="'+filename+'"')
     res.setHeader('Content-Length',data.length)
     res.end(req.method==='HEAD'?undefined:data)
   })
   return
 }
 if(req.method==='GET'&&Object.hasOwn(types,url)){
   res.setHeader('Content-Type',types[url]+'; charset=utf-8')
   fs.readFile(path.join(__dirname,url==='/'?'index.html':url.slice(1)),(err,data)=>{
     if(err)res.writeHead(404).end();else res.end(data)
   })
 }else res.writeHead(404).end()
})
if(require.main===module){
 const port=Number(process.env.PORT||8787),lan=process.argv.includes('--lan')
 const host=process.env.POKER_HOST||(lan?'0.0.0.0':'127.0.0.1')
 server.listen(port,host,()=>{
   console.log('Table: http://'+(lan?'127.0.0.1':host)+':'+port)
   if(lan)for(const list of Object.values(require('node:os').networkInterfaces()))for(const a of list)
     if(a.family==='IPv4'&&!a.internal&&a.address.startsWith('192.168.'))console.log('Wi-Fi: http://'+a.address+':'+port)
 })
 if(process.argv.includes('--preview'))setInterval(()=>{
   if(Date.now()-lastRequest>2*60*60*1000)server.close()
 },30000).unref()
}
module.exports=server
