/* Museum-owned intent network, hosted on the museum test server. */
(()=>{
  const modes=document.getElementById("gModes"),log=document.getElementById("gLog");
  if(!modes||!log||window.museumAI)return;
  const endpoint="https://ztdvavicravaqhvymwnp.supabase.co/functions/v1/museum-neuroguide-own-test",anon="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp0ZHZhdmljcmF2YXFodnltd25wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwOTg2NTQsImV4cCI6MjExMjY3NDY1NH0.i8bXn5FC5vTXEAAG3hwGArF4JQlaGoUcmypwHAuENuA";
  const headers={apikey:anon,Authorization:"Bearer "+anon,"Content-Type":"application/json"};
  const toggle=document.createElement("button");toggle.type="button";toggle.className="g-mode-link";toggle.id="gAI";modes.querySelector("#gRoutes")?.after(toggle);
  let state="off",sequence=0,controller=null,lastCards=[];
  const answerCache=new Map();let searchIndex=null;
  function paint(){toggle.textContent=({off:"ИИ · выключен",loading:"ИИ · связь…",ready:"ИИ · включён"})[state];toggle.setAttribute("aria-pressed",String(state==="ready"));}
  paint();
  function note(text,action){const box=document.createElement("div");box.className="g-msg g-bot";const p=document.createElement("p");p.textContent=text;box.append(p);if(action){const b=document.createElement("button");b.type="button";b.className="g-mode-link";b.textContent="Подключить ИИ";b.onclick=()=>{b.disabled=true;action();};box.append(b);}log.append(box);log.scrollTop=log.scrollHeight;}
  function stop(){++sequence;controller?.abort();controller=null;state="off";lastCards=[];answerCache.clear();paint();}
  async function start(){if(state!=="off")return;state="loading";paint();const id=++sequence;try{
    const r=await fetch(endpoint,{headers,signal:AbortSignal.timeout(8000)});const j=await r.json();if(id!==sequence)return;
    if(!r.ok||!j.ready){stop();note("Собственная модель ещё не доступна. Обычный музейный режим доступен.");return;}
    state="ready";paint();note("Собственная нейросеть готова. Задайте вопрос о наградах.");
  }catch{if(id===sequence){stop();note("Нейросеть недоступна. Обычный режим работает.");}}}
  toggle.onclick=()=>{if(state!=="off"){stop();note("ИИ выключен. История ИИ очищена.");return;}note("Собственная нейросеть музея не требует скачивания. Вопрос и идентификаторы карточек отправляются тестовому серверу музея; внешние сервисы ИИ не используются. Не вводите личные данные. Обычный режим работает без этой передачи.",start);};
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
      if(!response.ok){if(response.status===422)return null;stop();note("Нейросеть временно недоступна или достигла лимита. Продолжаем в обычном режиме.");return null;}
      const j=await response.json();const selected=cards.filter(a=>Array.isArray(j.ids)&&j.ids.includes(a.id));
      if(!selected.length||typeof j.text!=="string"||!j.text.trim())return null;
      lastCards=selected.map(a=>a.id);
      const result={text:j.text.slice(0,1600),cards:selected};
      answerCache.set(key,{time:Date.now(),result});if(answerCache.size>32)answerCache.delete(answerCache.keys().next().value);
      return result;
    }catch{if(id===sequence){stop();note("Не удалось получить ответ от нейросети. Используется обычный режим.");}return null;}
    finally{clearTimeout(timer);if(controller===run)controller=null;}
  }
  window.museumAI={answer};
})();