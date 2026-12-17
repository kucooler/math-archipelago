import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {build} from 'esbuild'
const read=file=>readFileSync('dist/'+file,'utf8')
const base64=file=>readFileSync('dist/'+file).toString('base64')
const images=Object.fromEntries(readdirSync('dist/art').map(name=>['art/'+name,'data:image/webp;base64,'+base64('art/'+name)]))
const models=Object.fromEntries(['Archipelago','Atlas','Library','Yize','Maiqi'].map(name=>[name,base64('models/'+name+'.glb')]))
const html=read('index.html').replace(/<link rel="preload"[^>]*>/g,'')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/,'')
  .replace(/<link rel="stylesheet" href="style\.css[^"]*">/,()=>'<style>'+read('style.css')+'</style>')
  .replace(/art\/[\w-]+\.webp/g,m=>images[m])
const icons=Array.from({length:6},(_,i)=>images['art/icon-'+i+'.webp'])
const bundle=await build({
  entryPoints:['dist/app.js'],minify:true,format:'iife',bundle:true,write:false,charset:'utf8',target:'es2022',
  plugins:[{name:'inline-icons',setup(b){
    b.onLoad({filter:/\/icons\.js$/},()=>({
      contents:read('icons.js').replace(/export const pic=.*/,()=>'const icons='+JSON.stringify(icons)+'; export const pic=i=>\'<img class="pic" src="\'+icons[i]+\'" alt="">\'')
    }))
  }}]
})
const js=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const result=html.replace(/<script type="module" src="app\.js[^"]*"><\/script>/,()=>
  '<script>globalThis.academyModels='+JSON.stringify(models)+';'+js+'</script>\n<!-- '+[read('three-LICENSE.txt'),read('meshopt-LICENSE.txt'),read('peer-LICENSE.txt')].join('\n')+' -->')
if(/(?:src|href)="(?:art|\.\/)|url\(art|<script type="module"/.test(result))throw Error('unexpected external reference')
writeFileSync(process.argv[2]||'Star-Academy.html',result)
