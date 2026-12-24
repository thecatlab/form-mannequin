// Builds Character Studio into one file, docs/index.html.
const fs=require('fs'),{buildSync}=require('esbuild')
const js=buildSync({entryPoints:['app.js'],bundle:true,write:false,minify:true}).outputFiles[0].text
fs.mkdirSync('../docs',{recursive:true});fs.writeFileSync('../docs/index.html',fs.readFileSync('index.html','utf8').replace('SCRIPT_HERE',()=>js))
