const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const models=[...html.match(/const awardModelSources = Object.freeze\(\{([\s\S]*?)\}\);/)[1].matchAll(/"([^"]+)":\s*"([^"]+)"/g)];
let checked=0,skipped=0,modelsWithExternal=0;
for(const [,id,uri] of models){
 const b=fs.readFileSync(uri.split('?')[0]),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n));
 const bin=b.subarray(n+28);
 if(j.images?.some(x=>x.uri&&!x.uri.startsWith('data:')))modelsWithExternal++;
 for(const v of j.bufferViews||[]){assert.ok((v.byteOffset||0)+v.byteLength<=j.buffers[v.buffer].byteLength,id+' buffer range');if(v.buffer===0&&!j.buffers[0].uri)assert.ok((v.byteOffset||0)+v.byteLength<=bin.length,id+' GLB bounds');}
 for(const mesh of j.meshes||[])for(const p of mesh.primitives||[]){
  const pos=j.accessors[p.attributes.POSITION],v=j.bufferViews[pos?.bufferView];
  if(!pos||!v||v.buffer!==0||j.buffers[0].uri||pos.sparse||pos.componentType!==5126||pos.type!=='VEC3'){skipped++;continue;}
  const start=(v.byteOffset||0)+(pos.byteOffset||0),stride=v.byteStride||12;
  assert.ok((pos.byteOffset||0)+(pos.count-1)*stride+12<=v.byteLength,id+' position bounds');
  for(let i=0;i<pos.count;i++)for(let k=0;k<3;k++)assert.ok(Number.isFinite(bin.readFloatLE(start+i*stride+k*4)),id+' finite coordinates');
  if(p.indices!==undefined){
   const a=j.accessors[p.indices],q=j.bufferViews[a.bufferView],size={5121:1,5123:2,5125:4}[a.componentType];
   if(!q||!size||q.buffer!==0||a.sparse){skipped++;continue;}
   assert.equal(a.type,'SCALAR',id);
   const off=(q.byteOffset||0)+(a.byteOffset||0),step=q.byteStride||size;
   assert.ok((a.byteOffset||0)+(a.count-1)*step+size<=q.byteLength,id+' index bounds');
   for(let i=0;i<a.count;i++){const value=bin.readUIntLE(off+i*step,size);assert.ok(value<pos.count,id+' index value');}
  }
  checked++;
 }
}
assert.equal(models.length,68);
assert.ok(checked>0);
console.log('PASS geometry',models.length,'models;',checked,'primitives checked;',skipped,'unsupported skipped;',modelsWithExternal,'models with external image URIs');
