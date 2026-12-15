"use strict";
(()=>{
function foreground(data,w,h){
 const n=w*h, edge=[], seen=new Uint8Array(n), queue=new Int32Array(n);
 const rgba=i=>[data[i*4],data[i*4+1],data[i*4+2]];
 const distance=(a,b)=>Math.max(...a.map((v,k)=>Math.abs(v-b[k])));
 for(let x=0;x<w;x++)edge.push(x,(h-1)*w+x);for(let y=1;y<h-1;y++)edge.push(y*w,y*w+w-1);
 const palette=[];for(const i of edge){if(data[i*4+3]<32)continue;const c=rgba(i),p=palette.find(p=>distance(p.c,c)<=24);if(p)p.n++;else palette.push({c,n:1});}
 const colors=palette.sort((a,b)=>b.n-a.n).filter(p=>p.n>=Math.max(3,edge.length*.035)).slice(0,5).map(p=>p.c);
 const bg=i=>data[i*4+3]<48||colors.some(c=>distance(c,rgba(i))<=35);
 let head=0,tail=0;const push=i=>{if(!seen[i]&&bg(i)){seen[i]=1;queue[tail++]=i;}};edge.forEach(push);
 while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w);}
 const mask=new Uint8Array(n);for(let i=0;i<n;i++)mask[i]=!seen[i]&&data[i*4+3]>=48?1:0;
 const visited=new Uint8Array(n),groups=[];for(let i=0;i<n;i++){if(!mask[i]||visited[i])continue;head=0;tail=0;queue[tail++]=i;visited[i]=1;const add=j=>{if(mask[j]&&!visited[j]){visited[j]=1;queue[tail++]=j;}};while(head<tail){const j=queue[head++],x=j%w,y=Math.floor(j/w);if(x)add(j-1);if(x<w-1)add(j+1);if(y)add(j-w);if(y<h-1)add(j+w);}groups.push(Array.from(queue.subarray(0,tail)));}
 groups.sort((a,b)=>b.length-a.length);const threshold=Math.max(5,(groups[0]?.length||0)*.035);mask.fill(0);for(const g of groups)if(g.length>=threshold)for(const i of g)mask[i]=1;
 const count=mask.reduce((a,b)=>a+b,0);if(count<n*.025||count>n*.94)throw Error("Не удалось отделить награду от фона.");return mask;
}

function makeMesh(mask,w,h){
 const pos=[],normal=[],uv=[],front=[],metal=[];let minX=w,minY=h,maxX=0,maxY=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x+1);maxY=Math.max(maxY,y+1);}
 if(maxX<=minX||maxY<=minY)throw Error("Пустая геометрия");const scale=2/Math.max(maxX-minX,maxY-minY),cx=(minX+maxX)/2,cy=(minY+maxY)/2,depth=.055;
 const point=(x,y,z)=>[(x-cx)*scale,(cy-y)*scale,z];const quad=(corners,n,indices)=>{const k=pos.length/3;for(const [x,y,z] of corners){pos.push(...point(x,y,z));normal.push(...n);uv.push(x/w,y/h);}indices.push(k,k+1,k+2,k,k+2,k+3);};
 const is=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&mask[y*w+x];
 for(let y=0;y<h;y++){for(let x=0;x<w;){if(!is(x,y)){x++;continue;}const start=x;while(x<w&&is(x,y))x++;quad([[start,y,depth],[start,y+1,depth],[x,y+1,depth],[x,y,depth]],[0,0,1],front);quad([[start,y,-depth],[x,y,-depth],[x,y+1,-depth],[start,y+1,-depth]],[0,0,-1],metal);}
 for(let x=0;x<w;x++)if(is(x,y)){if(!is(x-1,y))quad([[x,y,-depth],[x,y+1,-depth],[x,y+1,depth],[x,y,depth]],[-1,0,0],metal);if(!is(x+1,y))quad([[x+1,y,depth],[x+1,y+1,depth],[x+1,y+1,-depth],[x+1,y,-depth]],[1,0,0],metal);if(!is(x,y-1))quad([[x,y,-depth],[x,y,depth],[x+1,y,depth],[x+1,y,-depth]],[0,1,0],metal);if(!is(x,y+1))quad([[x,y+1,depth],[x,y+1,-depth],[x+1,y+1,-depth],[x+1,y+1,depth]],[0,-1,0],metal);}}
 return {pos,normal,uv,front,metal};
}

