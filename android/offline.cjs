const fs=require('node:fs')
const path=require('node:path')
const dir=process.argv[2]
const original=fs.readFileSync('掼蛋喵-离线试玩.html','utf8')
const html=original.replace(/^if\('serviceWorker' in navigator.*$/m,'')
 .replace('<head>',`<head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'">
<script>
if (!Array.prototype.at) Array.prototype.at=function(i){return this[i<0?this.length+i:i]}
if (!Array.prototype.findLast) Array.prototype.findLast=function(fn){for(let i=this.length-1;i>=0;i--)if(fn(this[i],i,this))return this[i]}
if (!window.structuredClone) window.structuredClone=x=>JSON.parse(JSON.stringify(x))
window.gameBack=()=>{
 const box=document.getElementById('dialog')
 if(box.open){box.close();return true}
 const leave=document.querySelector('.playing [data-go=back]')
 if(leave){leave.click();return true}
 return false
}
</script>`)
if (/serviceWorker|<script src=|<link rel="stylesheet"|<link rel="manifest"/.test(html))throw Error('Game must be self-contained')
fs.writeFileSync(path.join(dir,'game.html'),html)
