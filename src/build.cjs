require("fs").mkdirSync("../docs",{recursive:true})
const fs=require('fs')
const js=require('esbuild').buildSync({entryPoints:['app.js'],bundle:true,write:false,minify:true}).outputFiles[0].text
fs.writeFileSync('../docs/index.html',fs.readFileSync('index.html','utf8').replace('REFPNG',fs.readFileSync('ref.png').toString('base64')).replace('SCRIPT_HERE',()=>js))
