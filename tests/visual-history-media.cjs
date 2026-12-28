const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const models=[
 ['models/rf/rf-bravery-relief-v1.glb','image/png',168826,'c7c804af8ef5e726',0],
 ['models/rf/rf-fellowship-relief-v1.glb','image/jpeg',74936,'fe70a8ccae1c0492',0],
 ['models/ussr/border-relief-v1.glb','image/jpeg',132742,'e662cd394335eed6',0],
];
for(const [path,mime,size,oldHash,external] of models){
 const b=fs.readFileSync(path),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(n+28);
 const img=j.images[0],v=j.bufferViews[img.bufferView];assert.equal(img.mimeType,mime);assert.equal(v.byteLength,size);
 assert.equal(j.images.filter(x=>x.uri).length,external);
 const h=crypto.createHash('sha256').update(bin.subarray(0,v.byteOffset)).digest('hex');
 assert.ok(h.startsWith(oldHash),path);
 const data=bin.subarray(v.byteOffset,v.byteOffset+size);
 assert.equal(data.subarray(0,mime==='image/png'?8:2).toString('hex'),mime==='image/png'?'89504e470d0a1a0a':'ffd8');
 console.log('PASS texture',path,'external remaining',external);
}
for(const [path,model] of [['assets/award-reference/bravery-i-2023.png',models[0][0]],['assets/award-reference/fellowship-2017.jpg',models[1][0]],['assets/award-reference/border-1966.jpg',models[2][0]]]){
 const b=fs.readFileSync(model),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),v=j.bufferViews[j.images[0].bufferView];
 assert.deepEqual(fs.readFileSync(path),b.subarray(n+28+v.byteOffset,n+28+v.byteOffset+v.byteLength),path);
}
{
 const b=fs.readFileSync(models[2][0]),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),v=j.bufferViews[j.images[1].bufferView],bin=b.subarray(n+28);
 assert.equal(j.images[1].mimeType,'image/png');
 assert.equal(v.byteLength,191222);
 assert.equal(crypto.createHash('sha256').update(bin.subarray(0,v.byteOffset)).digest('hex'),'5611a67e4bae94c2d3eac5f3d926178fc9b7c1934e7488e2ef63c1ca7d223611');
 assert.deepEqual(fs.readFileSync('assets/award-reference/border-reverse-2012.png'),bin.subarray(v.byteOffset,v.byteOffset+v.byteLength));
 console.log('PASS border reverse, previous geometry and textures preserved');
}
let count=0;
for(const path of fs.readdirSync('.').filter(p=>p.endsWith('.mp3')).sort()){
 const result=spawnSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name,duration','-of','json',path],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
 const track=JSON.parse(result.stdout).streams[0];assert.equal(track.codec_name,'mp3');assert.ok(Number(track.duration)>0);
 const decode=spawnSync('ffmpeg',['-v','error','-xerror','-i',path,'-map','0:a:0','-f','null','-'],{encoding:'utf8'});assert.equal(decode.status,0,path+' '+decode.stderr);
 console.log('PASS audio decode',path,Number(track.duration).toFixed(1)+'s');count++;
}
assert.equal(count,10);
const reviewedAudio={
 'audio-red-star.mp3':['1e8e59258f88ee79e17ccea37fdde1dadb6439d441fb0dbad2e2df2b91b8d6a9','69bdc2b683f2a6a9714e5a2b4a15ff03f44e5fe2'],
 'audio-glory.mp3':['ad9ab72f409f44b9686dbb39bfb144979e7cc993c741da95725078a2284c73ee','be4f41c670e36921b2f69387fdeee5f30cdd74f4'],
 'hero-rf-gold-star.mp3':['053d548cab90deaceaf67b2c277450c1b576fbbcef2299ffb25661444cf76cd6','65ca2ee4e14ca69d0aa722dd5408e9c37fc60765'],
 'audio-rf-hero-labour.mp3':['58f7def2ec36fee52fdf567f9a1db532f87a5485266ee302da9040c8f42659ae','790f36a6f3a48100fe8b7754b8f6cd1a697abaff'],
};
for(const [path,[reviewed,archive]] of Object.entries(reviewedAudio)){
 const bytes=fs.readFileSync(path),original=fs.readFileSync('assets/audio-archive/'+path);
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),reviewed,'reviewed version '+path);
 assert.equal(crypto.createHash('sha1').update('blob '+original.length+'\0').update(original).digest('hex'),archive,'unaltered original '+path);
}
console.log('PASS revised audio hashes and untouched original recordings');
{
 const path='models/ussr/kutuzov-relief-v2.glb',b=fs.readFileSync(path),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(n+28);
 const v=j.bufferViews[j.images[0].bufferView],data=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);
 assert.equal(b.readUInt32LE(8),b.length);
 assert.equal(j.images[0].mimeType,'image/jpeg');
 assert.equal(crypto.createHash('sha256').update(data).digest('hex'),'20c721d33e06b2d6daf2500af8e0e854b02624eadbcb2d2472017ba753705cb7');
 assert.deepEqual(data,fs.readFileSync('assets/award-reference/kutuzov-i-mmk.jpg'));
 assert(j.bufferViews.every(v=>v.byteOffset+v.byteLength<=bin.length));
 assert.equal(j.meshes[0].primitives.length,3);
 assert.equal(j.materials[1].name,'Schematic blank rear');
 console.log('PASS Kutuzov attributed photo, front relief and explicitly schematic rear');
}
