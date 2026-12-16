/* Atlas: single-award 3D jacket demonstration. No additional rendering library. */
(() => {
  "use strict";
  const config = Object.freeze({
    "rf-hero": {top:.565,height:.057}, "rf-hero-labour": {top:.565,height:.062},
    "rf-suvorov-medal": {top:.505,height:.088}, "rf-otvaga": {top:.505,height:.088},
    "rf-pushkin": {top:.505,height:.088}, "rf-luka": {top:.505,height:.088},
    "rf-nevsky": {top:.505,height:.093}, "rf-honour": {top:.505,height:.093},
    "rf-friendship": {top:.505,height:.093}, "rf-pirogov": {top:.505,height:.093},
    "rf-george-cross": {top:.505,height:.088}, "rf-courage": {top:.505,height:.093},
    "rf-rescue": {top:.505,height:.088}, "rf-defender": {top:.505,height:.088},
    "rf-bravery": {top:.505,height:.088}
  });
  const jacketURL = new URL("models/uniform/neutral-jacket-v1.glb", document.baseURI).href;
  const align4 = n => (n+3)&~3;
  function parse(bytes, url) {
    const d = new DataView(bytes);
    if(bytes.byteLength<28 || d.getUint32(0,true)!==0x46546c67 || d.getUint32(4,true)!==2 || d.getUint32(8,true)!==bytes.byteLength) throw Error("Invalid GLB");
    const n=d.getUint32(12,true), b=20+n;
    if(d.getUint32(16,true)!==0x4e4f534a || b+8>bytes.byteLength || d.getUint32(b+4,true)!==0x004e4942) throw Error("Invalid GLB chunks");
    const size=d.getUint32(b,true);
    if(b+8+size!==bytes.byteLength) throw Error("Invalid binary chunk");
    const g=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
    if(g.buffers?.length!==1 || g.buffers[0].uri || g.buffers[0].byteLength>size || g.extensionsUsed?.length || g.extensionsRequired?.length || g.animations?.length || g.skins?.length) throw Error("Unsupported model features");
    return {g,bin:new Uint8Array(bytes,b+8,size),url};
  }
  async function load(url) {
    const response=await fetch(url);
    if(!response.ok) throw Error("Model HTTP "+response.status);
    return parse(await response.arrayBuffer(),response.url||url);
  }
  // Parade tunic reconstruction from the supplied front, back and three-quarter photographs.
  // Stylized museum model: no inferred rank, branch insignia or exact tailoring certification.
  function buildParadeJacket() {
    const materials=[],primitives=[],accessors=[],bufferViews=[],chunks=[];
    let byteLength=0;
    const mat=(name,color,metallicFactor=0,roughnessFactor=.88)=>{
      materials.push({name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor,roughnessFactor}});
      return materials.length-1;
    };
    const wool=mat("Blue green parade wool",[.025,.087,.111]);
    const edge=mat("Wool seam",[.017,.057,.073]);
    const flap=mat("Pocket and stand collar wool",[.029,.095,.12]);
    const red=mat("Burgundy piping",[.26,.025,.039]);
    const gold=mat("Gold buttons and shoulder boards",[.72,.47,.12],.55,.46);
    const goldTrim=mat("Gold braid",[.88,.65,.25],.4,.62);
    const dark=mat("Interior and display support",[.014,.018,.02]);
    function pack(data,target){
      const offset=align4(byteLength),bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
      const ix=bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;
      chunks.push({offset,bytes});byteLength=offset+bytes.length;return ix;
    }
    function mesh(pos,idx,material){
      const normals=new Float32Array(pos.length),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<pos.length;i+=3)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],pos[i+k]);hi[k]=Math.max(hi[k],pos[i+k]);}
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        const u=[pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],v=[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]];
        const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        for(const j of [a,b,c])for(let k=0;k<3;k++)normals[j+k]+=n[k];
      }
      for(let i=0;i<normals.length;i+=3){const n=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;for(let k=0;k<3;k++)normals[i+k]/=n;}
      const p=accessors.push({bufferView:pack(new Float32Array(pos),34962),componentType:5126,count:pos.length/3,type:"VEC3",min:lo,max:hi})-1;
      const n=accessors.push({bufferView:pack(normals,34962),componentType:5126,count:pos.length/3,type:"VEC3"})-1;
      const ind=accessors.push({bufferView:pack(new Uint16Array(idx),34963),componentType:5123,count:idx.length,type:"SCALAR"})-1;
      primitives.push({attributes:{POSITION:p,NORMAL:n},indices:ind,material});
    }
    // Rings: [height, centre X, centre Z, half width, half depth].
    function rings(rows,material,power=1,segments=64,caps=true){
      const pos=[],idx=[],sp=(v)=>Math.sign(v)*Math.pow(Math.abs(v),power);
      for(const [y,x,z,w,d] of rows)for(let i=0;i<segments;i++){
        const t=i*2*Math.PI/segments;
        pos.push(x+w*sp(Math.cos(t)),y,z+d*sp(Math.sin(t)));
      }
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){
        const a=j*segments+i,b=j*segments+(i+1)%segments,c=a+segments,d=b+segments;
        idx.push(a,c,b,b,c,d);
      }
      if(caps){
        const bot=pos.length/3;pos.push(rows[0][1],rows[0][0],rows[0][2]);
        const end=rows.length-1,top=pos.length/3;pos.push(rows[end][1],rows[end][0],rows[end][2]);
        for(let i=0;i<segments;i++){const j=(i+1)%segments;idx.push(bot,i,j,top,end*segments+j,end*segments+i);}
      }
      mesh(pos,idx,material);
    }
    const body=[
      [-.015,0,-.010,.179,.089],[.015,0,-.010,.179,.090],
      [.08,0,-.011,.177,.091],[.145,0,-.012,.169,.088],
      [.205,0,-.014,.156,.084],[.255,0,-.015,.149,.083],
      [.295,0,-.014,.150,.085],[.34,0,-.012,.160,.091],
      [.395,0,-.008,.173,.100],[.45,0,-.005,.185,.106],
      [.50,0,-.004,.195,.107],[.545,0,-.006,.200,.101],
      [.575,0,-.009,.196,.087],[.594,0,-.012,.177,.073],
      [.610,0,-.014,.140,.063],[.626,0,-.012,.101,.054],
      [.637,0,-.010,.073,.051],[.646,0,-.010,.058,.047]
    ];
    rings(body,wool,.79,80);
    function surface(y,x=0){
      let i=1;while(i<body.length-1&&body[i][0]<y)i++;
      const a=body[i-1],b=body[i],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));
      const w=a[3]+(b[3]-a[3])*t,d=a[4]+(b[4]-a[4])*t,z=a[2]+(b[2]-a[2])*t;
      return z+d*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x)/w),2/.79)),.79/2);
    }
    // Slightly outward sleeves with shoulder caps and narrow cuff bands.
    for(const s of [-1,1]){
      const arm=[[.015,s*.242,-.010,.041,.046],[.045,s*.241,-.011,.042,.047],
        [.095,s*.238,-.012,.043,.049],[.16,s*.233,-.012,.044,.051],
        [.225,s*.226,-.012,.045,.053],[.29,s*.220,-.010,.046,.054],
        [.35,s*.216,-.008,.048,.057],[.405,s*.213,-.008,.052,.061],
        [.46,s*.211,-.009,.055,.065],[.51,s*.207,-.011,.059,.067],
        [.545,s*.203,-.012,.058,.064],[.573,s*.193,-.012,.048,.053],
        [.592,s*.179,-.014,.032,.038],[.605,s*.163,-.015,.014,.021]];
      rings(arm,wool,.86,48);
      rings([[.015,s*.242,-.010,.042,.047],[.045,s*.241,-.011,.043,.048],[.095,s*.238,-.012,.044,.050]],flap,.86,48);
      rings([[.092,s*.238,-.012,.0445,.0505],[.095,s*.238,-.012,.0445,.0505]],red,.86,48,false);
    }
    // High stand collar, dark inner opening, red edge at the top.
    rings([[.621,0,-.010,.066,.059],[.650,0,-.010,.061,.055],[.688,0,-.010,.057,.051]],flap,.85,64,false);
    rings([[.680,0,-.010,.054,.048],[.690,0,-.010,.057,.051]],red,.85,64,false);
    rings([[.637,0,-.010,.047,.041],[.686,0,-.010,.052,.045]],dark,.9,64);
    // Closed front seam and narrow red piping. Use continuous geometry rather than a texture.
    function frontRibbon(x,y0,y1,width,depth,material){
      const pos=[],idx=[],steps=80;
      for(let i=0;i<=steps;i++){
        const y=y0+(y1-y0)*i/steps;
        for(const dx of [-width/2,width/2])pos.push(x+dx,y,surface(y,x+dx)+depth);
        if(i){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
      }mesh(pos,idx,material);
    }
    frontRibbon(-.009,-.014,.643,.0025,.0017,red);
    // Six brass buttons with convex faces and a narrow rim.
    function button(x,y,z,r){
      const pos=[x,y,z+.006],idx=[],N=40;
      for(const [rr,zz] of [[r*.68,z+.005],[r,z+.0015],[r,z-.001]]){
        for(let i=0;i<N;i++){const t=2*Math.PI*i/N;pos.push(x+rr*Math.cos(t),y+rr*Math.sin(t),zz);}
      }
      for(let i=0;i<N;i++){const j=(i+1)%N;idx.push(0,1+i,1+j);
        for(let k=0;k<2;k++){const a=1+k*N+i,b=1+k*N+j,c=a+N,d=b+N;idx.push(a,c,b,b,c,d);}}
      mesh(pos,idx,gold);
    }
    for(const y of [.205,.285,.365,.445,.525,.605])button(.014,y,surface(y,.014)+.003,.0095);
    // Conform the complete pocket surface to the curved tunic, not just its corners.
    function fittedPatch(outline,zAt,material,segments=8){
      const center=outline.reduce((v,p)=>[v[0]+p[0]/outline.length,v[1]+p[1]/outline.length],[0,0]);
      const pos=[],idx=[];
      for(let k=0;k<outline.length;k++){
        const a=outline[k],b=outline[(k+1)%outline.length],rows=[];
        for(let i=0;i<=segments;i++){
          const row=[];for(let j=0;j<=segments-i;j++){
            const u=i/segments,v=j/segments;
            const x=center[0]+u*(a[0]-center[0])+v*(b[0]-center[0]);
            const y=center[1]+u*(a[1]-center[1])+v*(b[1]-center[1]);
            row.push(pos.length/3);pos.push(x,y,zAt(x,y));
          }rows.push(row);
        }
        for(let i=0;i<segments;i++)for(let j=0;j<segments-i;j++){
          idx.push(rows[i][j],rows[i+1][j],rows[i][j+1]);
          if(j<segments-i-1)idx.push(rows[i+1][j],rows[i+1][j+1],rows[i][j+1]);
        }
      }
      // Orient every triangle toward the viewer (+Z) for consistent cloth shading.
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        if((pos[b]-pos[a])*(pos[c+1]-pos[a+1])-(pos[b+1]-pos[a+1])*(pos[c]-pos[a])<0)
          [idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
      }
      mesh(pos,idx,material);
    }
    for(const s of [-1,1]){
      const x0=s*.108,y0=.195;
      const shape=[[-.039,.028],[.039,.028],[.037,-.018],[.026,-.024],[-.026,-.024],[-.037,-.018]];
      const outline=shape.map(([x,y])=>[x0+x,y0+y]);
      fittedPatch(shape.map(([x,y])=>[x0+x*1.04,y0+y*1.05]),(x,y)=>surface(y,x)+.0018,edge);
      fittedPatch(outline,(x,y)=>surface(y,x)+.0045,flap);
    }
    // Blank gold shoulder boards on the sloped shoulder surfaces (no rank stars).
    function board(s){
      const pts=[[s*.071,.641,-.029],[s*.160,.611,-.032],[s*.187,.586,-.020],[s*.187,.586,.020],[s*.160,.611,.032],[s*.071,.641,.026]];
      const pos=[],idx=[],N=pts.length;
      for(const h of [0,.007])for(const [x,y,z] of pts)pos.push(x,y+h,z);
      for(let i=1;i<N-1;i++)idx.push(N,N+i,N+i+1);
      for(let i=0;i<N;i++){const j=(i+1)%N;idx.push(i,j,N+i,j,N+j,N+i);}
      mesh(pos,idx,gold);
      // Narrow raised edging on the two long sides.
      for(const side of [0,1]){
        const a=pts[side?5:0],b=pts[side?4:1],p=[];
        for(const v of [a,b]){p.push(v[0],v[1]+.008,v[2]-.002,v[0],v[1]+.008,v[2]+.002);}
        mesh(p,[0,1,2,1,3,2],goldTrim);
      }
    }
    board(-1);board(1);
    // Collar tabs follow the actual stand collar surface, eliminating clipping.
    function collarFront(x,y){
      const t=Math.max(0,Math.min(1,(y-.650)/.038));
      const w=.061-.004*t,depth=.055-.004*t;
      return -.010+depth*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x)/w),2/.85)),.85/2);
    }
    for(const s of [-1,1]){
      const outline=[[s*.017,.674],[s*.039,.678],[s*.043,.652],[s*.024,.649]];
      fittedPatch(outline,(x,y)=>collarFront(x,y)+.0028,goldTrim);
    }
    // Discreet museum support, rather than a human head or trousers.
    rings([[-.075,0,0,.135,.093],[-.065,0,0,.135,.093],[-.057,0,0,.12,.08]],dark,1,64);
    rings([[-.057,0,0,.028,.028],[.015,0,0,.028,.028]],dark,1,40);
    const bin=new Uint8Array(align4(byteLength));for(const c of chunks)bin.set(c.bytes,c.offset);
    const g={asset:{version:"2.0",generator:"Atlas reference parade tunic"},scene:0,scenes:[{nodes:[0]}],
      nodes:[{name:"Parade tunic",mesh:0}],meshes:[{primitives}],materials,accessors,bufferViews,buffers:[{byteLength:bin.length}]};
    return {g,bin,url:jacketURL,surface};
  }
  let jacketPromise;
  function getJacket() {
    if(!jacketPromise) jacketPromise=Promise.resolve().then(buildParadeJacket).catch(e=>{jacketPromise=null;throw e;});
    return jacketPromise;
  }
  function positionBounds(g) {
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    // Current supported award files use identity node transforms and static meshes.
    for(const n of g.nodes||[]) if(n.matrix||n.rotation||n.translation||n.scale) throw Error("Unsupported award transform");
    for(const m of g.meshes||[]) for(const p of m.primitives||[]) {
      const a=g.accessors[p.attributes.POSITION];
      if(!a?.min || !a?.max) throw Error("Missing geometry bounds");
      for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],a.min[i]);hi[i]=Math.max(hi[i],a.max[i]);}
    }
    if(!lo.every(Number.isFinite)||!hi.every(Number.isFinite)||hi[1]<=lo[1])throw Error("Invalid award dimensions");
    return {lo,hi};
  }
  function compose(jacket, award, placement) {
    const a=JSON.parse(JSON.stringify(jacket.g)), b=JSON.parse(JSON.stringify(award.g));
    const keys=["bufferViews","accessors","images","samplers","textures","materials","meshes","nodes"];
    const offsets={};for(const k of keys){a[k] ||= [];offsets[k]=a[k].length;}
    const binaryOffset=align4(jacket.bin.length),binaryLength=align4(binaryOffset+award.bin.length);
    const bin=new Uint8Array(binaryLength);bin.set(jacket.bin,0);bin.set(award.bin,binaryOffset);
    for(const v of b.bufferViews||[]){v.buffer=0;v.byteOffset=(v.byteOffset||0)+binaryOffset;}
    for(const v of b.accessors||[]){
      if(v.bufferView!==undefined)v.bufferView+=offsets.bufferViews;
      if(v.sparse){v.sparse.indices.bufferView+=offsets.bufferViews;v.sparse.values.bufferView+=offsets.bufferViews;}
    }
    for(const v of b.images||[]){
      if(v.bufferView!==undefined)v.bufferView+=offsets.bufferViews;
      if(v.uri)v.uri=new URL(v.uri,award.url).href;
    }
    for(const v of b.textures||[]){
      if(v.source!==undefined)v.source+=offsets.images;
      if(v.sampler!==undefined)v.sampler+=offsets.samplers;
    }
    for(const v of b.materials||[]){
      for(const t of [v.normalTexture,v.occlusionTexture,v.emissiveTexture,v.pbrMetallicRoughness?.baseColorTexture,v.pbrMetallicRoughness?.metallicRoughnessTexture])if(t)t.index+=offsets.textures;
    }
    for(const m of b.meshes||[])for(const p of m.primitives||[]){
      for(const k in p.attributes)p.attributes[k]+=offsets.accessors;
      if(p.indices!==undefined)p.indices+=offsets.accessors;
      if(p.material!==undefined)p.material+=offsets.materials;
      if(p.targets)for(const t of p.targets)for(const k in t)t[k]+=offsets.accessors;
    }
    for(const n of b.nodes||[]){
      if(n.mesh!==undefined)n.mesh+=offsets.meshes;
      if(n.children)n.children=n.children.map(i=>i+offsets.nodes);
    }
    const {lo,hi}=positionBounds(award.g);
    const scale=Math.min(placement.height/(hi[1]-lo[1]),.065/Math.max(1e-6,hi[0]-lo[0]));
    for(const k of keys)a[k].push(...(b[k]||[]));
    const roots=b.scenes?.[b.scene??0]?.nodes;
    if(!roots?.length)throw Error("Missing award scene");
    const chestX=.108;
    // Place the model near the actual revised chest, not at the former fixed depth.
    const bottom=placement.top-(hi[1]-lo[1])*scale;
    let chestZ=-Infinity;
    for(let i=0;i<=12;i++)for(const dx of [-.5,0,.5]){
      chestZ=Math.max(chestZ,jacket.surface(bottom+(placement.top-bottom)*i/12,chestX+dx*(hi[0]-lo[0])*scale));
    }
    const node=a.nodes.push({name:"Selected award",children:roots.map(i=>i+offsets.nodes),scale:[scale,scale,scale],translation:[chestX-(lo[0]+hi[0])*scale/2,placement.top-hi[1]*scale,chestZ+.002-lo[2]*scale]})-1;
    a.scenes[a.scene??0].nodes.push(node);a.buffers=[{byteLength:bin.length}];
    a.asset={version:"2.0",generator:"Atlas museum jacket demo"};
    for(const k of keys)if(!a[k].length)delete a[k];
    const raw=new TextEncoder().encode(JSON.stringify(a)),jlen=align4(raw.length);
    const out=new Uint8Array(12+8+jlen+8+bin.length),d=new DataView(out.buffer);
    d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,out.length,true);
    d.setUint32(12,jlen,true);d.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jlen);out.set(raw,20);
    const o=20+jlen;d.setUint32(o,bin.length,true);d.setUint32(o+4,0x004e4942,true);out.set(bin,o+8);
    return new Blob([out],{type:"model/gltf-binary"});
  }
  function attach(root) {
    const id=root.dataset.awardId,placement=config[id];
    if(!placement||root.querySelector("[data-uniform-mode]"))return;
    const photo=root.querySelector("[data-suv-photo]"),original=root.querySelector("[data-suv-panel]"),modeButtons=[...root.querySelectorAll("[data-suv-mode]")];
    const button=document.createElement("button");button.type="button";button.className="btn ghost";button.dataset.uniformMode="";button.setAttribute("aria-pressed","false");button.textContent="На кителе";
    const bar=modeButtons[0].parentElement;bar.style.flexWrap="wrap";bar.append(button);
    const panel=document.createElement("div");panel.hidden=true;panel.dataset.uniformPanel="";
    panel.innerHTML='<model-viewer data-uniform-viewer alt="Объёмный демонстрационный китель с выбранной наградой" camera-controls touch-action="pan-y" camera-orbit="0deg 85deg 115%" camera-target="0m 0.32m 0m" field-of-view="30deg" shadow-intensity="1" interaction-prompt="none" style="width:100%;height:400px;max-height:62vh;background:radial-gradient(ellipse,#38332a,#171719);border-radius:14px"></model-viewer><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button type="button" class="btn ghost" data-uniform-reset>Сбросить вид</button><button type="button" class="btn ghost" data-uniform-closeup>Приблизить награду</button></div><span class="zoom-hint" data-uniform-status role="status" aria-live="polite">Загрузка кителя…</span><p class="zoom-hint">Музейная реконструкция парадного кителя по фотографии, без обозначения звания. Положение и масштаб одной награды ориентировочные; не руководство по ношению формы.</p>';
    root.append(panel);
    const viewer=panel.querySelector("[data-uniform-viewer]"),status=panel.querySelector("[data-uniform-status]");
    let url=null,pending=false,disposed=false;
    const closeup=panel.querySelector("[data-uniform-closeup]"),reset=panel.querySelector("[data-uniform-reset]");
    closeup.disabled=true;reset.disabled=true;
    function setView(detail){
      viewer.cameraTarget=detail?("0.108m "+(placement.top-placement.height/2)+"m 0.10m"):"0m 0.32m 0m";
      viewer.cameraOrbit=detail?"0deg 85deg 65%":"0deg 85deg 115%";
      viewer.fieldOfView=detail?"18deg":"30deg";viewer.jumpCameraToGoal?.();
    }
    reset.addEventListener("click",()=>setView(false));closeup.addEventListener("click",()=>setView(true));
    viewer.addEventListener("load",()=>{status.textContent="Вращайте китель пальцем или мышью; масштаб — щипком или колесом.";closeup.disabled=false;reset.disabled=false;});
    viewer.addEventListener("error",()=>{status.textContent="Не удалось отобразить китель. Вернитесь к фото или 3D-модели награды.";closeup.disabled=true;reset.disabled=true;if(url){URL.revokeObjectURL(url);url=null;}viewer.removeAttribute("src");});
    modeButtons.forEach(b=>b.addEventListener("click",()=>{panel.hidden=true;button.setAttribute("aria-pressed","false");}));
    button.addEventListener("click",async()=>{
      photo.hidden=true;original.hidden=true;panel.hidden=false;
      modeButtons.forEach(b=>b.setAttribute("aria-pressed","false"));button.setAttribute("aria-pressed","true");
      if(url||pending)return;
      pending=true;status.textContent="Загрузка кителя и награды…";
      try{
        const [j,a]=await Promise.all([getJacket(),load(new URL(root.dataset.modelSrc,document.baseURI).href)]);
        const blob=compose(j,a,placement);if(disposed||!root.isConnected)return;
        url=URL.createObjectURL(blob);viewer.setAttribute("src",url);
      }catch(e){if(!disposed)status.textContent="Не удалось загрузить китель. Нажмите «На кителе» для повтора.";console.warn("Atlas uniform",e);}
      finally{pending=false;}
    });
    const observer=new MutationObserver(()=>{if(!root.isConnected){disposed=true;if(url)URL.revokeObjectURL(url);observer.disconnect();}});
    observer.observe(document.body,{childList:true,subtree:true});
  }
  window.AtlasUniform=Object.freeze({attach, supported:Object.freeze(Object.keys(config))});
})();
