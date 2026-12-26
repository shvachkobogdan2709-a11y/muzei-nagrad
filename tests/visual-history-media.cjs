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
