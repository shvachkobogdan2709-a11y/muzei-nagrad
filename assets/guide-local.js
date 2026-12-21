// Optional browser-only semantic search. Standard museum replies always remain available.
(()=>{
 const toggle=document.getElementById("gLocalAI"), info=document.getElementById("gAIInfo");
 const start=document.getElementById("gAIStart"), status=document.getElementById("gAIStatus");
 toggle.hidden=false;
 let worker=null,ready=false,pending=null,timer;
 function label(text){toggle.textContent=text;toggle.setAttribute("aria-label",text);}
 function stop(message){
   clearTimeout(timer);
   worker?.terminate();worker=null;ready=false;
   pending?.(null);pending=null;
   label("ИИ-поиск");status.textContent=message;
   info.hidden=!message;start.textContent="Загрузить ИИ";
 }
 const failed=()=>stop("Не удалось запустить ИИ. Обычный гид продолжает работать.");
 toggle.onclick=()=>{
   if(worker){stop("");return;}
   info.hidden=!info.hidden;
 };
 start.onclick=()=>{
   if(worker){stop("");return;}
   status.textContent="Подготовка загрузки…";start.textContent="Отменить";
   label("Отменить загрузку");
   try{
     const w=worker=new Worker("assets/guide-ai.js?v=1",{type:"module"});
     timer=setTimeout(failed,600000);
     w.onerror=w.onmessageerror=()=>{if(w===worker)failed();};
     w.onmessage=({data})=>{
       if(w!==worker)return;
       if(data.type==="progress"){
         status.textContent=data.pct===100?"Запускаю модель…":"Загрузка модели · "+data.pct+"%";return;
       }
       clearTimeout(timer);
       if(data.type==="ready"){
         ready=true;info.hidden=true;label("ИИ-поиск включён · выключить");
         status.textContent="";return;
       }
       if(data.type!=="answer"||!pending){failed();return;}
       const resolve=pending;pending=null;resolve(data.scores);
     };
     w.postMessage({type:"load"});
   }catch{failed();}
 };
 window.museumSemanticSearch=question=>{
   if(!ready||pending)return null;
   return new Promise(resolve=>{
     pending=resolve;
     timer=setTimeout(()=>stop("Поиск занял слишком много времени. Обычный гид доступен."),20000);
     worker.postMessage({type:"ask",question:question.slice(0,200)});
   });
 };
})();
