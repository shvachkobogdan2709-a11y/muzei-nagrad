const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const pages=['index','exhibition','guides','heroes','quiz','sources','timeline','tours'];
const inventory=JSON.parse(fs.readFileSync('docs/audit-3d-2027-01-01.json','utf8'));
const current=JSON.parse(fs.readFileSync('docs/refinement-3d-2027-01-01.json','utf8'));
const batch2=JSON.parse(fs.readFileSync("docs/refinement-3d-2027-01-01-batch2.json","utf8"));
const firstById=new Map(current.rows.map(r=>[r.id,r]));
const batch2ById=new Map(batch2.rows.map(r=>[r.id,r]));
const final=require("../docs/refinement-3d-2027-01-01-final.json");
const currentById=new Map(final.rows.map(r=>[r.id,r]));
assert.equal(final.rows.filter(r=>r.status==="partially-refined").length,8);
assert.equal(batch2.rows.filter(r=>r.status==="partially-refined").length,19);
assert.equal(currentById.size,68);
assert.equal(current.rows.filter(r=>r.status==='partially-refined').length,15);
assert.equal(current.rows.filter(r=>r.status==='unchanged').length,53);
const getCatalog=h=>h.match(/const AWARDS\s*=\s*\[[\s\S]*?\n\];/)[0];
const getModels=h=>Object.fromEntries([...h.match(/const awardModelSources = Object.freeze\(\{([\s\S]*?)\}\);/)[1].matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map(m=>[m[1],m[2].split('?')[0]]));
const index=fs.readFileSync('index.html','utf8'),map=getModels(index),data=getCatalog(index);
assert.equal(Object.keys(map).length,68);
assert.equal(inventory.rows.length,68);
assert.equal(new Set(inventory.rows.map(r=>r.id)).size,68);
const counts={sourced:26,photo:1,detailed:7,conditional:34};
for(const [kind,count] of Object.entries(counts))assert.equal(inventory.rows.filter(r=>r.classification===kind).length,count);
for(const row of inventory.rows){
 const active=currentById.get(row.id);
 const initial=firstById.get(row.id);
 const second=batch2ById.get(row.id);
 assert.equal(initial.previousModel,row.model,row.id);
 assert.equal(initial.previousGitBlob,row.gitBlob,row.id);
 assert.equal(second.previousModel,initial.model,row.id);
 assert.equal(second.previousGitBlob,initial.gitBlob,row.id);
 assert.equal(active.previousModel,second.model,row.id);
 assert.equal(active.previousGitBlob,second.gitBlob,row.id);
 assert.equal(map[row.id],active.model,row.id);
 const live=fs.readFileSync(active.model);
 assert.equal(crypto.createHash('sha1').update('blob '+live.length+'\0').update(live).digest('hex'),active.gitBlob,row.id+' current version');
 assert(row.front.length>0&&row.reverse.length>0&&row.sources.length>0,row.id);
 const bytes=fs.readFileSync(row.model);
 const hash=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(hash,row.gitBlob,row.id+' historical audit version');
 assert.equal(bytes.toString('ascii',0,4),'glTF',row.id);
 assert.equal(bytes.readUInt32LE(8),bytes.length,row.id);
}
for(const page of pages){
 const h=fs.readFileSync(page+'.html','utf8');
 assert.equal(getCatalog(h),data,page);
 assert.deepEqual(getModels(h),map,page);
 assert.match(h,/a\.id==="rf-catherine"\?"Показана нагрудная звезда ордена образца 2012 года/);
 assert(!h.includes('photo:"rf-catherine.jpg"'),page);
 for(const script of h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){
  if(script[1].trim()&&!/type="application\/ld\+json"/.test(script[0]))new vm.Script(script[1],{filename:page});
 }
}
assert.equal(map['rf-catherine'],'models/rf/rf-catherine-detail-v3.glb');
assert(data.includes('photo:"assets/rf-awards/catherine-star.webp"'));
assert(fs.existsSync('assets/rf-awards/catherine-star.webp'));
assert(fs.existsSync('rf-catherine.jpg'),'historical source file preserved');
assert(fs.existsSync('models/rf/rf-catherine-relief-v1.glb'),'legacy model preserved');
const b=fs.readFileSync('models/rf/rf-catherine-star-v2.glb'),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n));
assert.equal(j.extras.asset,'assets/rf-awards/catherine-star.webp');
assert.equal(j.extras.serialNumberReconstructed,false);
assert(j.extras.scope.includes('breast star only'));
assert.equal(j.images.length,1);assert.equal(j.images[0].mimeType,'image/png');
assert(!j.images[0].uri);
assert.equal(j.meshes[0].primitives.length,6);
assert(j.accessors[j.meshes[0].primitives[0].attributes.POSITION].max[0]>.039);
assert(j.accessors[j.meshes[0].primitives[0].attributes.POSITION].min[0]<-.039);
console.log('PASS 68 versioned records, 8 catalogue copies, source links, modern Catherine star, preserved legacy materials and script syntax');
