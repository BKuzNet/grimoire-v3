import {build} from 'esbuild'
import fs from 'node:fs'
import JSZip from 'jszip'
import {sw} from './sw.mjs'
const raw={name:'raw',setup(b){
 b.onResolve({filter:/\?raw$/},args=>({path:args.resolveDir+'/'+args.path.slice(0,-4),namespace:'raw'}))
 b.onLoad({filter:/.*/,namespace:'raw'},args=>({contents:fs.readFileSync(args.path,'utf8'),loader:'text'}))
}}
for(const personal of [false,true]){
 const dir=personal?'personal':'dist'
 fs.mkdirSync(dir,{recursive:true})
 fs.cpSync('public',dir,{recursive:true})
 if(personal)fs.copyFileSync('private/Shadow-RU.gpack',dir+'/Shadow-RU.gpack')
 const packFile=personal?"private/Shadow-RU.gpack":"public/demo.gpack"
 const bundledVersion=JSON.parse(await (await JSZip.loadAsync(fs.readFileSync(packFile))).file("manifest.json").async("string")).version
 await build({entryPoints:['src/main.tsx'],bundle:true,target:'es2022',charset:'utf8',format:'iife',minify:true,plugins:[raw],outfile:dir+'/app.js',
 define:{__PERSONAL__:JSON.stringify(personal),__PACK_VERSION__:JSON.stringify(bundledVersion),__CAP__:'false','process.env.NODE_ENV':'"production"'}})
 const html=fs.readFileSync('index.html','utf8').replace('<script type="module" src="/src/main.tsx">','<link rel="stylesheet" href="./app.css"><script src="./app.js">')
 fs.writeFileSync(dir+'/index.html',html);sw(dir)
 if(personal){
  fs.mkdirSync('release',{recursive:true})
  const single=html.replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>/g,'').replace('<link rel="stylesheet" href="./app.css">',()=>'<style>'+fs.readFileSync(dir+'/app.css','utf8')+'</style>').replace('<script src="./app.js">',()=>'<script>window.__pack="'+fs.readFileSync('private/Shadow-RU.gpack','base64')+'";</script><script>'+fs.readFileSync(dir+'/app.js','utf8').replace(/<\/script/ig,'<\\/script'))
  fs.writeFileSync('release/Grimoire-3.html',single)
 }
}
