const fs=require('node:fs'),assert=require('node:assert/strict');
const refs=require('../assets/museum-award-sources.js');
const manifest=require('../docs/refinement-3d-2027-01-01.json');
const batch2=require('../docs/refinement-3d-2027-01-01-batch2.json');
const final=require("../docs/refinement-3d-2027-01-01-final.json");
const revised=new Set([...batch2.rows,...final.rows].filter(r=>r.status==='partially-refined').map(r=>r.id));
const prior=require('../docs/audit-3d-2027-01-01.json');
function parse(path){
 const b=fs.readFileSync(path),n=b.readUInt32LE(12);
 return {j:JSON.parse(b.toString('utf8',20,n+20)),bin:b.subarray(n+28)};
}
const rear={'rf-pushkin':[1],'rf-luka':[1],'rf-rescue':[4],'rf-defender':[4],'rf-combat-dist':[4],'rf-fellowship':[4],'rf-george-cross':[4],'rf-george':[4],'rf-andrew':[115,121]};
const major={'rf-pushkin':1,'rf-luka':1,'rf-rescue':4,'rf-defender':4,'rf-combat-dist':4,'rf-fellowship':4,'rf-george-cross':4,'rf-otvaga':1,'rf-bravery':4,'rf-honour':4,'rf-merit':1};
const changed=manifest.rows.filter(r=>r.status==='partially-refined');
assert.equal(changed.length,15);
assert.equal(changed.filter(x=>x.nominalWidthMm).length,11);
for(const row of manifest.rows){
 const historical=prior.rows.find(r=>r.id===row.id);
 assert.equal(row.previousModel,historical.model);assert.equal(row.previousGitBlob,historical.gitBlob);
 if(row.status==='unchanged'){assert.equal(row.model,row.previousModel);assert.equal(row.gitBlob,row.previousGitBlob);assert.equal(refs.hasModelRefinement(row.id),revised.has(row.id));continue;}
 const {j:a,bin:ab}=parse(row.previousModel),{j:b,bin:bb}=parse(row.model);
 assert(bb.subarray(0,ab.length).equals(ab),row.id+' original binary preserved');
 for(const k of ['images','textures','materials','accessors','bufferViews'])assert.deepEqual((b[k]||[]).slice(0,(a[k]||[]).length),a[k]||[],row.id+' '+k);
 const p=a.meshes[0].primitives,q=b.meshes[0].primitives;
 assert(q.length>=p.length);
 for(let i=0;i<p.length;i++){
  if((rear[row.id]||[]).includes(i)){
   const old=p[i],now=q[i];assert.equal(old.attributes.POSITION,now.attributes.POSITION);assert.equal(old.indices,now.indices);assert.notEqual(old.material,now.material);
   assert(b.materials[now.material].pbrMetallicRoughness.baseColorTexture);
  }else assert.deepEqual(q[i],p[i],row.id+' untouched primitive '+i);
 }
 const m=b.extras.refinement32;assert.equal(m.source,row.source);assert.equal(m.notScan,true);assert.equal(m.serialNumbersReconstructed,false);assert.equal(m.nominalWidthMm,row.nominalWidthMm);
 assert.equal(refs.modelRefinementNote(row.id),row.refinement);assert(refs.renderModelRefinement(row.id).includes('data-model-refinement'));
 if(row.nominalWidthMm){const acc=a.accessors[p[major[row.id]].attributes.POSITION];assert(Math.abs((acc.max[0]-acc.min[0])*b.nodes[0].scale[0]*1000-row.nominalWidthMm)<1e-4,row.id);}
}
console.log('PASS 15 detail versions, original geometry/texture preservation, scale for 11, model-specific source notes, 53 unchanged records');
