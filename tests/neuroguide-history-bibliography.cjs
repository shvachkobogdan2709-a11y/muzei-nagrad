const assert=require("node:assert/strict");
const fs=require("node:fs");
const {createMuseumHistoryGuide,createMuseumBibliography}=require("../assets/neuroguide-ai.js");
const guide=createMuseumHistoryGuide();
const allAwardEntries=require("../assets/museum-award-sources.js").sourceEntries();
const historyEntries=guide.sourceEntries();
const entries=[...allAwardEntries,...historyEntries];
assert.equal(historyEntries.length,guide.sourceCount);
assert.equal(new Set(historyEntries.map(e=>e.url)).size,historyEntries.length);
assert.equal(new Set(allAwardEntries.map(e=>e.url)).size,allAwardEntries.length);
const pages=["index.html","exhibition.html","guides.html","heroes.html","quiz.html","sources.html","timeline.html","tours.html"];
const oldLinks=filename=>{
  const html=fs.readFileSync(filename,"utf8");
  const section=html.match(/<section\b[^>]*id="sources"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(section,filename+" contains the fallback source section");
  assert.match(html,/neuroguide-ai\.js\?v=bibliography-2/);
  return [...section.matchAll(/<a\s+href="(https:\/\/[^"]+)"[^>]*>([^<]+)<\/a>/g)].map(([,url,title])=>({url,title}));
};
const legacy=oldLinks("sources.html");
assert.equal(legacy.length,4);
const bibliography=createMuseumBibliography(entries,legacy);
const union=new Set([...entries,...legacy].map(e=>e.url));
const actual=bibliography.categories.flatMap(c=>c.entries);
assert.equal(bibliography.total,union.size);
assert.equal(actual.length,union.size);
assert.deepEqual(new Set(actual.map(e=>e.url)),union);
// Static URL validation does not establish that a remote page is online.
for(const e of actual){
 const url=new URL(e.url);
 assert.equal(url.protocol,"https:",e.url);
 assert(!url.username&&!url.password&&url.hostname,e.url);
 assert(e.title.trim(),e.url);
}
const awardSources=require("../assets/museum-award-sources.js");
for(const [id,url] of [
 ["personal-courage","https://rosguard.gov.ru/uploads/2023/01/19893.pdf#page=9"],
 ["stalingrad","https://ar.culture.ru/ru/subject/medal-za-oboronu-stalingrada-4"]
]){
 assert(awardSources.forAward(id).some(e=>e.url===url),id);
 assert(actual.some(e=>e.url===url),url);
}
assert(!actual.some(e=>e.url.includes("history.lexdev.ru/blog/post/istoriya-nagrady-orden-za-lichnoe-muzhestvo")||e.url.includes("medal-za-oboronu-stalingrada-p-p-moskalenka")));
console.log("PASS bibliography URL syntax and two repaired reference links",actual.length);

assert.equal(bibliography.categories.length,5);
assert(bibliography.categories.every(c=>c.entries.length));
for(const file of pages)assert.deepEqual(oldLinks(file),legacy);
for(const old of legacy)assert.equal(actual.find(e=>e.url===old.url)?.title,old.title);
const future=createMuseumBibliography([...entries,{id:"future",title:"Будущая публикация",url:"https://example.org/future"}],legacy);
assert.equal(future.total,bibliography.total+1);
assert(future.categories.some(c=>c.entries.some(e=>e.id==="future")));
console.log("PASS bibliography union, exact coverage, no duplicates, legacy links, all seven entry pages, and automatic future additions",bibliography.total);

for(const e of allAwardEntries.filter(e=>e.locators?.length)){
 const entry=actual.find(x=>x.url===e.url);
 assert(entry);for(const l of e.locators)assert(entry.locators.includes(l));
}
const locatorExample=allAwardEntries.find(e=>e.locators?.length);
const locatorMerged=createMuseumBibliography([locatorExample,{...locatorExample,locators:["Дополнительный реквизит"]}],[{url:locatorExample.url,title:"Существующая ссылка"}]).categories.flatMap(c=>c.entries)[0];
assert.deepEqual(locatorMerged.locators,[...locatorExample.locators,"Дополнительный реквизит"]);
assert.equal(locatorMerged.title,"Существующая ссылка");
console.log("PASS archival locator preservation during library deduplication and legacy merge");

// The St Stanislaus source is a historic postcard, not a physical decoration.
const stanislaus=awardSources.forAward("imp-stanislav").find(e=>e.url==="https://www.prlib.ru/item/355260");
assert(stanislaus && stanislaus.kind==="archive" && stanislaus.scope.includes("не музейный экземпляр"));
assert(actual.some(e=>e.url===stanislaus.url));
assert(!actual.some(e=>e.url==="https://www.prlib.ru/node/355260"));
assert(awardSources.render("imp-stanislav").includes("Историческая открытка"));
console.log("PASS St Stanislaus postcard source classification");

// Confirm that both newly sourced records reach the exhibit and aggregate library.
for (const [id,type,value] of [["hammer","archive","ГА РФ. Ф. Р-7523, оп. 67асс, д. 56, л. 2"],["labour-valor","account","КП 3732; инв. 373"]]) {
 const source=awardSources.forAward(id).find(e=>e.locator?.value===value);
 assert(source && source.locator.type===type,id);
 assert(awardSources.render(id).includes(value),id);
 assert(actual.find(e=>e.url===source.url)?.locators.some(l=>l.includes(value)),id);
}
console.log("PASS two new archival and museum-account locators");


// Confirm the catalog-backed locators reach the exhibit and aggregate library.
for (const [id,type,value] of [["friendship","archive","ГА РФ. Ф. Р-7523. Оп. 116. Д. 116. Л. 101"],["labour-glory","archive","Ф. Р-3525. Оп. 2. Д. 148"],["virgin","archive","Ф. 4012. Оп. 20. Д. 8. Л. 1, 1об."],["drowning","archive","Ф. Р-301. Оп. 4. Д. 1. Л. 6"],["service","accession","КП 22121/1"],["border","account","АОМ 7675/4"],["rf-andrew","archive","Ф. 8. Оп. 1. Д. 8"],["rf-honour","archive","Ф. 8. Оп. 1. Д. 7"],["rf-friendship","archive","Ф. 8. Оп. 1. Д. 7"],["rf-pushkin","archive","Ф. 8. Оп. 1. Д. 9"],["rf-rescue","archive","Ф. 8. Оп. 1. Д. 7"],["rf-otvaga","archive","Ф. 8. Оп. 1. Д. 5"],["rf-defender","archive","Ф. 8. Оп. 1. Д. 3"],["rf-suvorov-medal","archive","Ф. 8. Оп. 1. Д. 4"]]) {
 const source=awardSources.forAward(id).find(e=>e.locator?.value===value);
 assert(source && source.locator.type===type,id);
 assert(awardSources.render(id).includes(value),id);
 assert(actual.find(e=>e.url===source.url)?.locators.some(l=>l.includes(value)),id);
}
const transition=awardSources.forAward("personal-courage").find(e=>e.url==="https://yeltsin.ru/archive/act/36516/");
assert(transition && !transition.locator && transition.scope.includes("не к награждению в СССР"));
console.log("PASS fourteen formal locators and transitional-period qualification");

// Link audit pass 3: canonical reachable award page and precise source scope.
const suvorovUrl="https://www.victorymuseum.ru/about/museum-collection/numismatics/orden-suvorova-ii-stepeni/";
assert(awardSources.forAward("suvorov").some(e=>e.url===suvorovUrl));
assert(actual.some(e=>e.url===suvorovUrl));
assert(!actual.some(e=>e.url===suvorovUrl.replace("www.","")));
for(const id of ["imp-george-cross","imp-george-medal"]){
 const entry=awardSources.forAward(id).find(e=>e.url==="https://catalog.sammlung.ru/?page_id=4441");
 assert(entry?.title.includes("Георгиевская медаль в годы Первой мировой войны"));
 assert(entry.scope.includes("медал"));
}
assert(awardSources.forAward("imp-george-cross").find(e=>e.url==="https://catalog.sammlung.ru/?page_id=296").scope.includes("ЖМ и БМ"));
console.log("PASS museum link replacement and accurate Sammlung source scope");

// Link audit pass 4: same document and same catalogue object, precise labels.
const decree442="https://www.consultant.ru/document/cons_doc_LAW_3257/";
for(const id of ["friendship","rf-friendship"]){const e=awardSources.forAward(id).find(e=>e.url===decree442);assert(e?.scope.includes("Не действующее положение"));}
assert(!actual.some(e=>e.url==="https://base.garant.ru/5138890/"||e.url==="https://collectiononline.kreml.ru/en/entity/OBJECT/12802"));
assert(actual.some(e=>e.url==="https://collectiononline.kreml.ru/entity/OBJECT/12802"));
assert(actual.some(e=>e.url===decree442));
assert(historyEntries.find(e=>e.url==="https://www.metmuseum.org/art/collection/search/256217")?.title.includes("кольцо"));
assert(awardSources.forAward("rf-combat-dist").some(e=>e.title.includes("28.11.2026")));
console.log("PASS fourth link audit canonical objects, historical act and label corrections");


// Every unique address gets a consistent citation built only from supplied metadata.
for(const e of actual){
 const d=e.description;
 assert(d && d.title && d.type && d.site && d.metadata && d.citation,e.url);
 assert.equal(d.url,e.url);
 assert.equal(d.site,new URL(e.url).hostname.replace(/^www\./,""));
 assert(d.citation.includes("URL: "+e.url)&&d.citation.includes("[Электронный ресурс]"));
 const page=new URL(e.url).hash.match(/^#page=(\d+)$/)?.[1]||"";
 assert.equal(d.page,page,e.url);
 if(page)assert(d.citation.includes("Указатель страницы в ссылке: "+page));
 else assert(!d.citation.includes("Указатель страницы в ссылке: "));
 for(const locator of e.locators||[])assert(d.locators.includes(locator)&&d.citation.includes(locator));
 for(const label of e.titles||[])assert(d.titles.includes(label.replace(/\s+/g," ").trim()));
}
// A URL shared by multiple awards or guide topics retains the labels from every source.
const byUrl=new Map(actual.map(e=>[e.url,e]));
for(const e of allAwardEntries){
 for(const reference of e.references){
  const merged=byUrl.get(e.url);
  assert(merged.references.some(r=>r.awardId===reference.awardId&&r.title===reference.title));
  assert(merged.titles.includes(reference.title));
  assert(merged.kinds.includes(reference.kind));
 }
}
for(const e of historyEntries)assert(byUrl.get(e.url).titles.includes(e.title));
for(const e of legacy)assert(byUrl.get(e.url).titles.includes(e.title));
const shared=createMuseumBibliography([
 {id:"award-a-0",url:"https://example.org/shared#page=3",title:"Первое описание",category:0,kind:"law",locators:["Ф. 1"]},
 {id:"award-b-0",url:"https://example.org/shared#page=3",title:"Второе описание",category:1,kind:"museum",locators:["КП 2"]}
],[{url:"https://example.org/shared#page=3",title:"Существующая ссылка"}]).categories.flatMap(c=>c.entries)[0];
assert.deepEqual(shared.description.titles,["Существующая ссылка","Первое описание","Второе описание"]);
assert.deepEqual(shared.description.locators,["Ф. 1","КП 2"]);
assert(shared.description.type.includes("Нормативный")&&shared.description.type.includes("Музейная"));
for(const file of pages){
 const html=fs.readFileSync(file,"utf8");
 assert.match(html,/museum-award-sources\.js\?v=12-bibliography-20270101/);
 assert.match(html,/neuroguide-ai\.js\?v=bibliography-2-unified-20270101/);
}
assert(awardSources.render("imp-anna").includes("reference-bibliography"));
console.log("PASS uniform descriptions for every source, original aliases, types, URL fragments and archival locators",actual.length);


// Exercise real render/filter logic against a lightweight DOM contract, no network.
class TestNode{
 constructor(tag,text=""){this.tagName=tag;this.textContent=text;this.value="";this.children=[];this.dataset={};this.events={};this.attributes={};}
 append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
 setAttribute(name,value){this.attributes[name]=value;}
 getAttribute(name){return this.attributes[name]??null;}
 addEventListener(name,fn){this.events[name]=fn;}
 cloneNode(){return new TestNode(this.tagName,this.textContent);}
 replaceWith(...nodes){const p=this.parentElement,i=p.children.indexOf(this);p.children.splice(i,1,...nodes);for(const n of nodes)n.parentElement=p;}
 querySelectorAll(selector){
  const matches=n=>selector==="a[href]"?n.tagName==="a"&&(n.href||n.attributes.href):selector==="[data-museum-bibliography]"?Object.hasOwn(n.dataset,"museumBibliography"):selector.startsWith(".")?(n.className||"").split(" ").includes(selector.slice(1)):n.tagName===selector;
  const walk=n=>n.children.flatMap(c=>[...(matches(c)?[c]:[]),...walk(c)]);
  return walk(this);
 }
 querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
}
const section=new TestNode("section"),panel=new TestNode("div"),lead=new TestNode("p");
lead.className="lead";section.append(lead,panel);panel.append(new TestNode("h3"));
for(const e of legacy){const link=new TestNode("a",e.title);link.setAttribute("href",e.url);panel.append(link);}
section.ownerDocument={createElement:tag=>new TestNode(tag)};
require("../assets/neuroguide-ai.js").renderMuseumBibliography(section,entries);
const root=section.querySelector("[data-museum-bibliography]");
assert.equal(root.dataset.sourceTotal,String(bibliography.total));
assert.equal(root.querySelectorAll("li").length,bibliography.total);
assert.equal(root.querySelectorAll(".mb-citation").length,bibliography.total);
for(const citation of root.querySelectorAll(".mb-citation"))assert(citation.querySelector("p").textContent.includes("URL: https://"));
const search=root.querySelector(".mb-search"),status=root.querySelector(".mb-status");
for(const phrase of ["неопределённость даты учреждения ордена","ФН-507"]){
 search.value=phrase;search.events.input();assert.match(status.textContent,/Найдено [1-9]/,phrase);
}
search.value="несуществующееслово123";search.events.input();assert.match(status.textContent,/Ничего не найдено/);
search.value="";search.events.input();assert(status.textContent.includes(String(bibliography.total)));
assert(root.querySelectorAll("li").every(li=>!li.hidden));
require("../assets/neuroguide-ai.js").renderMuseumBibliography(section,entries);
assert.equal(section.querySelectorAll("[data-museum-bibliography]").length,1);
console.log("PASS bibliography DOM contract, all citations, alias/locator search, empty search and idempotent render");

const rfIds=["rf-hero","rf-hero-labour","rf-mother","rf-andrew","rf-merit","rf-nevsky","rf-catherine","rf-honour","rf-friendship","rf-pirogov","rf-george","rf-george-cross","rf-courage","rf-otvaga","rf-suvorov-medal","rf-bravery","rf-pushkin","rf-luka","rf-rescue","rf-defender","rf-fellowship","rf-combat-dist"];
assert.equal(rfIds.length,22);
for(const id of rfIds){
 const norm=awardSources.normativeForAward(id);assert(norm,id);assert.equal(norm.checkedOn,"01.01.2027");assert(awardSources.forAward(id).some(x=>x.url===norm.url&&x.kind==="law"),id);assert(awardSources.render(id).includes("Нормативная база (сверка 01.01.2027)"),id);assert(awardSources.render(id).includes(norm.url),id);
}
assert.equal(awardSources.normativeForAward("imp-anna"),null);
assert.match(awardSources.normativeForAward("rf-merit").edition,/24\.12\.2026/);
assert.match(awardSources.normativeForAward("rf-defender").note,/ограничен расписанием/);
assert.match(awardSources.normativeForAward("rf-combat-dist").note,/не изменяют/);
assert.match(awardSources.forAward("rf-andrew").find(x=>x.url.includes("minjust.gov.ru")).scope,/19\.06\.2020/);
console.log("PASS normative audit for 22 modern awards, source roles, access caveats and card rendering");
