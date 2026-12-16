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
  // Museum service-jacket revision: tailored profile and readable garment details.
  // Keep award source meshes unchanged; adjust only the demonstration garment.
  function correctJacketFront(model) {
    const {g,bin}=model;
    const palette={
      "Wool dark olive":[.044,.066,.037,1],
      "Collar and lapels":[.055,.078,.043,1],
      "Seams and pockets":[.033,.048,.027,1],
      "Wool highlights":[.063,.087,.044,1],
      "Antique brass":[.62,.42,.15,1],
      "Ivory shirt":[.86,.85,.79,1],
      "Tie":[.016,.027,.014,1],
      "Mannequin":[.115,.098,.081,1]
    };
    for(const m of g.materials||[]){
      if(palette[m.name])m.pbrMetallicRoughness.baseColorFactor=palette[m.name];
      if(m.name==="Antique brass"){m.pbrMetallicRoughness.metallicFactor=.48;m.pbrMetallicRoughness.roughnessFactor=.48;}
    }
    const view=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
    const moved=new Set();
    const bump=(y,c,w)=>Math.exp(-Math.pow((y-c)/w,2));
    const profile=[[.03,.115],[.1,.12],[.2,.122],[.3,.127],[.39,.135],[.47,.139],[.53,.13],[.58,.103],[.615,.074],[.645,.049]];
    function front(y){
      for(let i=1;i<profile.length;i++)if(y<=profile[i][0]){
        const [y0,z0]=profile[i-1],[y1,z1]=profile[i];return z0+(z1-z0)*Math.max(0,(y-y0)/(y1-y0));
      }return .049;
    }
    for(const mesh of g.meshes||[])for(const p of mesh.primitives||[]){
      const name=g.materials?.[p.material]?.name,index=p.attributes.POSITION;
      if(moved.has(index))continue;
      const a=g.accessors[index],v=g.bufferViews[a.bufferView];
      if(a.componentType!==5126||a.type!=="VEC3"||a.sparse)throw Error("Unexpected jacket geometry");
      const stride=v.byteStride||12,base=(v.byteOffset||0)+(a.byteOffset||0);
      const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<a.count;i++){
        const off=base+i*stride;
        let x=view.getFloat32(off,true),y=view.getFloat32(off+4,true),z=view.getFloat32(off+8,true);
        if(name==="Ivory shirt")z+=.022;
        if(name==="Tie")z+=.027;
        if(name==="Antique brass"&&Math.abs(x)<.012&&y>.09&&y<.43&&z>.07){
          // Move each centre button forward as a unit, preserving its relief.
          const center=[.10,.17,.245,.315,.385].reduce((a,b)=>Math.abs(b-y)<Math.abs(a-y)?b:a);
          z+=Math.max(.011,front(center)-.106+.013);
        }
        if(name==="Wool highlights"&&z>.09)z+=.004;
        if(name!=="Mannequin"&&name!=="Display stand"){
          const side=Math.min(1,Math.max(0,(Math.abs(x)-.10)/.12));
          // Broader structured shoulders, straighter sleeves, fitted waist.
          const gain=1+.075*bump(y,.568,.072)*side-.065*bump(y,.29,.15)-.035*bump(y,.09,.13)*side;
          x*=gain;
          y+=.018*bump(y,.57,.055)*side;
        }
        const pt=[x,y,z];
        for(let k=0;k<3;k++){view.setFloat32(off+k*4,pt[k],true);lo[k]=Math.min(lo[k],pt[k]);hi[k]=Math.max(hi[k],pt[k]);}
      }
      a.min=lo;a.max=hi;moved.add(index);
    }
    return model;
  }
  let jacketPromise;
  function getJacket() {
    if(!jacketPromise) jacketPromise=load(jacketURL).then(correctJacketFront).catch(e=>{jacketPromise=null;throw e;});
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
    const node=a.nodes.push({name:"Selected award",children:roots.map(i=>i+offsets.nodes),scale:[scale,scale,scale],translation:[.142-(lo[0]+hi[0])*scale/2,placement.top-hi[1]*scale,.150-lo[2]*scale]})-1;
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
    panel.innerHTML='<model-viewer data-uniform-viewer alt="Объёмный демонстрационный китель с выбранной наградой" camera-controls touch-action="pan-y" camera-orbit="0deg 85deg 115%" camera-target="0m 0.32m 0m" field-of-view="30deg" shadow-intensity="1" interaction-prompt="none" style="width:100%;height:400px;max-height:62vh;background:radial-gradient(ellipse,#38332a,#171719);border-radius:14px"></model-viewer><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button type="button" class="btn ghost" data-uniform-reset>Сбросить вид</button><button type="button" class="btn ghost" data-uniform-closeup>Приблизить награду</button></div><span class="zoom-hint" data-uniform-status role="status" aria-live="polite">Загрузка кителя…</span><p class="zoom-hint">Условный музейный китель без знаков звания. Положение и масштаб одной награды ориентировочные; не руководство по ношению формы.</p>';
    root.append(panel);
    const viewer=panel.querySelector("[data-uniform-viewer]"),status=panel.querySelector("[data-uniform-status]");
    let url=null,pending=false,disposed=false;
    const closeup=panel.querySelector("[data-uniform-closeup]"),reset=panel.querySelector("[data-uniform-reset]");
    closeup.disabled=true;reset.disabled=true;
    function setView(detail){
      viewer.cameraTarget=detail?("0.142m "+(placement.top-placement.height/2)+"m 0.15m"):"0m 0.32m 0m";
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
