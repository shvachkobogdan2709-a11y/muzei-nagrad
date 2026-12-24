/* Справочник о самом музее: факты отдельно от наград, без сетевых запросов и догадок. */
"use strict";
const MUSEUM_PROFILE=Object.freeze({
  name:"Музей воинской славы",
  school:"МАОУ «СОШ № 6» городского округа Рефтинский",
  location:"посёлок Рефтинский, Свердловская область",
  founder:"Богдан Евгеньевич Швачко",
  founderRole:"основатель и руководитель музея, учитель истории",
  opened:null, // Дата открытия физического музея пока не подтверждена.
  digitalCreator:null,
  digitalOpened:null
});
function createMuseumInfoGuide(profile=MUSEUM_PROFILE,getCatalog=()=>({})){
  const src=Object.freeze({
    team:["Команда музея — основатель, руководитель и экскурсоводы","#tour-guides"],
    home:["Главная страница Музея воинской славы","#start"],
    halls:["Залы и каталог экспонатов","#halls"],
    quiz:["Викторина музея","#quiz"],
    sources:["Источники и документы","#sources"],
    school:["Официальный сайт МАОУ «СОШ № 6» — сведения о школе","https://reft6.uralschool.ru/sveden/common"]
  });
  const normalize=raw=>String(raw??"").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const related=Object.freeze({
    founder:["Когда открылся музей?","Кто руководит музеем?","Расскажи о музее"],
    opening:["Кто основал музей?","Что есть в музее?"],
    digital:["Кто основал школьный музей?","Как посетить виртуальную экскурсию?"],
    leader:["Кто основал музей?","Кто проводит экскурсии?"],
    team:["Кто руководит музеем?","Какие экскурсии есть?"],
    overview:["Кто основал музей?","Какие залы есть в музее?","Кто проводит экскурсии?"],
    purpose:["Какие залы есть в музее?","Кто основал музей?"],
    location:["Как посетить музей?","Кто руководит музеем?"],
    visit:["Какие экскурсии есть?","Что есть в музее?"],
    collection:["Кто основал музей?","Какие экскурсии есть?"],
    tours:["Какие залы есть в музее?","Кто проводит экскурсии?"]
  });
  const result=(id,title,text,sources)=>({id,title,text,sources,related:related[id]||[]});
  const get=()=>{try{return getCatalog()||{};}catch{return {};}};
  const countText=()=>{
    const c=get();
    const parts=[];
    if(Number.isInteger(c.awards))parts.push("экспонатов в цифровом каталоге: "+c.awards);
    if(Number.isInteger(c.halls))parts.push("тематических залов: "+c.halls);
    if(Number.isInteger(c.eras))parts.push("исторических эпох: "+c.eras);
    return parts.length?" Сейчас "+parts.join("; ")+".":"";
  };
  const names=()=>{const c=get();return Array.isArray(c.team)?c.team.filter(x=>x&&x.name&&x.role):[];};
  function answer(raw,options={}){
    const q=normalize(raw);if(!q)return null;
    const museum=/(?:^| )музе(?:й|я|ю|ем|е|и|ев|ям|ями|ях)(?: |$)/u.test(q);
    const site=/(?:^| )(?:сайт(?:а|е|у|ом)?|(?:цифров(?:ой|ого|ому|ом|ая|ую)|виртуальн(?:ый|ого|ому|ом)) музе[йяюем]|онлайн музе[йяюем])(?: |$)/u.test(q);
    const person=/(?:^| )швачко(?: |$)/u.test(q);
    const specificAward=/(?:^| )(?:орден[а-я]*|медал[а-я]*|наград[а-я]*|статут[а-я]*|кавалер[а-я]*)(?: |$)/u.test(q)&&!/(?:музей|музея) наград(?: |$)/.test(q);
    const schoolQuestion=!museum&&!site&&/(?:школ[а-я]*.*(?:директор|учредител|основател)|(?:директор|учредител|основател|кто.*основа|кто.*созда).*школ)/.test(q);
    if(schoolQuestion)return null;
    if(!museum&&!site&&!person&&/(?:^| )(?:1[0-9]{3}|20[0-9]{2})(?: |$)/.test(q))return null;
    const context=!!options.context&&!options.hasExhibit&&!specificAward;
    const relevant=museum||site||person||context;
    const founder=/(?:основател|основал|основа[нв]|основан|основали|учредител|учредил|инициатор|кто.*созда|кем.*созда|кто.*организовал|кем.*организован|кто.*откры|кем.*откры|чь[яье] инициатива)/.test(q);
    const when=/(?:когда|в каком году|дата|год открытия|год основания|сколько лет|возраст|с какого года)/.test(q);
    const creation=/(?:созда|основа|основан|откры|появ|возник|разработ|запуск|начал)/.test(q);
    const lead=/(?:руководител|руководит|возглавля|директор музе|главн[а-я]* в музе|заведующ|кто отвечает за музей)/.test(q);
    const team=/(?:экскурсовод[а-я]*|команд[а-я]*|сотрудник[а-я]*|кто проводит экскурсии|кто работает)/.test(q);
    const collection=/(?:сколько.*наград|коллекци|экспозиц|экспонат|залы|зал[а-я]*|раздел[а-я]*|что (?:есть|хранится|представлено)|что можно (?:посмотреть|увидеть))/.test(q);
    const exactMuseumTarget=/(?:основа[а-я]*|созда[а-я]*|откры[а-я]*|учреди[а-я]*|появи[а-я]*)\s+(?:(?:этот|наш|школьный|цифровой|виртуальный|данный)\s+)*музе[йяюем]|(?:основател[а-я]*|создател[а-я]*|истори[яи]|дата открытия) (?:этого |нашего |школьного |цифрового )?музея|(?:музей|музея) (?:был |была )?(?:основа[а-я]*|созда[а-я]*|откры[а-я]*|появи[а-я]*)/.test(q);
    // Вопросы о конкретной награде не должны попадать в справочник о музее.
    if(specificAward&&!exactMuseumTarget&&!site&&!/(?:сколько.*экспонат|коллекци.*музе|наград[а-я]* в музее|награды музея)/.test(q))return null;
    if(/(?:личный (?:телефон|адрес|номер)|домашний адрес|где живет|где проживает|номер телефона (?:ученика|экскурсовода|руководителя)|пароль)/.test(q))return null;
    if((site||context&&options.context==="digital"&&!museum)&&(founder||when||creation||/автор|разработчик/.test(q))){
      const text=profile.digitalCreator?"Цифровой музей создал "+profile.digitalCreator+".":"В опубликованных материалах нет отдельно подтверждённого имени создателя цифровой версии музея.";
      return result("digital","Цифровой музей",text+(profile.digitalOpened?" Цифровая версия открыта: "+profile.digitalOpened+".":" Дата запуска цифровой версии пока не указана.")+" О школьном музее известно, что его основатель и руководитель — "+profile.founder+".",[src.home,src.team]);
    }
    if(relevant&&when&&(creation||/сколько лет|возраст|дата основания|год основания|дата открытия|год открытия/.test(q)||context&&/^(?:а )?(?:когда|в каком году|какого года|сколько лет)$/.test(q))&&!/режим работы|график|часы работы|для посещения/.test(q)){
      return result("opening","Дата открытия",profile.opened?"Школьный музей открылся "+profile.opened+".":"Дата открытия школьного музея пока не указана в подтверждённых материалах. Известно, что его основатель и руководитель — "+profile.founder+". Не буду называть непроверенную дату.",[src.team]);
    }
    if(relevant&&founder){
      return result("founder","Основатель музея",profile.founder+" — основатель и руководитель Музея воинской славы школы № 6 посёлка Рефтинский, учитель истории.",[src.team]);
    }
    if((relevant&&lead)||person||/^(?:а )?(?:кто он(?: такой)?|как его зовут|кто именно руководит)$/.test(q)&&context){
      return result("leader","Руководитель музея",profile.founder+" — "+profile.founderRole+".",[src.team]);
    }
    if(team&&(relevant||/кто (?:экскурсовод|из экскурсоводов|проводит экскурсии)|какие экскурсоводы|^(?:назови |покажи )?(?:экскурсоводы|команду музея)$/.test(q))){
      const people=names();
      const roster=people.length?people.map(x=>x.name+" — "+x.role).join("; ")+".":"В команде — руководитель музея и школьники-экскурсоводы.";
      return result("team","Команда музея",roster+" Направления экскурсий опубликованы в разделе «Экскурсоводы».",[src.team]);
    }
    if(relevant&&/(?:где (?:наход|располож)|адрес музе|в какой школе|какой поселок|в каком поселке|где музей)/.test(q)){
      return result("location","Где находится музей",profile.name+" работает при школе № 6: "+profile.location+". Сведения об образовательной организации доступны на официальном сайте школы.",[src.home,src.school]);
    }
    if(relevant&&/(?:как (?:попасть|посетить|записаться)|режим работы|график|часы работы|когда работает|билет|стоимость посещения|время работы)/.test(q)){
      return result("visit","Посещение музея","Цифровую экскурсию можно начать на главной странице: нажмите «Виртуальная экскурсия» и выберите маршрут. График и условия очного посещения в опубликованных материалах не указаны; уточняйте их в школе.",[src.home,src.school]);
    }
    if(/(?:какие экскурсии|виды экскурсий|виртуальная экскурсия|аудиоэкскурси|как начать экскурсию|что умеет нейрогид)/.test(q)&&!/(?:орден|медал)/.test(q)){
      return result("tours","Экскурсии музея","Нейрогид проводит обзор трёх эпох, отдельную экскурсию по каждой эпохе и маршрут по всей цифровой коллекции. Доступны голосовое сопровождение, текст, изображения, 3D-модели (где они есть), пауза и вопросы об экспонатах и музее.",[src.home,src.halls]);
    }
    if(relevant&&collection&&!/(?:самая|самый|старейш|первый орден|первая медаль|сколько медалей|сколько орденов|в ссср|российской импери[ия]|российской федераци[ия])/.test(q)){
      const history=/(?:как.*формир|как.*собира|откуда экспонат|история коллекци)/.test(q);
      return result("collection","Коллекция и залы","Коллекция знакомит с орденами и медалями Российской империи, СССР и Российской Федерации."+countText()+(history?" Подробная история формирования фондов и происхождение всех физических предметов пока не опубликованы.":""),[src.home,src.halls]);
    }
    if(relevant&&/(?:зачем|почему|для чего|цель|миссия|назначени|чем занимается|задач[аи])/.test(q)){
      return result("purpose","Назначение музея","Музей знакомит посетителей с историей государственных наград разных эпох. Цифровая экспозиция позволяет изучать карточки, рассматривать доступные модели, проходить экскурсии и викторину.",[src.home,src.halls,src.quiz]);
    }
    if((museum&&/(?:расскажи|расскажите|что (?:такое|за)|истори|описани|о музее|про музей|познаком|как называется|какой музей|как появился)/.test(q))||/^музей воинской славы$/.test(q)||context&&/^(?:а )?(?:расскажи подробнее|подробнее|что это за музей)$/.test(q)){
      return result("overview","О музее",profile.name+" школы № 6 посёлка Рефтинский. Основатель и руководитель — "+profile.founder+", учитель истории. В цифровой экспозиции — награды трёх исторических эпох, экскурсии, хронология и викторина."+countText()+(profile.opened?" Дата открытия: "+profile.opened+".":" Точная дата открытия пока не подтверждена."),[src.home,src.team,src.halls]);
    }
    return null;
  }
  return {answer};
}
if(typeof module!=="undefined"&&module.exports)module.exports={MUSEUM_PROFILE,createMuseumInfoGuide};
if(typeof window!=="undefined"){
  const api=createMuseumInfoGuide(MUSEUM_PROFILE,()=>({
    awards:typeof AWARDS!=="undefined"?AWARDS.length:null,
    halls:typeof HALLS!=="undefined"?HALLS.length:null,
    eras:typeof ERAS!=="undefined"?ERAS.length:null,
    team:[...document.querySelectorAll("#tour-guides .tg-card")].map(el=>({
      name:el.querySelector("h3")?.textContent.trim(),
      role:el.querySelector(".tg-role")?.textContent.trim()
    }))
  }));
  window.museumInfo=Object.freeze({
    answer:api.answer,
    render(info,esc){
      const links=info.sources.map(([label,href])=>'<p><a class="g-link" href="'+esc(href)+'"'+(href.startsWith("#")?" data-close":' target="_blank" rel="noopener noreferrer"')+'>'+esc(label)+'</a></p>').join("");
      const related=info.related.map(q=>'<button type="button" class="g-s">'+esc(q)+'</button>').join("");
      return '<div data-museum-answer="'+esc(info.id)+'"><span class="g-step-h">О музее</span><b>'+esc(info.title)+'</b><p>'+esc(info.text)+'</p><div class="g-src"><details><summary>Источники и документы</summary>'+links+'</details></div>'+(related?'<div class="g-sugg">'+related+'</div>':"")+'</div>';
    }
  });
}