function packGLB(mesh,png){
 const views=[],accessors=[],parts=[];let offset=0;
 function add(bytes,target){const a=new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength),length=(a.length+3)&~3,padded=new Uint8Array(length);padded.set(a);const v={buffer:0,byteOffset:offset,byteLength:a.length};if(target)v.target=target;views.push(v);parts.push(padded);offset+=length;return views.length-1;}
 function attr(values,type,arity,componentType,target){const a=componentType===5126?new Float32Array(values):new Uint32Array(values),acc={bufferView:add(a,target),componentType,count:a.length/arity,type};if(accessors.length===0){acc.min=[Infinity,Infinity,Infinity];acc.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++){const k=i%3;acc.min[k]=Math.min(acc.min[k],a[i]);acc.max[k]=Math.max(acc.max[k],a[i]);}}accessors.push(acc);return accessors.length-1;}
 const p=attr(mesh.pos,"VEC3",3,5126,34962),n=attr(mesh.normal,"VEC3",3,5126,34962),u=attr(mesh.uv,"VEC2",2,5126,34962),f=attr(mesh.front,"SCALAR",1,5125,34963),m=attr(mesh.metal,"SCALAR",1,5125,34963),img=add(new Uint8Array(png));
 const gltf={asset:{version:"2.0",generator:"Chronos photo relief"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:p,NORMAL:n,TEXCOORD_0:u},indices:f,material:0},{attributes:{POSITION:p,NORMAL:n,TEXCOORD_0:u},indices:m,material:1}]}],materials:[{name:"Original photograph",pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1},extensions:{KHR_materials_unlit:{}}},{name:"Illustrative edge and reverse",pbrMetallicRoughness:{baseColorFactor:[.49,.46,.39,1],metallicFactor:.65,roughnessFactor:.48}}],extensionsUsed:["KHR_materials_unlit"],textures:[{source:0}],images:[{bufferView:img,mimeType:"image/png"}],buffers:[{byteLength:offset}],bufferViews:views,accessors};
 const json=Uint8Array.from(JSON.stringify(gltf),c=>c.charCodeAt(0)),jl=(json.length+3)&~3,total=12+8+jl+8+offset,out=new Uint8Array(total),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jl);out.set(json,20);let at=20+jl;dv.setUint32(at,offset,true);dv.setUint32(at+4,0x004e4942,true);at+=8;for(const part of parts){out.set(part,at);at+=part.length;}return out;
}

async function fromPhoto(src){
 const image=new Image();image.decoding="async";image.src=src;await image.decode();
 const ratio=Math.min(1,384/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
 const grid=document.createElement("canvas"),scale=112/Math.max(canvas.width,canvas.height);grid.width=Math.max(1,Math.round(canvas.width*scale));grid.height=Math.max(1,Math.round(canvas.height*scale));const ctx=grid.getContext("2d",{willReadFrequently:true});ctx.drawImage(canvas,0,0,grid.width,grid.height);
 const pixels=ctx.getImageData(0,0,grid.width,grid.height),mask=foreground(pixels.data,grid.width,grid.height),mesh=makeMesh(mask,grid.width,grid.height);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Ошибка текстуры")),"image/png"));return new Blob([packGLB(mesh,await blob.arrayBuffer())],{type:"model/gltf-binary"});
}
window.MuseumRelief=Object.freeze({fromPhoto});
})();
