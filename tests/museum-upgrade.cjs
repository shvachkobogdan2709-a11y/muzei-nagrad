const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const html=fs.readFileSync("index.html","utf8");
const sources=require("../assets/museum-award-sources.js");
const data=html.slice(html.indexOf("const ERAS ="),html.indexOf("];",html.indexOf("const AWARDS ="))+2);
const models=html.slice(html.indexOf("const awardModelSources ="),html.indexOf("function suvorovDemoHTML"));
const ids={},buttons={},timers=new Map(),reports=[],marked=[];let dialog,seq=0,now=0;
class El{
 constructor(tag){this.tagName=tag.toUpperCase();this.attributes={};this.events={};this.dataset={};this.children=[];this.hidden=false;this.open=false;this.isConnected=true;this.complete=false;this.classList={add(){},remove(){},toggle(){}};}
 set innerHTML(val){if(this.tagName==="DIALOG"){for(const m of val.matchAll(/id="(ngt[^"]+)"/g))ids[m[1]]=new El("div");for(const m of val.matchAll(/data-ngt="([^"]+)"/g))buttons[m[1]]=new El("button");ids.ngtRoute=new El("select");}else if(val.includes("<svg"))this.children.push(new El("svg"));}
 querySelector(s){if(s.startsWith("#"))return ids[s.slice(1)];if(s.startsWith('[data-ngt="'))return buttons[s.split('"')[1]];return this.children.find(e=>e.tagName===s.toUpperCase())||null;}
 addEventListener(n,f){(this.events[n]??=[]).push(f);}
 emit(n,e){for(const f of this.events[n]||[])f(e);}
 setAttribute(n,v){this.attributes[n]=String(v);}
 getAttribute(n){return this.attributes[n];}
 removeAttribute(n){delete this.attributes[n];}
 append(...c){this.children.push(...c);}
 replaceChildren(...c){this.children=c;}
 focus(){}
 closest(){return null;}
 getContext(){return {getExtension(){return null;}};}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit("close",{});}
}
const document=new El("document");document.body=new El("body");document.createElement=tag=>{const el=new El(tag);if(tag==="dialog")dialog=el;return el;};document.createTextNode=t=>({textContent:t});document.getElementById=()=>null;
const window=new El("window");window.museumTourVoice=(t,finish)=>{reports.push(t);finish(true);return Promise.resolve()};window.museumStopSpeak=()=>{};window.museumStopRec=()=>{};
window.loadMuseumModelViewer=()=>Promise.resolve();
const sandbox={document,window,Image:class {},matchMedia:()=>({matches:false}),localStorage:{getItem:()=>null},setTimeout:(fn,delay)=>{timers.set(++seq,{fn,at:now+delay});return seq;},clearTimeout:id=>timers.delete(id),console,markSeen:id=>marked.push(id),emblem:()=>"<svg></svg>",openAward:id=>{sandbox.opened=id}};
const sharedDateRules=html.slice(html.indexOf("const hallById="),html.indexOf("let era=",html.indexOf("const hallById=")));
vm.createContext(sandbox);vm.runInContext(data+models+";"+sharedDateRules+";const byId=Object.fromEntries(AWARDS.map(a=>[a.id,a]));const routeOrder=()=>HALLS.flatMap(h=>AWARDS.filter(a=>a.hall===h.id));",sandbox);
const awardIds=vm.runInContext("AWARDS.map(a=>a.id)",sandbox);
assert.equal(awardIds.length,83);for(const id of awardIds){assert(sources.forAward(id).length,id);assert(sources.forAward(id).every(r=>r.url.startsWith("https://")&&r.scope),id);assert(sources.render(id).includes("award-reference"));}
const referenceCount=sources.sourceEntries().length;assert(referenceCount>118);assert.equal(new Set(sources.sourceEntries().map(r=>r.url)).size,referenceCount);
const checked=vm.runInContext("Object.fromEntries(AWARDS.map(a=>[a.id,a]))",sandbox);
assert.equal(checked["imp-rescue"].year,1809);assert.match(checked["imp-andrew"].est,/проект статута — 1720/);assert.match(checked["imp-george"].statute,/выслугу/);assert.match(checked["imp-george-medal"].history,/1878/);assert.match(checked["imp-stanislav"].look,/двуглавыми/);assert.match(checked["kiev"].look,/Верховного Совета/);assert.match(checked["labour-glory"].material,/Серебро/);assert.equal(checked["rf-catherine"].est,"3 мая 2012");assert.equal(checked["rf-pirogov"].est,"19 июня 2020");assert.equal(checked["rf-luka"].est,"19 июня 2020");assert.equal(checked["rf-defender"].est,"2 июля 1992");assert(!checked["imp-andrew"].audio&&!checked["rf-andrew"].audio);
// Additional degree/variant evidence, following the first concurrent audit.
assert.match(checked["imp-stanislav"].look,/Ранее у II степени могла быть звезда/);
assert.match(checked["imp-george"].look,/I класс включал.*II.*III.*IV/);
assert.match(checked["lenin"].history,/не менее четырёх типов/);
assert.match(checked["imp-george-medal"].look,/Временного правительства 1917 года/);
assert.match(checked["rf-merit"].look,/82 и 72 мм/);
assert.match(checked["rf-george"].look,/четырёхлучевую звезду размером 82 мм/);
const catalog=JSON.parse(fs.readFileSync("supabase/functions/museum-neuroguide-own-test/catalog.json","utf8"));
assert.equal(checked["rf-george-cross"].officialName,"Знак отличия ордена Святого Георгия — Георгиевский Крест");
assert.match(checked["rf-andrew"].statute,/руководителей иностранных государств/);
assert.match(checked["rf-pushkin"].statute,/20 лет/);
assert.match(checked["rf-suvorov-medal"].statute,/результаты подготовки/);
assert.equal(checked["rf-hero-labour"].officialName,"Золотая медаль «Герой Труда Российской Федерации»");
assert.match(checked["rf-mother"].fact,/десятому ребёнку/);
assert.match(checked["rf-nevsky"].statute,/организаций/);
assert.match(checked["rf-pirogov"].statute,/добровольчестве/);
assert.match(checked["rf-bravery"].statute,/лиц без гражданства/);
assert.match(checked["rf-fellowship"].people,/гражданский персонал/);
const reviewed=["imp-andrew","imp-catherine","imp-nevsky","imp-white-eagle","imp-malta","imp-vladimir","imp-anna","imp-stanislav","imp-george","imp-george-cross","imp-george-medal","imp-1812","imp-paris","imp-sevastopol","imp-rescue","gold-star","hammer","lenin","october","labour-banner","friendship","honour","mother","maternal-glory","personal-courage","red-banner","red-star","victory","glory","patriotic","suvorov","kutuzov","nevsky","khmelnitsky","ushakov","nakhimov","service","courage","merit","partisan","border","victory-medal","berlin","koenigsberg","japan","twenty","leningrad","moscow","arctic","caucasus","stalingrad","sevastopol","odessa","kiev","labour-glory","labour-valor","labour-distinction","home-front","virgin","drowning","veteran","rf-hero","rf-hero-labour","rf-mother","rf-andrew","rf-merit","rf-nevsky","rf-catherine","rf-honour","rf-friendship","rf-pirogov","rf-george","rf-george-cross","rf-courage","rf-otvaga","rf-suvorov-medal","rf-bravery","rf-pushkin","rf-luka","rf-rescue","rf-defender","rf-combat-dist","rf-fellowship"];
assert.equal(reviewed.length,83);
for(const id of reviewed){assert(checked[id],id);for(const key of ["name","officialName","est","statute","look","material","people","history","fact","count"])assert.equal(catalog[id][key],checked[id][key],id+" "+key);assert(sources.forAward(id).length,id);}
assert.equal(checked["home-front"].material,"Медь");assert.match(checked["victory"].count,/19 действительных/);assert.match(checked["patriotic"].history,/юбилейном награждении/);assert.equal(checked["rf-courage"].material,"Серебро (без эмали).");assert.match(checked["rf-mother"].material,/бриллиант/);assert.match(checked["rf-bravery"].material,/Серебро/);assert.equal(checked["rf-pushkin"].material,"Серебро");assert.equal(checked["rf-luka"].material,"Серебро");
for(const path of ["index.html","exhibition.html","guides.html","heroes.html","quiz.html","sources.html","timeline.html","tours.html"]){
 const s=fs.readFileSync(path,"utf8");assert(s.includes("museum-award-sources.js?v=12"));assert(s.includes("neuroguide-tour.js?v=11-model-audit-3-1"));assert(s.includes("museum-polish.css?v=2"));assert.equal((s.match(/data-lesson="lesson-/g)||[]).length,4);assert.equal((s.match(/data-tour-route="/g)||[]).length,9);assert(s.includes('tours:"tours.html"'));assert(s.indexOf('id="tours"')<s.indexOf('data-lesson="lesson-'));assert(s.indexOf('data-lesson="lesson-')<s.indexOf('id="tour-guides"'));
 assert.equal(s.slice(s.indexOf("const AWARDS ="),s.indexOf("const METALS =")),html.slice(html.indexOf("const AWARDS ="),html.indexOf("const METALS =")));assert(!s.includes("В каком году учреждена награда"));assert(!s.includes("Её учредили в ${a.year}"));
 for(const m of s.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
}
const tour=fs.readFileSync("assets/neuroguide-tour.js","utf8");
assert(tour.includes("включая предшествующий орден РСФСР"));
const lessons=JSON.parse(tour.match(/const lessons=(\[[^\n]+\]);/)[1]);
assert.equal(lessons.length,4);for(const l of lessons){assert.equal(l.items.length,l.questions.length);assert(l.items.every(id=>awardIds.includes(id)));assert(l.goal&&l.end);}
vm.runInContext(tour,sandbox);
const click=act=>{const b=buttons[act];b.dataset.ngt=act;dialog.emit("click",{target:{closest:()=>b}})};
const open=id=>{const b=new El("button");if(id)b.dataset.tourRoute=id;document.emit("click",{target:{closest:()=>b},preventDefault(){}})};
const select=r=>{ids.ngtRoute.value=r;ids.ngtRoute.emit("change",{});};
function tick(){if(!timers.size)throw Error("No scheduled event");const [id,t]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];timers.delete(id);now=t.at;t.fn();}
assert.equal(ids.ngtRoute.children.length,2);assert.deepEqual(ids.ngtRoute.children.map(g=>g.children.length),[5,4]);assert.equal(ids.ngtVisual.children.length,0);
open();assert.equal(dialog.open,true);assert.equal(ids.ngtPhase.textContent,"Вступительное слово");click("play");assert.match(reports[0],/^Здравствуйте! Добро пожаловать/);assert.match(reports[0],/трём эпохам/);tick();assert.match(ids.ngtAward.textContent,/Андрея Первозванного/);click("play");assert.equal(timers.size,0);
for(const [id,n] of [["overview",9],["empire",15],["ussr",46],["rf",22],["all",83]]){click("close");open(id);assert.equal(ids.ngtRoute.value,id);assert.equal(ids.ngtLesson.hidden,true);assert.equal(buttons.auto.getAttribute("aria-pressed"),"true");assert(ids.ngtCount.children.some(c=>String(c.textContent).includes(String(n))));}
for(const l of lessons){
 click("close");open(l.id);assert.equal(ids.ngtRoute.value,l.id);assert.equal(ids.ngtLesson.textContent,l.goal);assert.match(ids.ngtNarration.textContent,/Цель учебной экскурсии/);assert.equal(buttons.auto.getAttribute("aria-pressed"),"false");click("next");assert.equal(ids.ngtQuestion.hidden,false);assert(ids.ngtQuestion.textContent.includes(l.questions[1]));click("play");
 let tries=0;while(!buttons.play.textContent.includes("Следующий")&&tries++<12)tick();
 assert(buttons.play.textContent.includes("Следующий"));assert(reports.includes(l.questions[1]));assert(marked.includes(l.items[1]));
}
click("close");assert.equal(dialog.open,false);assert.equal(timers.size,0);
console.log(`PASS: 83 exhibits, ${referenceCount} award references, all eight entry pages, JS syntax, five overview routes and four lessons, intro, manual progression and discussion`);

