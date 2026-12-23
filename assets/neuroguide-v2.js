/* Visual state only; the museum's existing guide owns voices, routes and answers. */
(()=>{
  const panel=document.getElementById("guide"),log=document.getElementById("gLog");
  if(!panel||!log||panel.querySelector(".g-portrait-stage"))return;
  const stage=document.createElement("div");
  stage.className="g-portrait-stage";
  stage.innerHTML='<div class="g-portrait"><div class="g-portrait-art"><img src="assets/neuroguide-robot.webp" alt="Робот-экскурсовод в пилотке с планшетом"><canvas class="g-hand-motion" hidden aria-hidden="true"></canvas><i class="g-eye left" aria-hidden="true"></i><i class="g-eye right" aria-hidden="true"></i></div><i class="g-portrait-glow" aria-hidden="true"></i></div><div class="g-portrait-info"><strong class="g-robot-status" role="status"></strong><p>Виртуальный экскурсовод</p><div class="g-wave" aria-hidden="true">'+Array.from({length:13},(_,i)=>'<i style="--i:'+i+'"></i>').join("")+'</div></div>';
  panel.insertBefore(stage,panel.querySelector(".g-modes"));
  // Compact accessible toolbar. Retain the original mode buttons and their handlers.
  const toolbar=panel.querySelector("#gModes");
  if(toolbar){
    const choices=[...toolbar.querySelectorAll(".g-mode")];
    const details=document.createElement("details");details.className="g-mode-picker";
    const summary=document.createElement("summary");summary.className="g-mode-summary";
    const caption=document.createElement("span");caption.className="g-mode-current";
    summary.append(caption);details.append(summary);
    const menu=document.createElement("div");menu.className="g-mode-menu";menu.setAttribute("role","group");menu.setAttribute("aria-label","Режим экскурсии");
    for(const choice of choices)menu.append(choice);
    details.append(menu);toolbar.append(details);toolbar.dataset.compact="true";
    const names={ask:"Вопросы",short:"Короткая",full:"Подробная",kid:"Для школьника",ref:"Справка"};
    const sync=()=>{
      const active=choices.find(b=>b.getAttribute("aria-pressed")==="true");
      caption.textContent=active?names[active.dataset.mode]||active.textContent:"Режим";
      summary.setAttribute("aria-label","Режим: "+(active?.textContent||"выбрать"));
      summary.title="Выбрать режим экскурсии";
    };
    sync();const watcher=new MutationObserver(sync);
    choices.forEach(b=>watcher.observe(b,{attributes:true,attributeFilter:["aria-pressed"]}));
    menu.addEventListener("click",e=>{if(e.target.closest(".g-mode")){details.open=false;summary.focus({preventScroll:true});}});
    document.addEventListener("click",e=>{if(details.open&&!details.contains(e.target))details.open=false;});
    details.addEventListener("keydown",e=>{if(e.key==="Escape"&&details.open){e.preventDefault();e.stopPropagation();details.open=false;summary.focus({preventScroll:true});}},true);
    new MutationObserver(()=>{if(panel.hidden)details.open=false;}).observe(panel,{attributes:true,attributeFilter:["hidden"]});
  }
  const headerAvatar=panel.querySelector(".g-ava img");
  if(headerAvatar)headerAvatar.src="assets/neuroguide-robot.webp";
  const subtitle=panel.querySelector(".g-title small");if(subtitle)subtitle.textContent="По материалам музея";

  const labels={idle:"Готов к вопросам",greet:"Добро пожаловать!",thinking:"Готовлю ответ…",speaking:"Рассказываю…",listening:"Слушаю вас…"};
  const status=stage.querySelector(".g-robot-status");
  const voices={speech:"idle",recorded:"idle"};
  let greeting=false,greetTimer=null,hasOpened=false;
  // A separately masked palm and fingers animate around the stationary wrist.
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
        // Isolate only the palm and fingers; the museum and forearm stay still.
        // Coordinates traced on the original 1536 x 1024 portrait.
        const layer=document.createElement("canvas"),back=document.createElement("canvas");
        layer.width=back.width=w;layer.height=back.height=h;
        const lc=layer.getContext("2d"),bc=back.getContext("2d");
        const outline=new Path2D("M1119 707 Q1134 690 1160 677 L1205 654 L1221 634 L1246 604 Q1274 581 1288 595 Q1302 606 1278 631 L1244 670 L1249 680 Q1273 658 1285 660 Q1295 661 1294 671 Q1317 649 1328 651 Q1345 658 1325 676 L1293 698 Q1274 724 1250 731 Q1235 746 1214 748 Q1193 770 1165 774 Q1139 778 1122 756 Q1104 735 1119 707 Z");
        lc.save();lc.scale(w/1536,h/1024);lc.clip(outline);lc.drawImage(portrait,0,0,1536,1024);lc.restore();
        bc.drawImage(portrait,0,0,w,h);
        const mask=lc.getImageData(0,0,w,h).data;
        const clean=bc.getImageData(0,0,w,h),pixels=clean.data;
        // Reconstruct the small occluded area once, from stationary neighbouring pixels.
        // No museum pixels are transformed during playback.
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=(y*w+x)*4,alpha=mask[i+3]/255;
          if(!alpha)continue;
          let top=y-1,bottom=y+1;
          while(top>0&&mask[(top*w+x)*4+3])top--;
          while(bottom<h-1&&mask[(bottom*w+x)*4+3])bottom++;
          const a=(top*w+x)*4,b=(bottom*w+x)*4,t=(y-top)/(bottom-top||1);
          for(let k=0;k<3;k++)pixels[i+k]=original[i+k]*(1-alpha)+alpha*(original[a+k]*(1-t)+original[b+k]*t);
        }
        bc.putImageData(clean,0,0);
        const px=1130*w/1536,py=744*h/1024;
        const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
        hand.hidden=false;
        const began=performance.now();
        function draw(now){
          if(token!==waveToken||panel.hidden||reduced.matches){hand.hidden=true;return;}
          const t=(now-began)/2250;
          if(t>=1){hand.hidden=true;return;}
          const envelope=smooth(t/.17)*smooth((1-t)/.19);
          const angle=envelope*(-.06-.18*Math.cos(4*Math.PI*(t-.16)));
          ctx.clearRect(0,0,w,h);
          ctx.drawImage(back,0,0);
          ctx.save();ctx.translate(px,py);ctx.rotate(angle);ctx.translate(-px,-py);
          ctx.drawImage(layer,0,0);ctx.restore();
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
      button.classList.add("g-route-card");
      const label=button.textContent.trim(),match=label.match(/^(.*?)\s*·\s*(\d+)$/);
      const content=document.createElement("span");content.className="g-route-label";
      const title=document.createElement("span");title.className="g-route-title";title.textContent=match?match[1]:label;content.append(title);
      if(match){const n=Number(match[2]),count=document.createElement("small");count.className="g-route-count";const mod=n%100;count.textContent=n+" "+(mod>=11&&mod<=14?"экспонатов":n%10===1?"экспонат":[2,3,4].includes(n%10)?"экспоната":"экспонатов");content.append(count);}
      button.replaceChildren(img,content);
    }
    render();
  }
  new MutationObserver(decorateRoutes).observe(log,{childList:true,subtree:true});
  const mic=document.getElementById("gMic");
  if(mic)new MutationObserver(render).observe(mic,{attributes:true,attributeFilter:["class"]});
  render();
})();
