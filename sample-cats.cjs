// Render a listening comparison with the same Web Audio graph used in game.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.dirname(process.execPath)+'/..']}))
async function run(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
 const page=await browser.newPage()
 await page.addScriptTag({path:'audio-data.js'})
 const takes=await page.evaluate(async source=>{
   const samples=[]
   for(const id of ['pair1','three5','炸弹','过']){
     for(const seat of [1,2,3]){
       const off=new OfflineAudioContext(1,24000,24000)
       off.resume=()=>Promise.resolve()
       window.AudioContext=function(){return off}
       const fx=new Function("localStorage",source.replace("say('pair1',0,seat)","say("+JSON.stringify(id)+",0,seat)")+";return TableFX")({getItem:k=>k==='table-music'?'0':null})
       fx.settings.music=0;fx.settings.motion=0;fx.sample(seat)
       const out=await off.startRendering()
       samples.push(Array.from(out.getChannelData(0),v=>Math.round(v*32767)))
     }
   }
   return samples
 },fs.readFileSync('table-fx.js','utf8'))
 const out=Buffer.alloc(44+48000*takes.length)
 out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8)
 out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(24000,24)
 out.writeUInt32LE(48000,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(out.length-44,40)
 takes.forEach((arr,i)=>{
   console.log(i+1,Math.max(...arr.map(Math.abs)),arr.findLastIndex(x=>Math.abs(x)>48)/24000)
   arr.forEach((x,j)=>out.writeInt16LE(Math.max(-32768,Math.min(32767,x)),44+i*48000+j*2))
 })
 fs.writeFileSync('sounds/cat-preview.wav',out)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
