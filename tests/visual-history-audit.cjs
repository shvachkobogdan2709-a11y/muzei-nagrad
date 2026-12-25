const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const pages=['index','exhibition','guides','heroes','quiz','sources','timeline','tours'];
const section=s=>s.match(/const AWARDS\s*=\s*\[[\s\S]*?\n\];/)[0];
const index=read('index.html'),catalogue=section(index);
for(const page of pages)assert.equal(section(read(page+'.html')),catalogue,page);
const refs=[...catalogue.matchAll(/(?:photo|src|audio)\s*:\s*"([^"]+)"/g)].map(m=>m[1]);
for(const path of refs.filter(p=>!p.startsWith('http')))assert.ok(fs.existsSync(path),path);
const models=[...index.match(/const awardModelSources = Object.freeze\(\{([\s\S]*?)\}\);/)[1].matchAll(/"([^"]+)":\s*"([^"]+)"/g)];
for(const [,id,uri] of models){
 const f=uri.split('?')[0],b=fs.readFileSync(f);
 assert.equal(b.toString('ascii',0,4),'glTF',id);assert.equal(b.readUInt32LE(4),2,id);assert.equal(b.readUInt32LE(8),b.length,id);
 const json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));assert.ok(json.meshes?.length,id);
}
for(const f of ['rf.html','imperial.html','soviet.html']){
 for(const b of read(f).matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(b[1],{filename:f});
}
new vm.Script(read('assets/neuroguide-tour.js'));
let src=read('rf.html').match(/<script>([\s\S]*?)<\/script>/)[1];
const ctx=vm.createContext({location:{search:''},URLSearchParams});
vm.runInContext(src.slice(0,src.indexOf('function selectionEntries'))+'\n globalThis.test={multi,scene,byId,SIZES};',ctx);
let {multi,scene,byId,SIZES}=ctx.test,g=multi['rf-george'],m=multi['rf-merit'];
assert.equal(g[0].parts[0].width,g[1].parts[0].width);
assert.equal(g[0].parts[1].width,g[1].parts[1].width);
assert.equal(g[0].parts[1].img,g[1].parts[1].img);
assert.equal(g[2].parts[0].width/g[1].parts[0].width,50/60);
assert.equal(m[2].parts[0].width,m[1].parts[0].width);
assert.equal(Object.keys(byId).length,22);
for(const a of Object.values(byId))for(let n=0;n<a.grades.length;n++){
 const v=a.grades[n];for(const p of v.parts){assert.ok(SIZES[p.img]);assert.ok(fs.existsSync('assets/rf-awards/'+p.img+'.webp'));}
 const markup=scene([{a,v,n}]);assert.ok(markup.includes('assets/rf-awards/'));assert.ok(!/NaN|undefined/.test(markup));
}
console.log('PASS',pages.length,'catalogue copies;',refs.length,'media references;',models.length,'GLB containers; all RF grade scenes');
