const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const first=require('../docs/refinement-3d-2027-01-01.json'),second=require('../docs/refinement-3d-2027-01-01-batch2.json'),refs=require('../assets/museum-award-sources.js');
const changed=second.rows.filter(r=>r.status==='partially-refined'),oldChanged=first.rows.filter(r=>r.status==='partially-refined');
assert.equal(second.rows.length,68);assert.equal(changed.length,19);assert.equal(changed.filter(r=>r.nominalSizeMm).length,18);
assert.equal(new Set([...changed,...oldChanged].map(r=>r.id)).size,34);
assert.deepEqual(new Set([...changed,...oldChanged].map(r=>r.id)),new Set(first.rows.filter(r=>r.historicalClassification==='conditional').map(r=>r.id)));
function parse(p){const b=fs.readFileSync(p),n=b.readUInt32LE(12);return {j:JSON.parse(b.toString('utf8',20,n+20)),bin:b.subarray(n+28),hash:crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};}
function positions(j,bin,p){const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0);return Array.from({length:a.count},(_,i)=>[0,1,2].map(k=>bin.readFloatLE(o+i*(v.byteStride||12)+k*4)));}
for(const row of second.rows){
 const prior=first.rows.find(r=>r.id===row.id);assert.equal(row.previousModel,prior.model);assert.equal(row.previousGitBlob,prior.gitBlob);
 if(row.status==='unchanged'){assert.equal(row.model,prior.model);assert.equal(row.gitBlob,prior.gitBlob);continue;}
 assert.equal(prior.status,'unchanged');assert.equal(row.historicalClassification,'conditional');
 const a=parse(row.previousModel),b=parse(row.model);assert.equal(a.hash,row.previousGitBlob);assert.equal(b.hash,row.gitBlob);
 assert(b.bin.subarray(0,a.bin.length).equals(a.bin),row.id+' original image and geometry payload');
 for(const k of ['images','textures','materials','accessors','bufferViews'])assert.deepEqual((b.j[k]||[]).slice(0,(a.j[k]||[]).length),a.j[k]||[],row.id+' '+k);
 const p=a.j.meshes[0].primitives.filter((_,i)=>!row.replacedOriginalPrimitiveIndices.includes(i)),q=b.j.meshes[0].primitives;
 assert(!row.replacedOriginalPrimitiveIndices.includes(0));assert.deepEqual(q.slice(0,p.length),p,row.id+' preserved front/primitives');
 const features=q.slice(p.length);assert(features.length>3,row.id);
 for(const f of features){assert(f.extras.refinement);const pos=b.j.accessors[f.attributes.POSITION];assert(pos.min[2]<0&&pos.max[2]<=a.j.accessors[a.j.meshes[0].primitives[0].attributes.POSITION].max[2],row.id+' rear detail');}
 const meta=b.j.extras.refinement32batch2;assert.equal(meta.source,row.source);assert(meta.notScan&&!meta.serialNumbersReconstructed);
 assert.equal(refs.modelRefinementNote(row.id),row.refinement);assert(refs.renderModelRefinement(row.id).includes(row.source.replace(/&/g,'&amp;')));
 if(row.nominalSizeMm){
  const pos=positions(a.j,a.bin,a.j.meshes[0].primitives[0]).filter(v=>row.componentCutY===null||v[1]<row.componentCutY);
  if(row.measurement==='width'||row.measurement==='height'){const k=row.measurement==='width'?0:1,axis=pos.map(v=>v[k]);assert(Math.abs(Math.max(...axis)-Math.min(...axis)-row.measuredLocalUnits)<1e-6,row.id);}
  else{let d2=0;for(let i=0;i<pos.length;i+=1)for(let k=i+1;k<pos.length;k+=1){const dx=pos[i][0]-pos[k][0],dy=pos[i][1]-pos[k][1];d2=Math.max(d2,dx*dx+dy*dy);}assert(Math.abs(Math.sqrt(d2)-row.measuredLocalUnits)<1e-6,row.id);}
  assert(Math.abs(row.measuredLocalUnits*b.j.nodes[0].scale[0]*1000-row.nominalSizeMm)<1e-5,row.id);
 }
 if(row.id==='glory'){const circle=features.find(f=>f.extras.refinement==='Statutory 19 mm reverse circle'),a=b.j.accessors[circle.attributes.POSITION];assert(Math.abs((a.max[0]-a.min[0])*b.j.nodes[0].scale[0]*1000-19)<.001);assert(features.some(f=>f.extras.refinement.startsWith('Raised USSR')));}
}
console.log('PASS 19 batch-two details, 34 distinct conditional IDs, preserved fronts and original blobs, 18 nominal sizes and 19 source notes');
