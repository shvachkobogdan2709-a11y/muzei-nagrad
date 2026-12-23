/* Museum-owned intent network, hosted on the museum test server. */
(()=>{
  const modes=document.getElementById("gModes"),log=document.getElementById("gLog");
  if(!modes||!log||window.museumAI)return;
  const endpoint="https://ztdvavicravaqhvymwnp.supabase.co/functions/v1/museum-neuroguide-own-test",anon="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp0ZHZhdmljcmF2YXFodnltd25wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwOTg2NTQsImV4cCI6MjExMjY3NDY1NH0.i8bXn5FC5vTXEAAG3hwGArF4JQlaGoUcmypwHAuENuA";
  const headers={apikey:anon,Authorization:"Bearer "+anon,"Content-Type":"application/json"};
  const panel=document.getElementById("guide"),keyConsent="museum-guide-ai-consent-v1";
  let state="off",sequence=0,controller=null,connectController=null,lastCards=[],retryAt=0,consent=null,consentBox=null;
  try{const saved=localStorage.getItem(keyConsent);if(saved==="allow"||saved==="deny")consent=saved;}catch{}
  const answerCache=new Map();let searchIndex=null;
  function paint(){panel.dataset.aiState=state;}
  paint();
  function note(text){const box=document.createElement("div");box.className="g-msg g-bot";const p=document.createElement("p");p.textContent=text;box.append(p);log.append(box);log.scrollTop=log.scrollHeight;}
  function stop(next="off"){
    ++sequence;controller?.abort();connectController?.abort();controller=connectController=null;state=next;lastCards=[];answerCache.clear();paint();
  }
  function unavailable(){stop("offline");retryAt=Date.now()+30000;note("Сейчас нейросеть недоступна. Экскурсия и вопросы работают в обычном режиме.");}
  async function start(force=false){
    if(consent!=="allow"||state==="ready"||state==="loading"||(!force&&Date.now()<retryAt))return;
    state="loading";paint();const id=++sequence,run=new AbortController();connectController=run;
    const timer=setTimeout(()=>run.abort(),8000);
    try{
      const r=await fetch(endpoint,{headers,signal:run.signal});const j=await r.json();if(id!==sequence)return;
      if(!r.ok||!j.ready){unavailable();return;}
      state="ready";paint();
    }catch{if(id===sequence)unavailable();}
    finally{clearTimeout(timer);if(connectController===run)connectController=null;}
  }
  function saveConsent(value){
    consent=value;try{localStorage.setItem(keyConsent,value);}catch{}
    consentBox?.remove();consentBox=null;
    if(value==="allow"){retryAt=0;start(true);}else stop();
  }
  function showConsent(fromSettings=false){
    if(consentBox?.isConnected){if(fromSettings)consentBox.scrollIntoView({block:"nearest"});return;}
    const box=document.createElement("div");box.className="g-msg g-bot g-ai-consent";box.setAttribute("role","group");box.setAttribute("aria-label","Обработка вопросов");
    const title=document.createElement("strong");title.textContent="Улучшенные ответы";
    const p=document.createElement("p");p.textContent="Для работы нейросети текст вопроса (до 200 символов) и выбранные карточки отправляются на сервер музея. Не вводите личные данные. Можно пользоваться Нейрогидом без передачи вопросов.";
    const actions=document.createElement("div");actions.className="g-ai-actions";
    for(const [value,label] of [["allow","Разрешить"],["deny","Без передачи"]]){
      const button=document.createElement("button");button.type="button";button.dataset.consent=value;button.textContent=label;button.addEventListener("click",()=>saveConsent(value));actions.append(button);
    }
    if(consent){const current=document.createElement("small");current.textContent=consent==="allow"?"Сейчас передача разрешена.":"Сейчас передача отключена.";box.append(title,p,current,actions);}
    else box.append(title,p,actions);
    consentBox=box;log.prepend(box);if(fromSettings)box.scrollIntoView({block:"start"});else log.scrollTop=0;
  }
  const menu=modes.querySelector(".g-mode-menu");
  if(menu){
    const settings=document.createElement("button");settings.type="button";settings.className="g-ai-settings";settings.textContent="Обработка вопросов";
    settings.addEventListener("click",()=>{const details=settings.closest("details");if(details)details.open=false;showConsent(true);consentBox?.querySelector("button")?.focus({preventScroll:true});});
    menu.append(settings);
  }
  function opened(){if(panel.hidden)return;if(consent===null)showConsent();else if(consent==="allow")start();}
  new MutationObserver(opened).observe(panel,{attributes:true,attributeFilter:["hidden"]});
  window.addEventListener("storage",e=>{
    if(e.key!==keyConsent&&e.key!==null)return;
    const next=e.newValue==="allow"||e.newValue==="deny"?e.newValue:null;
    if(next===consent)return;consent=next;stop();consentBox?.remove();consentBox=null;opened();
  });
  opened();
  const clean=x=>String(x??"").replace(/\s+/g," ").trim();
  const stem=x=>clean(x).toLowerCase().replace(/ё/g,"е").split(/[^а-яa-z0-9]+/).filter(w=>w.length>=4&&!/^(како|каки|расс|пока|нагр|орде|меда|можн|пожал|этот|этом|кото|вруч|срав|чем|почему)/.test(w)).map(w=>w.slice(0,4));
  function records(question, fallback, topic){
    const parsed=document.createElement("div");parsed.innerHTML=fallback;
    if(/Уточните, какую награду|Назовите две награды/i.test(parsed.textContent))return [];
    const direct=[...parsed.querySelectorAll("[data-open],[data-exhibit]")].map(e=>e.dataset.open||e.dataset.exhibit).filter(id=>byId[id]);
    const q=stem(question), follow=/^(а |и |чем |почему |когда |сколько |какие |как |за что )?(он|она|они|его|ее|их|у него|у нее|у них|эт[аои]|отлича)/i.test(question.replace(/ё/g,"е"));
    searchIndex ||= AWARDS.map(a=>({a,title:new Set(stem(a.name)),body:new Set(stem([a.look,a.statute,a.history,a.fact,a.est].join(" ")))}));
    const ranked=searchIndex.map(({a,title,body})=>({a,score:q.reduce((s,w)=>s+(title.has(w)?5:body.has(w)?1:0),0)})).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.a.id);
    // Keep comparison questions and ambiguity grounded in the guide's established search.
    const ids=[...new Set([...direct.slice(0,3),...ranked,...(follow?[...lastCards,topic?.id]:[]),...(topic&&direct.includes(topic.id)?[topic.id]:[])])].filter(id=>byId[id]).slice(0,2);
    return ids.map(id=>byId[id]);
  }

  async function answer(question,fallback,topic){
    if(consent!=="allow")return null;
    if(state==="offline"||state==="off")start();
    if(state!=="ready"||controller||/маршрут|экскурси|викторин|кител|мундир|3d|3д|модел/i.test(question))return null;
    const cards=records(question,fallback,topic);if(!cards.length)return null;
    if(/Сравнение наград/.test(fallback)&&!/(сравни|разниц|отлича|сопостав)/i.test(question))return null;
    const key=JSON.stringify([question.slice(0,200),cards.map(a=>a.id)]);
    const hit=answerCache.get(key);
    if(hit&&Date.now()-hit.time<300000){answerCache.delete(key);answerCache.set(key,hit);lastCards=hit.result.cards.map(a=>a.id);return hit.result;}
    if(hit)answerCache.delete(key);
    const id=sequence;const run=new AbortController();controller=run;const timer=setTimeout(()=>run.abort(),10000);
    try{
      const response=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({question:question.slice(0,200),ids:cards.map(a=>a.id)}),signal:run.signal});
      if(id!==sequence)return null;
      if(!response.ok){if(response.status===422)return null;unavailable();return null;}
      const j=await response.json();const selected=cards.filter(a=>Array.isArray(j.ids)&&j.ids.includes(a.id));
      if(!selected.length||typeof j.text!=="string"||!j.text.trim())return null;
      lastCards=selected.map(a=>a.id);
      const result={text:j.text.slice(0,1600),cards:selected};
      answerCache.set(key,{time:Date.now(),result});if(answerCache.size>32)answerCache.delete(answerCache.keys().next().value);
      return result;
    }catch{if(id===sequence){unavailable();}return null;}
    finally{clearTimeout(timer);if(controller===run)controller=null;}
  }
  window.museumAI={answer};
})();