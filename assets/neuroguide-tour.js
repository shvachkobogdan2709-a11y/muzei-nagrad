/* Guided museum presentation. All narration is assembled from the exhibit catalogue. */
(() => {
  "use strict";
  if (typeof AWARDS === "undefined" || typeof routeOrder !== "function") return;
  const order = routeOrder();
  const byEra = id => order.filter(a => eraOf(a) === id);
  const lessons=[{"id":"lesson-epochs","name":"Наградные традиции трёх эпох","goal":"Сравнить названия, символы и исторический контекст наград.","items":["imp-andrew","imp-nevsky","nevsky","rf-andrew","rf-nevsky"],"questions":["Что о времени учреждения говорит название награды?","Какие сведения об эпохе дают её название и знаки?","Сравните этот знак с предыдущим: что изменилось?","Почему совпадение названий ещё не означает одинаковый статут?","Что подтвердят документы, а что можно заметить по изображению?"],"end":"Назовите два сходства и два различия между наградами трёх эпох."},{"id":"lesson-civil","name":"Труд, культура и спасение людей","goal":"Разобраться, как наградные системы отражают общественно значимые заслуги.","items":["imp-rescue","labour-banner","drowning","rf-pirogov","rf-pushkin","rf-rescue"],"questions":["Что можно узнать о назначении награды из её названия?","Как трудовые заслуги отражаются в символике?","Что общего у этой и имперской медали за спасение?","Какова связь названия ордена с историей медицины?","Какие заслуги в области культуры отмечает награда?","Сопоставьте назначение медалей за спасение людей в разных эпохах."],"end":"Объясните, почему награды могут рассказывать об истории труда, науки и культуры."},{"id":"lesson-labour","name":"История труда и повседневности СССР","goal":"Рассмотреть трудовые награды как источники по истории общества.","items":["labour-valor","labour-distinction","home-front","labour-glory","veteran"],"questions":["Что означает понятие трудовой доблести в историческом документе?","Сравните основания учреждения двух медалей.","Что эта награда сообщает о жизни людей в годы войны?","Какие различия между орденом и медалью видны в карточках?","Как менялись понятия трудовых заслуг со временем?"],"end":"Составьте небольшой рассказ об истории труда на основе двух наград и их источников."},{"id":"lesson-sources","name":"Историк в музее: работа с источниками","goal":"Научиться отличать исторический документ, музейный предмет, фотографию и цифровую реконструкцию.","items":["imp-1812","imp-rescue","labour-banner","twenty","rf-pushkin"],"questions":["Найдите дату учреждения и ссылку на источник. Что именно подтверждает ссылка?","Можно ли по фотографии установить материал и подлинность предмета? Почему?","Чем музейное описание отличается от официального документа?","Чем юбилейная награда отличается от награды за конкретную заслугу?","Какие сведения карточки можно проверить по нормативному документу?"],"end":"Выберите один экспонат, запишите название источника и отдельно — подтверждённый факт и вопрос, требующий дальнейшей проверки."}];
  const routes = [
    {id:"overview", name:"Обзор трёх эпох", items:["imp-andrew","imp-catherine","imp-rescue","gold-star","labour-banner","drowning","rf-andrew","rf-pirogov","rf-rescue"].map(id=>byId[id]).filter(Boolean)},
    ...ERAS.map(e=>({id:e.id,name:e.name,items:byEra(e.id)})),
    ...lessons.map(l=>({...l,name:"Урок · "+l.name,items:l.items.map(id=>byId[id]).filter(Boolean)})),
    {id:"all",name:"Вся коллекция",items:order}
  ].filter(r=>r.items.length);
  const eraClothes={empire:"Мундир имперской эпохи",ussr:"Форма советской эпохи",rf:"Современная форма"};
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dialog=document.createElement("dialog");
  dialog.id="ngTour";
  dialog.setAttribute("aria-labelledby","ngtTitle");
  dialog.innerHTML=`
    <header class="ngt-head">
      <div class="ngt-brand"><img src="neurogid.jpg" alt=""><div><span class="eyebrow">Музей воинской славы</span><h2 id="ngtTitle">Виртуальная экскурсия</h2></div></div>
      <button class="ngt-icon" type="button" data-ngt="close" aria-label="Закрыть экскурсию">×</button>
    </header>
    <div class="ngt-route">
      <div><label for="ngtRoute">Маршрут</label><select id="ngtRoute"></select></div>
      <div class="ngt-count" id="ngtCount"><b>1 / 9</b> экспонатов</div>
      <div id="ngtLesson" class="ngt-lesson" hidden></div>
      <progress class="ngt-progress" id="ngtProgress" max="1" value="0" aria-label="Ход экскурсии"></progress>
    </div>
    <div class="ngt-stage">
      <div class="ngt-guide">
        <div class="ngt-portrait" role="img" aria-label="Нейрогид" id="ngtPortrait"></div>
        <div class="ngt-guide-caption">
          <strong>Нейрогид</strong><span class="ngt-costume" id="ngtCostume"></span>
          <div class="ngt-voice-state" role="status"><span class="ngt-wave" aria-hidden="true"><i></i><i></i><i></i></span><span id="ngtStatus">Готов к экскурсии</span></div>
        </div>
      </div>
      <div class="ngt-art">
        <span class="ngt-hall" id="ngtHall"></span>
        <div class="ngt-display" id="ngtVisual"></div>
        <div class="ngt-art-tools">
          <button type="button" class="ngt-mini" data-ngt="photo" aria-pressed="true">Изображение</button>
          <button type="button" class="ngt-mini" data-ngt="model" aria-pressed="false" hidden>3D-модель</button>
        </div>
        <div class="ngt-art-note" id="ngtArtNote"></div>
      </div>
      <div class="ngt-story">
        <span class="ngt-era-name" id="ngtEra"></span>
        <h3 id="ngtAward"></h3>
        <div class="ngt-story-meta" id="ngtYear"></div>
        <div class="ngt-phase" id="ngtPhase"></div>
        <p class="ngt-narration" id="ngtNarration" aria-live="polite"></p>
        <div id="ngtQuestion" class="ngt-question" hidden></div>
        <div class="ngt-source">Источник: карточка экспоната в коллекции музея.</div>
        <div class="ngt-story-actions">
          <button type="button" data-ngt="card">Карточка и источники ↗</button>
          <button type="button" data-ngt="ask">Задать вопрос Нейрогиду ↗</button>
        </div>
      </div>
    </div>
    <div class="ngt-controls">
      <div class="ngt-player">
        <button type="button" class="ngt-control" data-ngt="prev" aria-label="Предыдущий экспонат">← Назад</button>
        <button type="button" class="ngt-control ngt-primary" data-ngt="play">▶ Начать</button>
        <button type="button" class="ngt-control" data-ngt="next" aria-label="Следующий экспонат">Далее →</button>
      </div>
      <div class="ngt-settings">
        <button type="button" class="ngt-control" data-ngt="voice" aria-pressed="true">Голос: вкл.</button>
        <button type="button" class="ngt-control" data-ngt="auto" aria-pressed="true">Автопереход: вкл.</button>
      </div>
    </div>
    <p class="ngt-conf" id="ngtHint">Нейрогид показывает экспонаты и читает рассказ. Нажмите «Начать», чтобы запустить экскурсию.</p>`;
  document.body.append(dialog);
  const $=id=>dialog.querySelector("#"+id);
  const button=act=>dialog.querySelector('[data-ngt="'+act+'"]');
  const select=$("ngtRoute");
  for(const [label,items] of [["Обзорные экскурсии",routes.filter(r=>!r.goal)],["Учебные экскурсии",routes.filter(r=>r.goal)]]){
    const group=document.createElement("optgroup");group.label=label;
    items.forEach(r=>{const o=document.createElement("option");o.value=r.id;o.textContent=r.name.replace(/^Урок · /,"")+" · "+r.items.length;group.append(o);});
    select.append(group);
  }
  let webglAvailable;
  function supports3D(){
    if(webglAvailable!==undefined)return webglAvailable;
    try{const c=document.createElement("canvas"),gl=c.getContext("webgl2");webglAvailable=!!gl;gl?.getExtension("WEBGL_lose_context")?.loseContext();}
    catch{webglAvailable=false;}return webglAvailable;
  }
  let initialized=false;
  let route=routes[0], pos=0, phase=0, phases=[], running=false, finished=false, started=false, awaitingNext=false, welcomeDone=false;
  let voice=true, auto=true;
  try{voice=localStorage.getItem("guide-voice")!=="off";}catch{}
  let token=0, timer=0, voiceGuard=0, modelTimer=0, currentModel=null, mode="photo", chosenView=false;
  let opener=null;
  const current=()=>route.items[pos];
  const clean=x=>String(x||"").replace(/\s+/g," ").trim();
  const punct=x=>{x=clean(x);return x&&!/[.!?…»]$/.test(x)?x+".":x;};
  // Preserve complete historical fields; sentence slicing can cut a date, an abbreviation or a qualification.
  const welcomeRoute={
    overview:"Сегодня мы совершим небольшое путешествие по трём эпохам: Российской империи, Советскому Союзу и Российской Федерации. Начнём с истоков наградной системы в Русском царстве.",
    empire:"Сегодня мы познакомимся с наградами Российской империи и их предысторией в Русском царстве.",
    ussr:"Сегодня мы познакомимся с наградами Советского Союза, включая предшествующий орден РСФСР.",
    rf:"Сегодня мы познакомимся с наградами Российской Федерации и их связью с историей предыдущих эпох.",
    all:"Сегодня мы познакомимся со всей коллекцией музея: наградами Российской империи, Советского Союза и Российской Федерации."
  };
  function welcomeText(){return "Здравствуйте! Добро пожаловать в Музей воинской славы школы номер шесть посёлка Рефтинский. Я Нейрогид, ваш виртуальный экскурсовод. "+(route.goal?"Цель учебной экскурсии — "+route.goal:welcomeRoute[route.id])+" Мы узнаем, когда учреждали награды, за какие заслуги их вручали и как они выглядят. Я буду показывать экспонаты и рассказывать об их истории. Вы можете в любой момент поставить экскурсию на паузу или задать мне вопрос. Начнём!";}
  function plan(a){
    const e=eraOf(a), eraData=ERAS.find(x=>x.id===e), last=pos?route.items[pos-1]:null;
    const enter=!last||eraOf(last)!==e;
    const p=[];
    if(pos===0&&!welcomeDone)p.push({label:"Вступительное слово",text:welcomeText(),welcome:true});
    const period=awardPeriodLabel(a);
    const intro=[enter?"Мы в зале «"+eraData.name+"».":"",awardTitle(a)+".",period!==eraData.name?"Исторический период: "+period+".":"",a.est?"Дата и этапы: "+punct(a.est):"",a.history].filter(Boolean).map(punct).join(" ");
    p.push({label:"История награды",text:intro});
    if(clean(a.statute))p.push({label:"Кому и за что вручали",text:punct(a.statute)});
    if(clean(a.look))p.push({label:"Рассмотрим экспонат",text:"Обратите внимание на внешний вид. "+punct(a.look),view:"model"});
    if(clean(a.fact))p.push({label:"Интересный факт",text:punct(a.fact)});
    if(route.goal){p.push({label:"Вопрос для обсуждения",text:route.questions[pos],question:true});if(pos===route.items.length-1)p.push({label:"Итоги урока",text:route.end,question:true});}
    return p;
  }
  function status(label,state="idle"){dialog.dataset.state=state;$("ngtStatus").textContent=label;}
  function hint(text){$("ngtHint").textContent=text;}
  function controls(){
    button("play").textContent=running?"Ⅱ Пауза":finished?"↻ Сначала":awaitingNext?"▶ Следующий":started?"▶ Продолжить":"▶ Начать";
    button("prev").disabled=pos===0;
    button("next").disabled=pos===route.items.length-1;
    button("voice").textContent="Голос: "+(voice?"вкл.":"выкл.");
    button("voice").setAttribute("aria-pressed",String(voice));
    button("auto").textContent="Автопереход: "+(auto?"вкл.":"выкл.");
    button("auto").setAttribute("aria-pressed",String(auto));
  }
  function stopPlayback(){
    token++;clearTimeout(timer);clearTimeout(voiceGuard);timer=voiceGuard=0;
    window.museumStopSpeak?.();
    running=false;
  }
  function pause(message="Пауза"){
    stopPlayback();status(message);controls();
    if(currentModel)currentModel.removeAttribute("auto-rotate");
    if(started&&!finished&&!awaitingNext)hint("При продолжении Нейрогид повторит текущий фрагмент.");
  }
  function progress(){
    const b=document.createElement("b");b.textContent=phases[phase]?.welcome?"Вступление":(pos+1)+" / "+route.items.length;
    $("ngtCount").replaceChildren(b,document.createTextNode(phases[phase]?.welcome?route.items.length+" экспонатов":"экспонатов"));
    $("ngtProgress").value=finished?1:(pos+(phase/phases.length))/route.items.length;
  }
  function renderPhoto(a){
    const visual=$("ngtVisual");
    if(a.photo){
      const photo=document.createElement("img");
      photo.src=a.photo;photo.alt=a.name;
      photo.addEventListener("error",()=>{if(current()===a&&photo.isConnected){photo.hidden=true;showSchematic(a);}});
      visual.append(photo);
    }else showSchematic(a);
  }
  function showSchematic(a){
    if($("ngtVisual").querySelector("svg"))return;
    const wrap=document.createElement("div");wrap.innerHTML=emblem(a);
    const svg=wrap.querySelector("svg");if(svg){svg.hidden=mode==="model"&&!!currentModel?.loaded;$("ngtVisual").append(svg);}
    $("ngtArtNote").textContent="Условная схема экспоната";
  }
  function modelNote(a){
    const refinement=window.museumAwardSources?.modelRefinementNote?.(a.id);
    if(refinement)return refinement+" Учебная реконструкция; глубина и толщина приблизительны, не музейный скан.";
    const special={
      "gold-star":"Учебная модель медали «Золотая Звезда»: на обороте присутствует надпись; исторический номер и точные размеры клейма не воспроизведены.",
      "hammer":"Геометрическая реконструкция без фототекстуры: лицевой знак и оборотные детали стилизованы.",
      "lenin":"На модели и фото карточки представлены разные изображения знака на колодке; оборот с деталями, но не атрибутирован как подлинный экземпляр.",
      "october":"На модели и фото карточки представлены разные изображения; оборот с деталями, но не атрибутирован как подлинный экземпляр.",
      "labour-banner":"На модели и фото карточки представлены разные изображения; оборот с деталями, но не атрибутирован как подлинный экземпляр.",
      "patriotic":"Модель раннего подвесного варианта I степени (1942); главное фото карточки показывает поздний вариант без колодки. Это разные исторические типы, не ошибка загрузки.",
      "rf-suvorov-medal":"Учебная модель; на обороте виден эмблематический рисунок, соответствующий описанию медали. Номер и точные размеры не подтверждены.",
      "rf-catherine":"Показана только нагрудная звезда ордена образца 2012 года с девизом «За милосердие»; знак и лента не входят в модель.",
      "rf-merit":"Фотомодель нагрудной звезды, а не всего орденского комплекта.",
      "rf-george":"Фотомодель знака и звезды, без чересплечной ленты; степень не атрибутирована.",
      "rf-andrew":"Фотомодель; звенья цепи и отдельные детали условны.",
      "rf-bravery":"Фотомодель I степени; встроенный официальный рисунок, оборотная сторона условна.",
      "rf-fellowship":"Фотомодель образца 2017 года; встроенный официальный рисунок, оборотная сторона условна.",
      "border":"Обе текстуры встроены по двум атрибутированным снимкам (Д. Чернов, 1966; Fdutil, 2012); принадлежность одному экземпляру не подтверждена.",
      "suvorov":"Лицевое изображение соответствует ордену II степени (золотистая звезда). Винтовое крепление показано условно, поздний вариант.",
      "kutuzov":"Лицевое изображение ордена I степени, второй тип, взято из записи Wikimedia Commons с указанием Музеев Московского Кремля. Объём учебный, оборот без реконструкции деталей.",
      "ushakov":"Лицевое изображение соответствует ордену II степени (золотистая звезда). Рельеф и оборот условны.",
      "nakhimov":"Лицевое изображение соответствует ордену I степени (красные вставки и золотистые лучи). Камни и оборот условны.",
      "glory":"Лицевое изображение соответствует ордену I степени (золотистый знак). Крепление и оборот условны.",
      "khmelnitsky":"Лицевое изображение соответствует ордену I степени (золотистые и серебристые лучи). Рельеф и оборот условны.",
      "maternal-glory":"Фотомодель I степени по исходной таблице степеней. Материал, рельеф и оборот условны.",
      "labour-glory":"Фотомодель I степени по исходной таблице степеней. Материал, рельеф и оборот условны.",
      "service":"Фотомодель I степени по исходной таблице степеней. Материал, рельеф и оборот условны."
    };
    const detailedReverse=new Set(["gold-star","hammer","lenin","october","labour-banner","patriotic","border","rf-suvorov-medal"]);
    const front=special[a.id]?special[a.id]:"Учебная фотомодель, лицевой вид сопоставлен с фотографией карточки на снимках браузерной проверки.";
    const rear=!detailedReverse.has(a.id)?" Оборот упрощён: подлинные надписи, номера и конструкция крепления не воспроизведены.":a.id==="border"?" Колодка и объёмный рельеф по-прежнему условны.":" Оборот содержит детали, но полностью исторически не атрибутирован.";
    return front+rear+" Масштаб приблизительный, не музейный скан.";
  }
  function view(next){
    const a=current(),visual=$("ngtVisual"),src=awardModelSources[a.id];
    clearTimeout(modelTimer);modelTimer=0;
    if(next==="model"&&src){
      if(!supports3D()){view("photo");$("ngtArtNote").textContent="3D недоступно на этом устройстве — показано изображение";return;}
      mode="model";
      if(!currentModel){
        const m=document.createElement("model-viewer");currentModel=m;
        m.alt="Объёмная реконструкция: "+a.name;
        m.setAttribute("camera-controls","");
        m.setAttribute("loading","eager");
        m.classList.add("ngt-model-loading");
        m.setAttribute("touch-action","pan-y");
        m.setAttribute("camera-orbit","0deg 75deg 105%");
        m.setAttribute("field-of-view","32deg");
        m.setAttribute("shadow-intensity","0.8");
        m.setAttribute("rotation-per-second","18deg");
        m.addEventListener("load",()=>{if(currentModel===m&&mode==="model"){clearTimeout(modelTimer);m.classList.remove("ngt-model-loading");[...visual.children].filter(x=>x!==m).forEach(x=>x.hidden=true);$("ngtArtNote").textContent=modelNote(a);}});
        m.addEventListener("error",()=>{if(currentModel===m&&mode==="model"){view("photo");$("ngtArtNote").textContent="3D-модель недоступна — показано изображение";}});
        visual.append(m);m.setAttribute("src",src);
        window.loadMuseumModelViewer?.().catch(()=>{if(currentModel===m&&mode==="model"){view("photo");$("ngtArtNote").textContent="3D-просмотрщик недоступен — показано изображение";}});
      }
      currentModel.hidden=false;
      currentModel.classList.toggle("ngt-model-loading",!currentModel.loaded);
      [...visual.children].filter(x=>x!==currentModel).forEach(x=>x.hidden=!!currentModel.loaded||(x.tagName==="IMG"&&x.complete&&!x.naturalWidth));
      if(!reduced&&running)currentModel.setAttribute("auto-rotate","");
      $("ngtArtNote").textContent=currentModel.loaded?modelNote(a):"Загрузка 3D-реконструкции…";
      if(!currentModel.loaded)modelTimer=setTimeout(()=>{if(mode==="model"){view("photo");$("ngtArtNote").textContent="3D-модель пока не загрузилась";}},15000);
    }else{
      mode="photo";
      if(currentModel){currentModel.hidden=true;currentModel.removeAttribute("auto-rotate");}
      [...visual.children].filter(x=>x!==currentModel).forEach(x=>x.hidden=x.tagName==="IMG"&&x.complete&&!x.naturalWidth);
      $("ngtArtNote").textContent=visual.querySelector("svg")?"Условная схема экспоната":"Изображение из каталога; не всегда фотография подлинника";
    }
    button("photo").setAttribute("aria-pressed",String(mode==="photo"));
    button("model").setAttribute("aria-pressed",String(mode==="model"));
  }
  function renderPhase(){
    const p=phases[phase];
    const a=current(),e=eraOf(a),eraData=ERAS.find(x=>x.id===e);
    $("ngtEra").textContent=p.welcome?route.name:awardPeriodLabel(a);
    $("ngtAward").textContent=p.welcome?"Добро пожаловать!":awardTitle(a);
    $("ngtYear").textContent=p.welcome?"Ваш виртуальный экскурсовод":(a.est||awardYearLabel(a));
    $("ngtPhase").textContent=p.label;
    $("ngtNarration").textContent=p.text;
    $("ngtLesson").hidden=!route.goal;$("ngtLesson").textContent=route.goal||"";
    $("ngtQuestion").hidden=Boolean(!route.goal||p.welcome||p.question);$("ngtQuestion").textContent=route.goal?"Обсудите: "+route.questions[pos]:"";
    if(p.question)dialog.dataset.question="true";else delete dialog.dataset.question;
    if(p.view==="model"&&!chosenView&&awardModelSources[current().id])view("model");
    progress();
  }
  function renderStop(){
    const a=current(),e=eraOf(a),eraData=ERAS.find(x=>x.id===e);
    clearTimeout(modelTimer);modelTimer=0;currentModel=null;chosenView=false;mode="photo";
    dialog.dataset.era=e;
    $("ngtPortrait").dataset.costume=e;
    $("ngtPortrait").setAttribute("aria-label","Нейрогид: "+eraClothes[e]);
    $("ngtCostume").textContent=eraClothes[e];
    $("ngtEra").textContent=awardPeriodLabel(a);
    $("ngtHall").textContent=HALLS.find(h=>h.id===a.hall).name;
    $("ngtAward").textContent=awardTitle(a);
    $("ngtYear").textContent=a.est||awardYearLabel(a);
    $("ngtVisual").replaceChildren();
    renderPhoto(a);
    button("model").hidden=!awardModelSources[a.id];
    view("photo");
    phases=plan(a);phase=0;
    renderPhase();controls();
  }
  const readingMs=text=>Math.max(3800,Math.min(45000,text.split(/\s+/).length*480+1700));
  function silentWait(p,t,reason){
    if(!running||t!==token)return;
    status(reason,"reading");
    timer=setTimeout(()=>advance(t),readingMs(p.text));
  }
  function playPhase(){
    if(!running||!dialog.open)return;
    const p=phases[phase],t=++token;
    renderPhase();
    if(currentModel&&mode==="model"&&!reduced)currentModel.setAttribute("auto-rotate","");
    if(!voice||typeof window.museumTourVoice!=="function"){silentWait(p,t,voice?"Читаем текст":"Голос выключен");return;}
    status("Готовлю рассказ…","thinking");
    voiceGuard=setTimeout(()=>{
      if(t!==token||!running)return;
      token++;window.museumStopSpeak?.();
      hint("Голос пока недоступен. Экскурсия продолжится по тексту.");
      silentWait(p,token,"Читаем текст");
    },120000);
    const finishedVoice=success=>{
      if(!running||t!==token)return;
      clearTimeout(voiceGuard);voiceGuard=0;
      if(success){status("Переход…");timer=setTimeout(()=>advance(t),800);}
      else{hint("Голос недоступен на этом устройстве. Текст рассказа остаётся на экране.");silentWait(p,t,"Читаем текст");}
    };
    try{Promise.resolve(window.museumTourVoice(p.text,finishedVoice)).catch(()=>finishedVoice(false));}catch{finishedVoice(false);}
  }
  function advance(t){
    if(!running||t!==token)return;
    clearTimeout(voiceGuard);voiceGuard=0;
    if(phases[phase].welcome)welcomeDone=true;
    if(phase+1<phases.length){phase++;playPhase();return;}
    markSeen(current().id);
    if(pos===route.items.length-1){
      stopPlayback();finished=true;status("Экскурсия завершена");progress();controls();
      hint(route.goal?"Урок завершён. "+route.end:"Маршрут завершён. Можно выбрать другую эпоху или начать сначала.");
      if(currentModel)currentModel.removeAttribute("auto-rotate");
      return;
    }
    if(!auto){awaitingNext=true;pause("Остановка завершена");hint("Нажмите «Следующий» или «Далее», чтобы продолжить.");return;}
    pos++;renderStop();playPhase();
  }
  function play(){
    if(running){pause();return;}
    if(finished){pos=0;finished=false;welcomeDone=false;renderStop();}
    if(awaitingNext){awaitingNext=false;pos++;renderStop();}
    started=true;running=true;controls();
    hint("После рассказа Нейрогид "+(auto?"сам перейдёт к следующему экспонату.":"дождётся вашего перехода к следующему экспонату."));
    playPhase();
  }
  function go(p){
    if(p<0||p>=route.items.length)return;
    const resume=running;
    stopPlayback();pos=p;finished=false;awaitingNext=false;if(p>0)welcomeDone=true;renderStop();
    if(resume){running=true;controls();playPhase();}else status("Готов к экскурсии");
  }
  function choose(){
    stopPlayback();route=routes.find(r=>r.id===select.value)||routes[0];pos=0;started=false;finished=false;awaitingNext=false;welcomeDone=false;
    auto=!route.goal;renderStop();status("Готов к экскурсии");hint(route.goal?"Нажмите «Начать». В учебном режиме Нейрогид остановится после каждого экспоната для обсуждения.":"Нажмите «Начать», чтобы запустить экскурсию.");
  }
  function open(trigger){
    opener=trigger||document.activeElement;
    window.museumTourCloseChat?.();window.museumStopSpeak?.();window.museumStopRec?.();
    const requested=trigger?.dataset.tourRoute||trigger?.dataset.lesson;
    if(requested&&routes.some(r=>r.id===requested)){select.value=requested;choose();initialized=true;}
    const requestedAward=trigger?.dataset.tourAward;
    if(requestedAward&&byId[requestedAward]){
      const selected=routes.find(r=>r.id===eraOf(byId[requestedAward])&&r.items.some(a=>a.id===requestedAward));
      if(selected){
        stopPlayback();route=selected;select.value=route.id;pos=route.items.findIndex(a=>a.id===requestedAward);
        started=false;finished=false;awaitingNext=false;welcomeDone=true;auto=false;initialized=true;
        renderStop();status("Готов к рассказу");hint("Рассказ составлен из исправленной карточки. Нажмите «Начать», чтобы прослушать его.");
      }
    }
    if(!initialized){renderStop();status("Готов к экскурсии");initialized=true;}
    if(!dialog.open){dialog.showModal();select.focus({preventScroll:true});}
  }
  function close(){
    if(dialog.open)dialog.close();
  }
  // Former recordings remain disabled; use narration assembled from current catalogue fields.
  const retiredAudio=new Set(["imp-andrew","kutuzov","nakhimov","patriotic","suvorov","ushakov"]);
  const cardBody=document.getElementById("dContent");
  function addAuditNotes(){
    const body=cardBody?.querySelector(".d-body"),title=body?.querySelector("#dTitle");
    if(!body||!title)return;
    const a=byId[body.querySelector("[data-qr]")?.dataset.qr];
    if(!a)return;
    if(retiredAudio.has(a.id)&&!a.audio&&!body.querySelector("[data-tour-award]")){
      const action=document.createElement("button");action.type="button";action.className="btn ghost";
      action.dataset.neurotour="";action.dataset.tourAward=a.id;action.textContent="Актуальный рассказ Нейрогида";
      const note=document.createElement("p");note.className="zoom-hint";
      note.textContent="Старая запись выведена из показа после исторической проверки. Доступен рассказ по текущей карточке.";
      body.append(action,note);
    }
    const panel=cardBody.querySelector("[data-suv-panel]");
    if(panel&&!panel.querySelector("[data-model-audit]")){
      const note=panel.querySelector("span.zoom-hint:not([data-suv-status])");
      if(note){note.dataset.modelAudit="";note.textContent=modelNote(a);}
    }
  }
  if(cardBody){new MutationObserver(addAuditNotes).observe(cardBody,{childList:true,subtree:true});addAuditNotes();}
  document.addEventListener("click",e=>{const t=e.target.closest("[data-neurotour]");if(t){e.preventDefault();open(t);}});
  dialog.addEventListener("click",e=>{
    if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();return;}
    const b=e.target.closest("[data-ngt]");if(!b||b.disabled)return;
    switch(b.dataset.ngt){
      case "close":close();break;
      case "play":play();break;
      case "prev":go(pos-1);break;
      case "next":go(pos+1);break;
      case "voice":{
        const was=running;stopPlayback();voice=!voice;controls();
        if(was){running=true;controls();playPhase();}else status(voice?"Голос включён":"Голос выключен");
        break;
      }
      case "auto":auto=!auto;controls();if(running)hint(auto?"Нейрогид сам перейдёт к следующему экспонату.":"После текущего экспоната экскурсия остановится.");break;
      case "photo":chosenView=true;view("photo");break;
      case "model":chosenView=true;view("model");break;
      case "card":pause();openAward(current().id);break;
      case "ask":{
        const id=current().id;
        pause();close();window.museumTourSetTopic?.(id);
        const t=document.getElementById("guideBtn");
        if(document.getElementById("guide")?.hidden)t?.click();
        break;
      }
    }
  });
  select.addEventListener("change",choose);
  dialog.addEventListener("close",()=>{if(modelTimer)view("photo");if(!finished)pause(started?"Пауза":"Готов к экскурсии");else stopPlayback();if(opener?.isConnected&&!opener.closest("#guide[hidden]"))opener.focus({preventScroll:true});opener=null;});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&dialog.open&&running)pause("Пауза");});
  window.addEventListener("museum-guide-voice",e=>{
    if(!dialog.open||!running||e.detail?.source!=="speech")return;
    if(e.detail.state==="speaking")status("Нейрогид рассказывает","speaking");
    if(e.detail.state==="thinking")status("Готовлю рассказ…","thinking");
  });
})();

