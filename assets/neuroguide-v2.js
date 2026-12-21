/* Visual state only; the museum's existing guide owns voices, routes and answers. */
(()=>{
  const panel=document.getElementById("guide"),log=document.getElementById("gLog");
  if(!panel||!log||panel.querySelector(".g-portrait-stage"))return;
  const stage=document.createElement("div");
  stage.className="g-portrait-stage";
  stage.innerHTML='<div class="g-portrait"><div class="g-portrait-art"><img src="assets/neuroguide-robot.webp" alt="Робот-экскурсовод в пилотке с планшетом"><canvas class="g-hand-motion" hidden aria-hidden="true"></canvas><i class="g-eye left" aria-hidden="true"></i><i class="g-eye right" aria-hidden="true"></i></div><i class="g-portrait-glow" aria-hidden="true"></i></div><div class="g-portrait-info"><strong class="g-robot-status" role="status"></strong><p>Виртуальный экскурсовод</p><div class="g-wave" aria-hidden="true">'+Array.from({length:13},(_,i)=>'<i style="--i:'+i+'"></i>').join("")+'</div></div>';
  panel.insertBefore(stage,panel.querySelector(".g-modes"));
  const labels={idle:"Готов к вопросам",greet:"Добро пожаловать!",thinking:"Готовлю ответ…",speaking:"Рассказываю…",listening:"Слушаю вас…"};
  const status=stage.querySelector(".g-robot-status");
  const voices={speech:"idle",recorded:"idle"};
  let greeting=false,greetTimer=null,hasOpened=false;
  // A local, feathered image deformation animates the free wrist independently.
  // The original photograph and eye overlays remain exactly stationary elsewhere.
  const portrait=stage.querySelector(".g-portrait-art img");
  const hand=stage.querySelector(".g-hand-motion");
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  let waveFrame=0,waveToken=0;
  function stopWave(){
    ++waveToken;cancelAnimationFrame(waveFrame);hand.hidden=true;
  }
  function wave(){
    stopWave();
    if(reduced.matches)return;
    const token=waveToken;
    function start(){
      if(token!==waveToken||panel.hidden||reduced.matches||!portrait.naturalWidth)return;
      try{
        const w=480,h=320;
        hand.width=w;hand.height=h;
        const ctx=hand.getContext("2d",{willReadFrequently:true});
        ctx.drawImage(portrait,0,0,w,h);
        const original=ctx.getImageData(0,0,w,h).data;
        // Region: only the outstretched hand and the wrist, on the viewer's right.
        const x0=322,y0=150,rw=128,rh=118;
        const patch=ctx.createImageData(rw,rh),out=patch.data;
        const offsets=new Float32Array(rw*rh);
        const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
        const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
        for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
          const px=x+x0,py=y+y0;
          const d=Math.hypot((px-394)/67,(py-210)/68);
          offsets[y*rw+x]=smooth((1-d)/.42)*smooth((px-344)/29)*smooth((259-py)/32)*smooth(x/12)*smooth((rw-1-x)/12)*smooth(y/12)*smooth((rh-1-y)/12);
        }
        hand.hidden=false;
        const began=performance.now();
        function draw(now){
          if(token!==waveToken||panel.hidden||reduced.matches){hand.hidden=true;return;}
          const t=(now-began)/2250;
          if(t>=1){hand.hidden=true;return;}
          // Raise, wave twice, return. Inverse rotation around the wrist.
          const envelope=smooth(t/.17)*smooth((1-t)/.19);
          const a=envelope*(-.18-.34*Math.cos(4*Math.PI*(t-.16)));
          for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
            const n=y*rw+x,i=n*4,px=x+x0,py=y+y0;
            const theta=a*offsets[n],dx=px-361,dy=py-230;
            const c=Math.cos(theta),s=Math.sin(theta);
            const sx=clamp(361+dx*c-dy*s,0,w-1.001),sy=clamp(230+dx*s+dy*c,0,h-1.001);
            const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,j=(iy*w+ix)*4;
            for(let k=0;k<3;k++)out[i+k]=(original[j+k]*(1-fx)+original[j+4+k]*fx)*(1-fy)+(original[j+w*4+k]*(1-fx)+original[j+w*4+4+k]*fx)*fy;
            out[i+3]=255;
          }
          ctx.putImageData(patch,x0,y0);
          waveFrame=requestAnimationFrame(draw);
        }
        waveFrame=requestAnimationFrame(draw);
      }catch(e){hand.hidden=true;}
    }
    if(portrait.complete)start();
    else portrait.addEventListener("load",start,{once:true});
  }
  reduced.addEventListener?.("change",()=>{if(reduced.matches)stopWave();});
  function render(){
    const voice=Object.values(voices).includes("speaking")?"speaking":Object.values(voices).includes("thinking")?"thinking":"idle";
    const next=panel.hidden?"idle":document.getElementById("gMic")?.classList.contains("rec")?"listening":voice!=="idle"?voice:log.querySelector(".g-typing")?"thinking":greeting?"greet":"idle";
    if(panel.dataset.robotState!==next){panel.dataset.robotState=next;status.textContent=labels[next];}
  }
  function onVisibility(){
    clearTimeout(greetTimer);greeting=!panel.hidden;
    if(panel.hidden){voices.speech=voices.recorded="idle";stopWave();}
    else {
      wave();
      window.museumGuideWarmVoice?.();
      if(!hasOpened){hasOpened=true;log.scrollTop=0;}
      greetTimer=setTimeout(()=>{greeting=false;render();},2250);
    }
    render();
  }
  window.addEventListener("museum-guide-voice",e=>{
    const {source,state}=e.detail||{};
    if(Object.hasOwn(voices,source)&&Object.hasOwn(labels,state)){voices[source]=state;render();}
  });
  new MutationObserver(onVisibility).observe(panel,{attributes:true,attributeFilter:["hidden"]});
  const routeImages={empire:"imp-andrew.jpg",ussr:"lenin.jpg",ww2:"victory.jpg",rf:"rf-hero.jpg",civil:"labour-banner.jpg",models:"red-star.jpg"};
  function decorateRoutes(){
    for(const button of log.querySelectorAll("button[data-route]")){
      const src=routeImages[button.dataset.route];
      if(!src||button.querySelector("img"))continue;
      const img=document.createElement("img");img.src=src;img.alt="";img.loading="lazy";
      button.classList.add("g-route-card");button.prepend(img);
    }
    render();
  }
  new MutationObserver(decorateRoutes).observe(log,{childList:true,subtree:true});
  const mic=document.getElementById("gMic");
  if(mic)new MutationObserver(render).observe(mic,{attributes:true,attributeFilter:["class"]});
  render();
})();
