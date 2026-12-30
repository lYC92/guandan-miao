const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const G=require('./game.js')
const app=fs.readFileSync('app.js','utf8')
const art=app.slice(app.indexOf('function joker('),app.indexOf('function smallFace('))
const {joker,pet,stars}=vm.runInNewContext(art+'\n;({joker,pet,stars})',{G})
const dir='掼蛋喵-图标素材'
fs.mkdirSync(dir,{recursive:true})
const copy=(file,name)=>fs.copyFileSync(file,path.join(dir,name))
copy('icon.svg','掼蛋喵.svg')
copy('badge.png','掼蛋喵-512.png')
copy('island.png','掼蛋喵-192.png')
copy('cat.svg','喵教练.svg')
const pictures={'大王-红皇冠':joker(14),'小王-蓝丑帽':joker(13),'三花':pet(1),'大橘':pet(2),'蓝猫':pet(3),'星星':stars(1).slice('<span class="stars" aria-hidden="true">'.length,-7)}
for(const [name,svg] of Object.entries(pictures)){
 const asset=svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/ class="[^"]*"/g,'')
 if(!asset.startsWith('<svg ')||!asset.endsWith('</svg>'))throw Error('SVG '+name)
 fs.writeFileSync(path.join(dir,name+'.svg'),asset)
}
