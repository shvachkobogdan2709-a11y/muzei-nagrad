/* Visual state only; the museum's existing guide owns voices, routes and answers. */
(()=>{
  const panel=document.getElementById("guide"),log=document.getElementById("gLog");
  if(!panel||!log||panel.querySelector(".g-portrait-stage"))return;
  const stage=document.createElement("div");
  stage.className="g-portrait-stage";
  stage.innerHTML='<div class="g-portrait"><div class="g-portrait-art"><img src="assets/neuroguide-robot.webp" alt="Робот-экскурсовод в пилотке с планшетом"><i class="g-eye left" aria-hidden="true"></i><i class="g-eye right" aria-hidden="true"></i></div><i class="g-portrait-glow" aria-hidden="true"></i></div><div class="g-portrait-info"><strong class="g-robot-status" role="status"></strong><p>Виртуальный экскурсовод</p><div class="g-wave" aria-hidden="true">'+Array.from({length:13},(_,i)=>'<i style="--i:'+i+'"></i>').join("")+'</div></div>';
  panel.insertBefore(stage,panel.querySelector(".g-modes"));
  const labels={idle:"Готов к вопросам",greet:"Добро пожаловать!",thinking:"Готовлю ответ…",speaking:"Рассказываю…",listening:"Слушаю вас…"};
  const status=stage.querySelector(".g-robot-status");
  const voices={speech:"idle",recorded:"idle"};
  let greeting=false,greetTimer=null,hasOpened=false;
  function render(){
    const voice=Object.values(voices).includes("speaking")?"speaking":Object.values(voices).includes("thinking")?"thinking":"idle";
    const next=panel.hidden?"idle":document.getElementById("gMic")?.classList.contains("rec")?"listening":voice!=="idle"?voice:log.querySelector(".g-typing")?"thinking":greeting?"greet":"idle";
    if(panel.dataset.robotState!==next){panel.dataset.robotState=next;status.textContent=labels[next];}
  }
  function onVisibility(){
    clearTimeout(greetTimer);greeting=!panel.hidden;
    if(panel.hidden)voices.speech=voices.recorded="idle";
    else {
      if(!hasOpened){hasOpened=true;log.scrollTop=0;}
      greetTimer=setTimeout(()=>{greeting=false;render();},1750);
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
