const fs=require('node:fs')
const read=s=>fs.readFileSync(s,'utf8').replace(/^\uFEFF/,'')
const data=file=>'data:image/svg+xml;base64,'+Buffer.from(read(file)).toString('base64')
const html=read('index.html').replace(/<link rel="manifest".+>/,'')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="(.+?)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>')
 .replaceAll('src="cat.svg"','src="'+data('cat.svg')+'"')
 .replaceAll('icon.svg',data('icon.svg'))
fs.writeFileSync('掼蛋喵-离线试玩.html',html)
// Keep previous download links usable.
fs.writeFileSync('灌蛋喵-离线试玩.html',html)
fs.writeFileSync('牌搭子-离线试玩.html',html)

fs.writeFileSync('掼蛋大师-离线试玩.html',html)

fs.writeFileSync('掼喵岛-离线试玩.html',html)
