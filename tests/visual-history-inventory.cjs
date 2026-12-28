const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const data=html.slice(html.indexOf('const ERAS ='),html.indexOf('];',html.indexOf('const AWARDS ='))+2);
const models=html.slice(html.indexOf('const awardModelSources ='),html.indexOf('function suvorovDemoHTML'));
const {AWARDS,awardModelSources}=vm.runInNewContext(data+models+';({AWARDS,awardModelSources})');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const rows=[];
for(const a of AWARDS){
 const model=awardModelSources[a.id]?.split('?')[0]; const photo=a.photo||null;
 const photoPath=photo?.split('?')[0];
 const localPhoto=photoPath&&!/^https?:/.test(photoPath);
 const photoHash=localPhoto?digest(fs.readFileSync(photoPath)):null;
 const row={id:a.id,name:a.name,photo,photoHash,model:model||null,images:[],materials:[],match:'no-model'};
 if(model){
  const b=fs.readFileSync(model);
  assert.equal(b.toString('ascii',0,4),'glTF',model);
  assert.equal(b.readUInt32LE(8),b.length);
  const n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(n+28);
  row.materials=(j.materials||[]).map((m,index)=>({index,name:m.name||null,texture:m.pbrMetallicRoughness?.baseColorTexture?.index??null}));
  for(const [index,img] of (j.images||[]).entries()){
   let bytes=null;
   if(img.bufferView!==undefined){const v=j.bufferViews[img.bufferView];if(v.buffer===0&&!j.buffers[0].uri)bytes=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
   if(img.uri?.startsWith('data:')&&img.uri.includes(';base64,'))bytes=Buffer.from(img.uri.split(';base64,')[1],'base64');
   const hash=bytes?digest(bytes):null;
   row.images.push({index,name:img.name||null,mime:img.mimeType||null,uri:img.uri&&!img.uri.startsWith('data:')?img.uri:null,hash,bytes:bytes?.length||null,exactPhoto:!!photoHash&&hash===photoHash});
  }
  row.match=row.images.some(x=>x.exactPhoto)?'identical-image-bytes':row.images.some(x=>x.hash)?'embedded-image-needs-visual-review':row.images.length?'external-image-needs-review':'geometry-no-image';
 }
 rows.push(row);
}
assert.equal(rows.length,83);assert.equal(rows.filter(x=>x.model).length,68);
fs.mkdirSync('audit-output',{recursive:true});fs.writeFileSync('audit-output/model-inventory.json',JSON.stringify({warning:'File identity and material metadata are not historical attribution, visual correspondence, or reverse verification.',rows},null,2));
const stats=Object.fromEntries([...new Set(rows.map(r=>r.match))].map(k=>[k,rows.filter(r=>r.match===k).length]));
console.log('MODEL INVENTORY',JSON.stringify(stats));
for(const r of rows.filter(x=>x.model))console.log('MODEL',r.id,r.match,'images='+r.images.length,'external='+r.images.filter(x=>x.uri).length,'materials='+r.materials.length);
