const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const prior=require('../docs/refinement-3d-2027-01-01-batch2.json'),final=require('../docs/refinement-3d-2027-01-01-final.json'),initial=require('../docs/refinement-3d-2027-01-01.json'),refs=require('../assets/museum-award-sources.js');
const changed=final.rows.filter(r=>r.status==='partially-refined');
assert.equal(final.rows.length,68);assert.equal(changed.length,8);
const newIDs=new Set([initial,prior,final].flatMap(m=>m.rows.filter(r=>r.status==='partially-refined').map(r=>r.id)));
assert.equal(newIDs.size,42);
assert.deepEqual(newIDs,new Set(final.rows.filter(r=>r.historicalClassification!=='sourced').map(r=>r.id)));
function parse(p){const b=fs.readFileSync(p),n=b.readUInt32LE(12);return {j:JSON.parse(b.toString('utf8',20,n+20)),bin:b.subarray(n+28),hash:crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};}
function positions(j,bin,p){const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0);return Array.from({length:a.count},(_,i)=>[0,1,2].map(k=>bin.readFloatLE(o+i*(v.byteStride||12)+k*4)));}
for(const row of final.rows){
 const old=prior.rows.find(r=>r.id===row.id);assert.equal(row.previousModel,old.model);assert.equal(row.previousGitBlob,old.gitBlob);
 if(row.status==='unchanged'){assert.equal(row.model,old.model);assert.equal(row.gitBlob,old.gitBlob);continue;}
 assert.equal(old.status,'unchanged');assert(['detailed','photo'].includes(row.historicalClassification));
 const a=parse(row.previousModel),b=parse(row.model);assert.equal(a.hash,row.previousGitBlob);assert.equal(b.hash,row.gitBlob);
 assert(b.bin.subarray(0,a.bin.length).equals(a.bin),row.id+' original binary preserved');
 for(const k of ['images','textures','materials','accessors','bufferViews','nodes'])assert.deepEqual((b.j[k]||[]).slice(0,(a.j[k]||[]).length),a.j[k]||[],row.id+' '+k);
 const original=structuredClone(a.j.meshes);
 if(row.id==='gold-star')original[13].primitives[0].material=b.j.meshes[13].primitives[0].material;
 assert.deepEqual(b.j.meshes.slice(0,original.length),original,row.id+' original geometry and front preserved');
 assert.equal(b.j.meshes.length,original.length+1);
 const meta=b.j.extras.refinement32final;assert.equal(meta.source,row.source);assert(meta.notScan&&!meta.serialNumbersReconstructed);
 const root=b.j.nodes[b.j.scenes[b.j.scene||0].nodes[0]];
 assert.deepEqual(root.children.slice(0,-1),a.j.scenes[a.j.scene||0].nodes);assert(root.scale.every(v=>v===row.scale&&v>0));
 let pos=positions(a.j,a.bin,a.j.meshes[row.originalMesh].primitives[row.originalPrimitive]);let m=0;
 if(row.metric==='reference-diameter'){pos=positions(a.j,a.bin,a.j.meshes[0].primitives[0]);const x=pos.map(v=>v[0]);m=(Math.max(...x)-Math.min(...x))/Math.sin(Math.PI*72/180);}
 else if(row.metric==='width'){const x=pos.map(v=>v[0]);m=Math.max(...x)-Math.min(...x);}
 else if(row.metric==='ray'){m=Math.max(...pos.map(v=>v[1]));}
 else for(const i of pos)for(const k of pos)m=Math.max(m,Math.hypot(i[0]-k[0],i[1]-k[1]));
 assert(Math.abs(m-row.originalMeasure)<1e-5,row.id);assert(Math.abs(m*root.scale[0]*1000-row.nominalMm)<.02,row.id);
 const detail=b.j.meshes.at(-1).primitives;assert(detail.length&&detail.every(p=>p.extras.refinement));
 if(row.id==='gold-star'){assert.equal(detail.filter(p=>p.extras.refinement.startsWith('Raised statutory legend')).length,2);assert(detail.some(p=>p.extras.refinement.startsWith('Thin raised gold rim')));}
 if(row.id==='border')assert(detail.some(p=>p.extras.refinement==='Pin shaft'));
 assert.equal(refs.modelRefinementNote(row.id),row.refinement);assert(refs.renderModelRefinement(row.id).includes(row.source.replace(/&/g,'&amp;')));
}
console.log('PASS 8 final versions, 42 distinct refined + 26 retained, original blobs and front geometry preserved, 8 nominal dimensions, source notes');
