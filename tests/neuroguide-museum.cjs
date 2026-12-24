"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {MUSEUM_PROFILE,createMuseumInfoGuide}=require("../assets/neuroguide-museum.js");
const guide=createMuseumInfoGuide(MUSEUM_PROFILE,()=>({awards:87,halls:14,eras:3,team:[{name:"Экскурсовод",role:"Команда музея"}]}));
let tested=0;
function check(query,id,context,hasExhibit=false){
  const ans=guide.answer(query,{context,hasExhibit});
  assert.equal(ans?.id??null,id,query);
  if(ans){assert.ok(ans.text.length>0,query);assert.ok(ans.sources.length>0,query);}
  tested++;return ans;
}
for(const q of ["Кто основал этот музей?","Кем основан музей?","Кто создал наш школьный музей?","Кто основатель музея?","Чья инициатива была открыть музей?","Кто организовал музей?","Кто основал музей наград?"]){
  assert.match(check(q,"founder").text,/Богдан Евгеньевич Швачко/);
}
for(const q of ["Когда открылся музей?","Когда был основан музей?","Когда появился музей?","В каком году создан музей?","Сколько лет музею?"]){
  assert.match(check(q,"opening").text,/пока не указана/);
}
check("А в каком году?","opening","founder");
check("Кто его основал?","founder","overview");
check("А кто он такой?","leader","founder");
check("Кто руководит музеем?","leader");
check("Кто такой Швачко?","leader");
check("Кто проводит экскурсии?","team");
check("Какие экскурсоводы?","team");
check("Расскажи о музее","overview");
check("Для чего создан музей?","purpose");
check("Где находится музей?","location");
check("Как посетить музей?","visit");
check("Когда работает музей?","visit");
check("Какие экскурсии есть?","tours");
const collection=check("Какие залы есть в музее?","collection");
assert.match(collection.text,/87/);assert.match(collection.text,/14/);
check("Сколько наград в музее?","collection");
assert.match(check("Кто создал цифровой музей?","digital").text,/нет отдельно подтверждённого имени/);
check("А в каком году?","digital","digital");
check("Кто создал сайт?","digital");
for(const q of ["За что давали орден Славы?","Кто придумал награды?","Когда учредили орден?","Что учредили в 1943 году?","Кто основал школу?","Кто директор школы?","Какой домашний адрес руководителя музея?","Какой материал?"]){check(q,null,"founder");}
check("Когда? ",null,null,true);
const html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
assert.match(html,/Основатель и руководитель музея, учитель истории/);
assert.match(html,/assets\/neuroguide-museum\.js\?v=1/);
assert.match(html,/answer\.includes\('data-museum-answer='\)\?null:await window\.museumAI/);
assert.match(html,/museumContext=museum\.id;guideTopic=null;guidePair=null/);
console.log("Museum knowledge and routing: "+tested+" checks passed; site integration verified.");
