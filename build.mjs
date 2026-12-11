// Joins src/ into the one-file game, index.html. Run: node build.mjs
import fs from 'node:fs';
export const ORDER=['setup','levels','tutorial','things','save','cheats','state','windows','tricks','pathfinding','combat','update','story','coach','screens','input','sound','loop'];
const read=f=>fs.readFileSync(new URL('src/'+f,import.meta.url),'utf8').replace(/\r\n/g,'\n');
export function build(){
  const css=read('font.css')+read('style.css'),js='{\n'+ORDER.map(n=>read(`js/${n}.js`)).join('')+'}\n';
  return read('page.html').replace('<!--CSS-->',()=>css).replace('<!--JS-->',()=>js)}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1].replace(/\\/g,'/').split('/').pop())){
  fs.writeFileSync(new URL('index.html',import.meta.url),build());console.log('index.html built')}