for(const path of ["index.html","exhibition.html","guides.html","heroes.html","quiz.html","sources.html","timeline.html","tours.html"]){
 const s=fs.readFileSync(path,"utf8"),gallery=s.slice(s.indexOf("function cardHTML(a)"),s.indexOf("function renderHalls()"));
 assert(gallery.includes('<img src="${a.photo}"'));assert(!gallery.includes('reconstruction'));assert(!gallery.includes('data-masked'));
 assert(s.includes('photo:"assets/award-reference/kutuzov-i-mmk.jpg"'));assert(s.includes('"kutuzov": "models/ussr/kutuzov-relief-v2.glb"'));assert(s.includes('File:Order_of_Mikhail_Kutuzov_1st_class_2nd_type.png'));
}

const rf=fs.readFileSync("rf.html","utf8");
const rfSource=rf.match(/<script>([\s\S]*?)<\/script>/)[1];
const rfCtx=vm.createContext({location:{search:""},URLSearchParams});
vm.runInContext(rfSource.slice(0,rfSource.indexOf("function selectionEntries"))+"\n globalThis.test={scene,byId,seniority};",rfCtx);
const {scene,byId:rfIds,seniority}=rfCtx.test;
assert.equal(new Set(seniority).size,22);
const selection=(id,n=0)=>({a:rfIds[id],v:rfIds[id].grades[n],n});
const orderedScene=scene([selection("rf-luka"),selection("rf-courage"),selection("rf-otvaga"),selection("rf-combat-dist"),selection("rf-nevsky")]);
const order=[...orderedScene.matchAll(/data-award="([^"]+)"/g)].map(x=>x[1]);
assert.deepEqual(order,["rf-nevsky","rf-courage","rf-otvaga","rf-luka","rf-combat-dist"]);
const starsScene=scene([selection("rf-catherine"),selection("rf-merit",1),selection("rf-george",1),selection("rf-andrew")]);
const stars=[...starsScene.matchAll(/<image[^>]*href="assets\/rf-awards\/([^"]*star[^"]*)\.webp"[^>]*>/g)];
assert.equal(stars.length,4);
assert.deepEqual(stars.map(x=>x[1]),["andrew-star","george-star-1","merit-star-2","catherine-star"]);
assert.equal(new Set(stars.map(x=>x[0].match(/ x="([^"]+)"/)[1])).size>1,true); // varying widths, common center
for(let i=1;i<stars.length;i++)assert(Number(stars[i][0].match(/ y="([^"]+)"/)[1])>Number(stars[i-1][0].match(/ y="([^"]+)"/)[1]));
console.log("PASS RF precedence and vertical order of stars");

// State boundaries, catalogue key dates and the verified full names must stay distinct.
const dateCtx=vm.createContext({});
const dateRules=html.slice(html.indexOf("const hallById="),html.indexOf("let era=",html.indexOf("const hallById=")));
vm.runInContext(data+"\n"+dateRules+"\n globalThis.check={ERAS,AWARDS,awardPeriodLabel,awardYearLabel};",dateCtx);
const chronology=dateCtx.check,ca=Object.fromEntries(chronology.AWARDS.map(a=>[a.id,a]));
assert.match(chronology.ERAS[0].years,/1721–1917/);assert.match(chronology.ERAS[1].years,/1922–1991/);
assert.match(chronology.ERAS[0].lead,/традиционная датировка/);assert.match(chronology.ERAS[1].lead,/30 декабря 1922/);
assert.equal(chronology.awardPeriodLabel(ca["imp-andrew"]),"Русское царство");
assert.equal(chronology.awardPeriodLabel(ca["imp-catherine"]),"Русское царство");
assert.equal(chronology.awardPeriodLabel(ca["red-banner"]),"РСФСР / СССР");
assert.match(chronology.awardYearLabel(ca["imp-andrew"]),/1698 · традиционная дата/);
assert.match(chronology.awardYearLabel(ca["gold-star"]),/1934 · установление звания/);
assert.match(chronology.awardYearLabel(ca["hammer"]),/1938 · установление звания/);
assert.match(ca.twenty.statute,/вольнонаёмному составу/);
assert.match(ca.twenty.statute,/другим лицам/);
for(const id of ["twenty","victory-medal","home-front"]){assert.match(ca[id].officialName,/1941–1945 гг\./);assert.equal(catalog[id].officialName,ca[id].officialName);}
assert.match(html,/первый орден · традиционная дата/);
assert.match(fs.readFileSync("imperial.html","utf8"),/1721–1917 \(истоки наградной системы с 1698\)/);
assert(sources.forAward("imp-andrew").some(r=>r.url==="https://www.prlib.ru/history/619684"));
assert(sources.forAward("red-banner").some(r=>r.url==="https://www.prlib.ru/node/1417130"));
console.log("PASS state periods, predecessor labels, date-event labels, three official names and corrected 1965 criteria");

// Imperial award names and eligibility: historical museum summaries, not complete statutes.
assert.equal(checked["imp-george-medal"].officialName,"Георгиевская медаль");
assert.match(checked["imp-george-medal"].statute,/гражданские лица/);
assert.match(checked["imp-george"].officialName,/Императорский военный орден/);
assert.match(checked["imp-george-cross"].statute,/ратники ополчения/);
assert.match(checked["imp-sevastopol"].statute,/женщинам/);
assert.match(checked["imp-paris"].statute,/кампании 1814 года/);
assert.match(checked["imp-anna"].statute,/прежняя III стала IV/);
assert.match(checked["imp-malta"].statute,/командорский и кавалерский кресты/);
assert.match(checked["imp-1812"].statute,/1816/);
assert(sources.forAward("imp-george-cross").some(r=>r.url.includes("statut-georgievskogo-kresta")));
console.log("PASS imperial historical names, eligibility, sources and all 83 catalogue records");

 
// Soviet hall: statutory distinctions and recipient groups.
assert.equal(checked.hammer.officialName,"Золотая медаль «Серп и Молот»");
assert.match(checked["gold-star"].statute,/грамота/);
assert.match(checked.hammer.statute,/орден Ленина/);
assert.match(checked.lenin.statute,/организации/);
assert.match(checked.honour.est,/22 августа 1988 — переименование; 28 декабря 1988 — новый статут и описание/);
assert.match(checked.mother.statute,/одного года/);
assert.match(checked["maternal-glory"].statute,/семь детей — III степень, восемь — II, девять — I/);
assert.match(checked.khmelnitsky.statute,/партизанского движения/);
assert.match(checked.service.statute,/с III степени/);
assert.match(checked.merit.statute,/лица без советского гражданства/);
assert.match(checked.partisan.statute,/организаторы/);
assert.match(checked.border.statute,/другие граждане/);
assert.match(checked.japan.statute,/вольнонаёмного состава/);
for(const id of ["leningrad","moscow","arctic","caucasus","stalingrad","sevastopol","odessa"])assert.match(checked[id].statute,/гражданским лицам/);
assert.match(checked["home-front"].statute,/науки и культуры/);
assert(sources.forAward("hammer").some(r=>r.url==="https://base.garant.ru/71264136/"));
assert(sources.forAward("partisan").some(r=>r.url.includes("1943_006.pdf")));
assert(sources.forAward("honour").some(r=>r.url.includes("Zaria_Vostoka_1988")));
const sovietIds=Object.keys(checked).filter(id=>!id.startsWith("imp-")&&!id.startsWith("rf-"));
assert.equal(sovietIds.length,46);
for(const id of sovietIds)assert(sources.forAward(id).some(r=>["archive","law","museum"].includes(r.kind)),id);
console.log("PASS Soviet statutory summaries, 46 cards and source attribution");

// Cross-surface consistency: render actual timeline, all four text modes and all 83 virtual-tour stops.
const chronologyUI={tlEras:{},tlTitle:{},tlLead:{},tl:{}};
dateCtx.document={getElementById:id=>chronologyUI[id]};
dateCtx.esc0=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
vm.runInContext("let era;"+html.slice(html.indexOf("function renderTimeline()"),html.indexOf('document.getElementById("tlEras").addEventListener')),dateCtx);
const titleOf=a=>a.officialName||a.name;
const normalize=s=>String(s).replace(/\s+/g," ").trim();
for(const e of chronology.ERAS){
 vm.runInContext("era="+JSON.stringify(e.id)+";renderTimeline()",dateCtx);
 const groups=[...chronologyUI.tl.innerHTML.matchAll(/<li><span class="y">(\d+)<\/span><div class="items">([\s\S]*?)<\/div><\/li>/g)];
 const expected=chronology.AWARDS.filter(a=>chronology.ERAS.find(x=>x.id===vm.runInContext("eraOf(AWARDS.find(a=>a.id==="+JSON.stringify(a.id)+"))",dateCtx)).id===e.id);
 assert.deepEqual(groups.map(g=>Number(g[1])),[...new Set(expected.map(a=>a.year))].sort((a,b)=>a-b));
 for(const a of expected){
  assert(new RegExp("\\b"+a.year+"\\b").test(a.est),a.id+" timeline-key year absent in date field");
  const group=groups.find(g=>Number(g[1])===a.year);
  assert(group[2].includes('data-open="'+a.id+'" title="'+dateCtx.esc0(a.est)+'">'+titleOf(a)),a.id+" timeline title/date mismatch");
 }
 assert.equal((chronologyUI.tl.innerHTML.match(/data-open=/g)||[]).length,expected.length);
}
assert.equal(chronology.awardPeriodLabel(ca["imp-catherine"]),"Русское царство");
assert.match(chronology.awardYearLabel(ca["imp-1812"]),/серебряная медаль/);
assert.match(chronology.awardYearLabel(ca["rf-otvaga"]),/учреждение в РФ/);
dateCtx.esc=dateCtx.esc0;
const modeSource=html.slice(html.indexOf("function modeText("),html.indexOf("function answerAward("));
const modeHelpers=html.slice(html.indexOf("const lc="),html.indexOf("function srcLine("));
vm.runInContext(modeHelpers+modeSource,dateCtx);
for(const a of chronology.AWARDS){
 for(const mode of ["short","full","kid","ref"]){
  const rendered=vm.runInContext("modeText(AWARDS.find(a=>a.id==="+JSON.stringify(a.id)+"),"+JSON.stringify(mode)+")",dateCtx);
  for(const s of [titleOf(a),a.est,a.statute])assert(rendered.includes(dateCtx.esc0(s)),a.id+" "+mode+" lost "+s);
 }
}
vm.runInContext(html.slice(html.indexOf("const thematicTours=["),html.indexOf("let activeTheme")),dateCtx);
const themes=JSON.parse(vm.runInContext("JSON.stringify(thematicTours.map(t=>({id:t.id,items:t.items.map(a=>a.id)})))",dateCtx));
const war=themes.find(t=>t.id==="ww2").items,civil=themes.find(t=>t.id==="civil").items;
for(const id of ["mother","maternal-glory","japan","home-front"])assert(war.includes(id),id);
assert(!war.includes("kiev"));assert(!war.includes("twenty"));
for(const id of ["hammer","imp-rescue","rf-pirogov","rf-hero-labour","rf-mother"])assert(civil.includes(id),id);
assert.equal(new Set(war).size,war.length);
assert.match(ca.twenty.history,/Российской Федерацией в 1993 году/);
assert.match(ca.friendship.fact,/от ордена Дружбы Российской Федерации/);
const openExhibitTour=id=>{const b=new El("button");b.dataset.tourAward=id;document.emit("click",{target:{closest:()=>b},preventDefault(){}})};
for(const a of chronology.AWARDS){
 openExhibitTour(a.id);
 assert.equal(ids.ngtAward.textContent,titleOf(a),a.id);
 assert.equal(ids.ngtYear.textContent,a.est,a.id);
 assert.equal(ids.ngtEra.textContent,chronology.awardPeriodLabel(a),a.id);
 const start=reports.length;click("play");
 let tries=0;while(!buttons.play.textContent.includes("Следующий")&&!buttons.play.textContent.includes("Сначала")&&tries++<12)tick();
 const spoken=normalize(reports.slice(start).join(" "));
 for(const s of [titleOf(a),a.est,a.history,a.statute,a.look,a.fact])if(s)assert(spoken.includes(normalize(s)),a.id+" lost narration field "+s);
 click("close");assert.equal(timers.size,0,a.id);
}
console.log("PASS all 83 timeline items, 332 text-mode responses, 83 complete virtual-tour stops, and thematic route membership");

// Degree and variant descriptions: the catalogue, comparison and tour share the same historical distinctions.
assert.match(checked["imp-catherine"].look,/восьмиконечной звездой/);
assert.match(checked["imp-vladimir"].look,/I и II степени включали восьмиконечную звезду/);
for(const id of ["imp-george-cross","imp-george-medal"]) assert.match(checked[id].look,/I и III степен/);
assert.match(checked["imp-1812"].fact,/не формальные степени/);
assert.match(checked["maternal-glory"].look,/три полосы/);
assert.match(checked.glory.material,/позолотой центрального круга/);
assert.match(checked.service.look,/без подвесной колодки/);
assert.match(checked["labour-glory"].look,/одна, две или три красные полосы/);
assert.match(checked.patriotic.material,/1985 года: серебро, позолота/);
assert.match(checked.partisan.fact,/27 марта 1943 года/);
assert.match(checked["rf-merit"].fact,/обычно награждают от IV к I/);
assert.match(checked["rf-george"].fact,/только последовательно от IV к I/);
assert.match(checked["rf-george-cross"].fact,/только последовательно от IV к I/);
assert.match(checked["rf-bravery"].fact,/от II к I/);
assert.match(checked["rf-nevsky"].look,/не отдельная степень/);
assert.match(rf,/Разновидность с мечами, предусмотренная с 2024 года, в этой примерочной не моделируется/);
assert(!html.includes('src:"service-all.jpg", caption:"Орден трёх степеней с колодками"'));
console.log("PASS sourced degree distinctions, historical variants and comparison wording");

// Catalogue-wide inventory of degree-bearing exhibits and variant distinctions.
const degreeAudit=fs.readFileSync("docs/degree-variant-audit-2026-12-30.md","utf8");
const degreeRows=[...degreeAudit.matchAll(/^\| `([^\x60]+)` \|[^|]*\| (\d+|—) \|/gm)];
assert.equal(degreeRows.length,83);assert.deepEqual(degreeRows.map(m=>m[1]).sort(),Object.keys(checked).sort());
const degreeMap={"imp-catherine": 2, "imp-malta": 3, "imp-vladimir": 4, "imp-anna": 4, "imp-stanislav": 3, "imp-george": 4, "imp-george-cross": 4, "imp-george-medal": 4, "maternal-glory": 3, "glory": 3, "patriotic": 2, "suvorov": 3, "kutuzov": 3, "khmelnitsky": 3, "ushakov": 2, "nakhimov": 2, "service": 3, "partisan": 2, "labour-glory": 3, "rf-merit": 4, "rf-george": 4, "rf-george-cross": 4, "rf-bravery": 2};
assert.equal(degreeRows.filter(m=>m[2]!=="—").length,23);
for(const m of degreeRows)assert.equal(m[2],degreeMap[m[1]]?String(degreeMap[m[1]]):"—",m[1]);
assert.match(checked["imp-malta"].look,/не четвёртая степень/);
assert.match(checked["red-banner"].look,/а не обозначением степени/);
assert.match(checked["nakhimov"].look,/а не с рубинами/);
assert.match(checked["rf-andrew"].look,/не дополнительная степень/);
assert.match(checked["rf-fellowship"].material,/томпак/);
for(const id of ["courage","merit","nevsky","suvorov","kutuzov","labour-valor","labour-distinction","labour-banner"])assert(sources.forAward(id).some(r=>r.url==="https://base.garant.ru/70822540/"),id);
console.log("PASS 83-entry inventory and 23 degree-bearing exhibits, variant descriptions and reference attribution");

const archiveAudit=fs.readFileSync("docs/archival-inventory-audit-2026-12-30.md","utf8");
const archiveIds=[...archiveAudit.matchAll(/^\| `([^`]+)` \|/gm)].map(m=>m[1]);
assert.deepEqual(archiveIds.sort(),Array.from(awardIds).sort());
const locators=Array.from(awardIds).flatMap(id=>sources.forAward(id).filter(r=>r.locator).map(r=>({id,...r})));
const registerCounts=archiveAudit.match(/Промежуточный реестр по (\d+) карточкам\. (\d+) карточ(?:ек|ки|ка) имеют хотя бы один опубликованный реквизит внешнего источника; (\d+) пока не имеют[\s\S]*?Всего (\d+) связ(?:ей|ь|и)/);
assert(registerCounts,"missing register summary");
const coveredCount=new Set(locators.map(r=>r.id)).size;
assert.equal(Number(registerCounts[1]),archiveIds.length);
assert.equal(Number(registerCounts[2]),coveredCount);
assert.equal(Number(registerCounts[3]),archiveIds.length-coveredCount);
assert.equal(Number(registerCounts[4]),locators.length);
const uniqueCount=archiveAudit.match(/\((\d+) различн\S+ запис\S+ с реквизитом:/);
assert(uniqueCount,"missing unique locator count");
assert.equal(Number(uniqueCount[1]),new Set(locators.map(r=>r.url+"|"+r.locator.value)).size);
const locatorRows=archiveAudit.split("\n").filter(l=>/^\| `[^`]+` \|/.test(l));
for(const id of awardIds){
 const row=locatorRows.find(l=>l.startsWith("| `"+id+"` |"));
 assert(row,id);const records=locators.filter(r=>r.id===id);
 assert.equal(!row.includes("Проверенный архивный шифр или инвентарный номер пока не установлен"),records.length>0,id);
 for(const r of records){assert(row.includes(r.locator.value)&&row.includes(r.url),id);}
}
for(const {id,url,locator:l} of locators){
 assert(["archive","fund","inventory","accession","account"].includes(l.type));assert(l.value&&l.institution&&l.detail&&l.basis);
 assert(archiveAudit.includes(l.value)&&archiveAudit.includes(url),id);
 assert(sources.render(id).includes("reference-locator")&&sources.render(id).includes(l.value),id);
}
assert(sources.forAward("victory").some(r=>r.locator?.value.includes("Д. 199")));
assert(sources.forAward("imp-andrew").some(r=>r.locator?.value.includes("93375/518")));
assert(sources.forAward("imp-malta").some(r=>r.locator?.type==="fund"));
assert.match(sources.render("imp-andrew"),/номера школьных предметов не устанавливаются/);
const exhibitionRecord=sources.sourceEntries().find(e=>e.locators?.some(x=>x.includes("Мед.А-3394")));
assert(exhibitionRecord.locators.some(x=>x.includes("Мед.А-12666")));
assert.equal(new Set(exhibitionRecord.locators).size,exhibitionRecord.locators.length);
assert(sources.forAward("rf-hero").some(r=>r.locator?.value==="ОМ-4311"));
assert(sources.forAward("imp-paris").some(r=>/Фрачная миниатюрная копия/.test(r.locator?.detail||"")));
assert(sources.forAward("kiev").some(r=>r.locator?.type==="accession"&&r.locator.value==="Тв.М КП 28161/6"));
assert(sources.forAward("twenty").some(r=>r.locator?.type==="account"&&r.locator.value==="КП-106/4; Н-16/3"));
assert.match(sources.render("kiev"),/Номер книги поступлений/);
assert.match(sources.render("twenty"),/Учётные номера музейного аналога/);
console.log("PASS archival register, linked locators, covered cards, museum analogues and bibliography aggregation",archiveIds.length,locators.length,coveredCount);
