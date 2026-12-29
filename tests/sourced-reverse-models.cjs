const fs=require('node:fs'),assert=require('node:assert/strict');
const refs=require('../assets/museum-award-sources.js');
const pages=['index','exhibition','guides','heroes','quiz','sources','timeline','tours'];
const modelMap=Object.fromEntries([...fs.readFileSync('index.html','utf8').matchAll(/"([^"]+)": "(models\/[^"]+\.glb)"/g)].map(m=>[m[1],m[2]]));
const ids=Object.keys(modelMap).filter(id=>refs.hasSourcedReverse(id));
assert.equal(ids.length,26);
function parse(path){
 const b=fs.readFileSync(path);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const size=b.readUInt32LE(12);const j=JSON.parse(b.toString('utf8',20,20+size));assert.equal(b.toString('ascii',size+24,size+28),'BIN\0');return {j,bin:b.subarray(size+28)};
}
for(const id of ids){
 const path=modelMap[id];assert(path.endsWith('-relief-v2.glb'));
 const old=parse(path.replace('-relief-v2.glb','-relief-v1.glb')),now=parse(path);
 assert(now.bin.subarray(0,old.bin.length).equals(old.bin),id+': original binary preserved');
 for(const k of ['images','textures','materials','bufferViews','accessors']){
  if(old.j[k])assert.deepEqual(now.j[k].slice(0,old.j[k].length),old.j[k],id+': '+k);
 }
 const op=old.j.meshes[0].primitives,np=now.j.meshes[0].primitives;
 assert.equal(np.length,op.length+1);
 for(let i=0;i<op.length;i++){
  if(['rf-nevsky','rf-friendship'].includes(id)&&op[i].material!==np[i].material){
   assert.deepEqual({...np[i],material:op[i].material},op[i]);
   assert.equal(now.j.materials[np[i].material].name,'Approximate gilt reverse surface');
  }else assert.deepEqual(np[i],op[i]);
 }
 const p=np.at(-1),a=now.j.accessors[p.attributes.POSITION],n=now.j.accessors[p.attributes.NORMAL],ix=now.j.accessors[p.indices];
 assert(a.count>100&&a.count===n.count&&ix.count>100&&ix.count%3===0);
 assert(a.max[2]<0&&ix.max[0]<a.count,id+': back geometry');
 const nv=now.j.bufferViews[n.bufferView],offset=nv.byteOffset||0;
 let rear=0;for(let i=0;i<n.count;i++)if(now.bin.readFloatLE(offset+i*12+8)<0)rear++;
 assert(rear/n.count>.99,id+': normals');
 const meta=now.j.extras.sourcedReverse;
 assert(meta.notScan&&!meta.serialNumbersReconstructed);
 assert(refs.forAward(id).some(r=>r.reverseReference&&r.url===meta.source));
 assert(refs.renderReverse(id).includes('Источник реконструкции оборота'));
 for(const page of pages){const s=fs.readFileSync(page+'.html','utf8');assert(s.includes('"'+id+'": "'+path+'"'));assert(s.includes('data-suv-side="reverse"'));assert(s.includes('museum-award-sources.js?v=11'));}
}
console.log('PASS: 26 sourced reverse GLBs; original binary, textures, primitives, rear geometry, sources and all eight pages.');
