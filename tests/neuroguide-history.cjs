const assert=require("node:assert/strict");
const {createMuseumHistoryGuide}=require("../assets/neuroguide-ai.js");
const guide=createMuseumHistoryGuide();
function check(question,id,expected,options){
  const result=guide.answer(question,options);
  assert.equal(result?.id,id,question);
  if(id){assert.match(result.text,expected); assert(result.sources.length>0); for(const [name,url] of result.sources){assert(name);assert.match(url,/^https:\/\//);}}
  return result;
}
assert.equal(guide.topicCount,64);
assert.equal(guide.sourceCount,86);
check("а кто и почему решили вообще выдавать награды","origins",/нет одного известного изобретателя/);
check("а почему?","origins",/Важно различать/);
check("а в России?","russia",/1698/);
check("а в СССР?","ussr",/1918/);
check("а в современной России?","rf",/2010/);
check("а во Франции?","france",/1802/);
check("а в Японии?","japan",/1875/);
check("а в Канаде?","canada",/1967/);
check("а в Польше?","poland",/1705/);
check("а в Великобритании?","britain",/1917/);
check("Как менялась история наград от древности до современности?","timeline",/Средневековье/);
guide.reset();
check("Как развивалась история наград?","timeline",/Средневековье/);
check("как выглядели награды в древности?","antique",/фалеры/);
check("а в Древнем Египте?","egypt",/золото почёта/);
check("а в Древнем Риме?","rome",/фалеры/);
check("Как появились рыцарские ордена?","medieval",/принадлежность/);
check("зачем вообще нужны награды?","purpose",/заслуг/);
check("Что означает символика наград?","symbols",/Универсального значения/);
check("как носить награды?","wear",/Расположение зависит/);
check("Почему у орденов бывают степени?","degrees",/уровни/);
check("Какие награды вручали за труд и в мирное время?","civil",/трудовые/);
check("Кто решает, кому вручить награды?","rules",/статут/);
check("Как устроены наградные системы разных стран?","world",/Единой всемирной/);
check("Какая была первая награда в мире?","origins",/нет одного/);
check("Когда учредили орден Славы?",undefined,null,{specific:true});
check("Почему?",undefined);
check("За что вручали орден Красного Знамени РСФСР?",undefined,null,{specific:true});
check("Какая сегодня погода?",undefined);
check("Где купить награды?",undefined);
check("Сколько наград в музее?",undefined);
check("Какие модели орденов можно вращать в 3D?",undefined);
check("Сочини выдуманную историю наград",undefined);
console.log("PASS historical reference, contextual follow-ups, source links, catalog priority");
// Test the real museum matcher together with the local history resolver.
const fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const catalog=JSON.parse(fs.readFileSync(require("node:path").join(__dirname,"../supabase/functions/museum-neuroguide-own-test/catalog.json"),"utf8"));
const matchCode=html.slice(html.indexOf("const norm=t=>String(t)",html.indexOf("/* ===== ГИД МУЗЕЯ")),html.indexOf("function sentenceWith"));
const context={AWARDS:Object.entries(catalog).map(([id,a])=>({id,name:a.name})),eraOf:a=>a.id.startsWith("imp-")?"empire":a.id.startsWith("rf-")?"rf":"ussr"};
vm.createContext(context);
vm.runInContext(matchCode+';globalThis.specific=raw=>{const q=norm(raw);return matchAward(q,detectEra(q),detectKind(q)).some(m=>m.ratio>=.75)}',context);
guide.reset();
for(const [q,id] of [["а кто и почему решили вообще выдавать награды","origins"],["а в России?","russia"],["а в Японии?","japan"],["Что означает символика наград?","symbols"],["Когда учредили орден Славы?",undefined]]){
  assert.equal(guide.answer(q,{specific:context.specific(q)})?.id,id,q);
}
assert(html.includes("window.museumHistory.answer(raw,{specific,hasExhibit:"));
assert(html.includes("Кто и зачем придумал награды?"));
console.log("PASS integration with real exhibit matcher");
guide.reset();
const pair=guide.answer("Сравни наградные системы СССР и Российской империи");
assert.equal(pair?.id,"comparison");
assert.match(pair.text,/1918/);
assert.match(pair.text,/1698/);
assert(pair.sources.length>=4);
check("А в Японии?","japan",/1875/);
check("А кто их придумал?","japan",/национальную символику/);
console.log("PASS cross-era comparison and follow-up");

// Regression: the title matcher mistakes "георгиевской" for several named exhibits.
guide.reset();
const exact="почему на георгиевской ленте такие цвета?";
const ribbonAnswer=check(exact,"georgeRibbon",/пороховым дымом/,{specific:context.specific(exact)});
assert.match(ribbonAnswer.text,/1769/);
assert.match(ribbonAnswer.text,/1913/);
assert.match(ribbonAnswer.text,/не устанавливает их единственного/);
assert.equal(ribbonAnswer.sources.length,3);
guide.reset();check(exact,"georgeRibbon",/пороховым дымом/,{specific:true});
for(const q of ["Что означают цвета георгиевской ленточки?","Кто придумал Георгиевскую ленту?","Сколько полос у Георгиевской ленты?","Почему георгиевская лента чёрно-оранжевая?","Расскажи о ленте георгиевской"]){
  guide.reset();check(q,"georgeRibbon",/1769/,{specific:context.specific(q)});
}
check("А почему именно такие цвета?","georgeRibbon",/историческое толкование/);
check("Чем отличается Георгиевская лента от гвардейской?","guardRibbon",/исторический контекст/,{specific:true});
guide.reset();
check("Что означает гвардейская лента?","guardRibbon",/орден.*Славы/,{specific:false});
guide.reset();check("Почему у лент разные цвета?","symbols",/Универсального значения/);
check("За что вручали Георгиевский крест?",undefined,null,{specific:context.specific("За что вручали Георгиевский крест?")});
check("Из чего сделана Георгиевская медаль на георгиевской ленте?",undefined,null,{specific:true});
check("Какого цвета лента ордена Славы?",undefined,null,{specific:true,hasExhibit:true});
check("А какого цвета лента?",undefined,null,{specific:false,hasExhibit:true});
console.log("PASS named ribbons, symbolism, follow-ups and concrete award priority");

// Retrieval tests use descriptions and synonyms absent from the original question templates.
assert.equal(guide.passageCount,128);
for(const [q,id,re] of [
  ["Откуда у людей возник обычай отмечать заслуги почётными знаками?","origins",/одного известного изобретателя|одну дату/],
  ["Что послужило истоком обычая награждать?","origins",/наград/],
  ["Какой смысл в том, чтобы отмечать людей знаками отличия?","purpose",/заслуг/],
  ["Какие почести были у фараонов?","egypt",/золото почёта/],
  ["Что такое фалеры?","rome",/медальон/],
  ["Как понять значение рисунка на награде?","symbols",/символ|цвет/],
  ["Как устроена процедура отбора кандидатов на медали?","rules",/статут|процедур/],
  ["Можно ли заслужить награду, будучи врачом или учителем?","civil",/достижен|критери/],
  ["Почему на одежде награды располагаются в разных местах?","wear",/ношени|лент/],
  ["Как отличались почести у рыцарей?","medieval",/орден/],
  ["Какие почётные дары давали древние римляне?","rome",/фалер|медальон/]
]){
  guide.reset();const a=check(q,id,re);assert.equal(a.method,"passage",q);
}
for(const q of ["Награды инопланетян","Вручали ли награды за выращивание растений на Марсе?","Как устроена лента в принтере?","Что значит цвет ленты в приложении?","Каким был вес медали в эпоху фараонов?","Когда появились награды в Китае?"]){guide.reset();check(q,undefined);}
guide.reset();const colors=check("Почему на лентах сочетание черного и оранжевого?","guardRibbon",/Если речь/);
assert.match(colors.text,/исторический контекст/);
const {museumCatalogPassages}=require("../assets/neuroguide-ai.js");
const glory=catalog.glory;
const combined=museumCatalogPassages("Когда учредили орден Славы, за что его давали и из какого сплава он сделан?",glory);
assert.deepEqual(combined.items.map(i=>i.field),["est","statute","material"]);
for(const item of combined.items)assert.equal(item.value,glory[item.field]);
const followUp=museumCatalogPassages("А кто удостаивался этой награды и из чего она сделана?",glory);
assert(followUp.items.some(i=>i.field==="people")&&followUp.items.some(i=>i.field==="material"));
assert.equal(museumCatalogPassages("Когда учредили орден Славы?",glory),null);
assert.equal(museumCatalogPassages("Когда учредили орден Славы, за что его давали?",null),null);
assert.equal(museumCatalogPassages("Сравни материал и историю орденов",glory),null);
assert.match(museumCatalogPassages("Какой смысл рисунка и почему выбрали цвет?",glory).note,/однозначный вывод/);
assert.match(museumCatalogPassages("Из какого сплава сделана?",{material:"—"}).items[0].value,/отсутствуют/);
console.log("PASS passage retrieval (11 paraphrases), low-confidence rejection (6 questions), source-grounded compound answers");

// Expanded historical corpus: test every new topic through the actual catalogue matcher.
vm.runInContext('globalThis.strictSpecific=raw=>{const q=norm(raw);const [best,next]=matchAward(q,detectEra(q),detectKind(q));return !!best&&best.ratio>=.75&&(!next||best.score>next.score+.25)}',context);
const newTopics=[
  ["Что изучает фалеристика?","phaleristics",/историческая дисциплина/],
  ["Чем орден отличается от медали?","types",/категории отличий/],
  ["Почему бывают юбилейные медали?","commemorative",/1965/],
  ["Чем медаль за участие в кампании отличается от награды за подвиг?","campaign",/участие/],
  ["Как изготавливают медали и ордена?","manufacture",/штемпел/],
  ["Чем наградная медаль отличается от монеты?","coinMedal",/денежного обращения/],
  ["Для чего нужна орденская книжка?","awardDocuments",/номера/],
  ["Что такое наградной лист?","awardSheet",/представлени/],
  ["Зачем на наградах бывают серийные номера?","provenance",/не доказывает подлинность/],
  ["Что представляют собой орденские планки?","miniatures",/уменьшенный вариант/],
  ["Что значит старшинство наград?","precedence",/порядке отличий/],
  ["Можно ли награждать иностранных граждан?","foreignHonours",/иностран/],
  ["Зачем награждают посмертно?","posthumous",/после его смерти/],
  ["Могут ли лишить ордена?","revocation",/отмену награждения/],
  ["Могут ли вручить одну и ту же награду дважды?","repeatAward",/повторного/],
  ["Могли ли награды получать города и заводы?","collectiveAwards",/коллектив/],
  ["Чем награждали до Петра I?","prePeter",/1702/],
  ["Когда появились первые советские медали?","firstSovietMedals",/1938/],
  ["Чем звание Героя Советского Союза отличается от медали Золотая Звезда?","heroTitle",/1934.*1939/],
  ["Зачем ввели звание Героя Социалистического Труда?","labourHero",/1938.*1940/],
  ["Существовали ли женские ордена в Российской империи?","womenAwards",/1714/],
  ["Какие в СССР были награды за материнство?","maternal",/1944/],
  ["Почему некоторые ордена украшались бриллиантами?","precious",/Бриллиантов|бриллиантов/],
  ["Зачем Франция создала Национальный орден Заслуг в 1963?","franceReform",/1963/],
  ["Когда появились золотые олимпийские медали?","olympicMedals",/1896.*1904/],
  ["Какие награды были в Древней Греции?","greece",/оливы/],
  ["Какие награды есть в Италии?","italy",/1951/],
  ["Какие награды есть в Германии?","germany",/1951/],
  ["Что такое орден Virtuti Militari?","virtuti",/1792.*1919/],
  ["Почему есть орден Александра Невского в разные эпохи?","nevskyContinuity",/1725.*1942/],
  ["Почему ордена Победы и Славы учредили в один день?","victoryGlory",/8 ноября 1943/]
];
for(const [q,id,re] of newTopics){
  guide.reset();const a=check(q,id,re,{specific:context.strictSpecific(q)});
  assert(a.related.length, q);
}
guide.reset();check("Что за разноцветные прямоугольники на груди военного?","miniatures",/планка/);
guide.reset();check("Какие награды существуют в Италии?","italy",/1951/);
check("А в Германии?","germany",/1951/);
guide.reset();check("Зачем нужны орденские книжки?","awardDocuments",/документ/);
check("Расскажи подробнее","awardDocuments",/музее/);
guide.reset();check("Когда учредили орден Славы?",undefined,null,{specific:context.strictSpecific("Когда учредили орден Славы?")});
guide.reset();check("Из какого металла сделана медаль За отвагу?",undefined,null,{specific:context.strictSpecific("Из какого металла сделана медаль За отвагу?")});
guide.reset();check("Как изготовить подделку паспорта?",undefined);
console.log("PASS 31 expanded topics, real catalogue disambiguation, cross-country context, and source links");


// Conversational regressions from the live museum.
guide.reset();
check("Кто и зачем придумал награды?","origins",/нет одного/);
check("А когда они появились в России?","russia",/1698/);
check("А когда они появились в СССР?","ussr",/1918/);
guide.reset();
check("Когда они появились в России?",undefined);
const {museumAwardIntent}=require("../assets/neuroguide-ai.js");
const awards=Object.entries(catalog).map(([id,a])=>({...a,id}));
const eraFor=a=>a.id.startsWith("imp-")?"empire":a.id.startsWith("rf-")?"rf":"ussr";
const intent=q=>museumAwardIntent(q,awards,eraFor);
let correction=intent("В каком году Пётр I учредил орден Красной Звезды?");
assert.equal(correction.type,"correction");
assert.equal(correction.award.id,"red-star");
assert.match(correction.text,/1930/);
assert.equal(intent("В каком году учредили орден Красной Звезды?"),null);
assert.equal(intent("В 1943 году учредили орден Красной Звезды?").type,"correction");
assert.equal(intent("В 1930 году учредили орден Красной Звезды?"),null);
assert.equal(intent("Когда учредили орден Красной Звезды в СССР?"),null);
const comparative=intent("Сравни орден Ленина и орден Красной Звезды по материалу");
assert.equal(comparative.type,"comparison");
assert.deepEqual(new Set(comparative.awards.map(a=>a.id)),new Set(["lenin","red-star"]));
assert.equal(comparative.field[1],"material");
assert.equal(intent("Что такое орден и медаль?"),null);
console.log("PASS direct dialogue, explicit epoch/date corrections and grounded comparison");

assert.equal(intent("Орден Красной Звезды учредили после 1920 года?"),null);
// Evaluate the actual reply routing with catalogue data and fake rendering dependencies.
const routeGuide=createMuseumHistoryGuide();
const routeContext={
  AWARDS:awards,eraOf:eraFor,HALLS:[],ERAS:[],GRADS:[],byId:Object.fromEntries(awards.map(a=>[a.id,a])),
  awardYearLabel:a=>String(a.year??""), // Full date-label implementation is tested in museum-upgrade.cjs.
  awardTitle:a=>a.officialName||a.name, awardPeriodLabel:a=>({empire:"Российская империя",ussr:"СССР",rf:"Российская Федерация"})[eraFor(a)], // Real title/period helpers are exercised across the full catalogue in museum-upgrade.cjs.
  window:{museumAwardIntent,museumCatalogPassages,museumHistory:{answer:(q,o)=>routeGuide.answer(q,o),render:r=>r.text}},
  awardSourceHTML:a=>'<a href="https://example.test/'+a.id+'">source</a>',
  localStorage:{getItem:()=>null}
};
vm.createContext(routeContext);
const routing=html.slice(html.indexOf("const esc=t=>String(t)",html.indexOf("/* ===== ГИД МУЗЕЯ")),html.indexOf("/* ---- интерфейс ---- */",html.indexOf("/* ===== ГИД МУЗЕЯ")));
vm.runInContext(routing+";globalThis.reply=reply;",routeContext);
assert.match(routeContext.reply("Кто и зачем придумал награды?"),/нет одного/);
assert.match(routeContext.reply("А когда они появились в России?"),/1698/);
const fixed=routeContext.reply("В каком году Пётр I учредил орден Красной Звезды?");
assert.match(fixed,/data-catalog-passage="red-star"/);
assert.match(fixed,/1930/);
assert.match(fixed,/example.test\/red-star/);
assert.match(routeContext.reply("А из чего он сделан?"),/Серебро/);
const pairResult=routeContext.reply("Сравни орден Ленина и орден Красной Звезды по материалу");
assert.match(pairResult,/data-catalog-passage="comparison"/);
assert.match(pairResult,/Орден Ленина/);
assert.match(pairResult,/Орден Красной Звезды/);
assert.match(routeContext.reply("А когда их учредили?"),/1930/);
console.log("PASS actual chat routing, follow-up after correction, and pair memory");


// Second-stage language behaviour: conservative typo repair and ambiguity.
const {createMuseumLanguageGuide}=require("../assets/neuroguide-ai.js");
const language=createMuseumLanguageGuide();
const interpret=(q,opts)=>language.interpret(q,awards,eraFor,opts);
let parsed=interpret("Из какого сплава сделан орден Красной Звзеды?");
assert.equal(parsed.type,"fact");
assert.equal(parsed.award.id,"red-star");
assert(parsed.fields.some(f=>f.key==="material"));
parsed=interpret("За какие заслуги полагалась медаль Отвага?");
assert.equal(parsed.type,"clarify");
assert.deepEqual(new Set(parsed.awards.map(a=>a.id)),new Set(["courage","rf-otvaga"]));
parsed=interpret("За какие заслуги полагалась медаль Отвага в СССР?");
assert.equal(parsed.type,"fact");
assert.equal(parsed.award.id,"courage");
parsed=interpret("Когда появился орден Невского?");
assert.equal(parsed.type,"clarify");
assert.equal(parsed.awards.length,3);
parsed=interpret("Сопоставь орден Александра Невского СССР и орден Александра Невского РФ по материалу и дате");
assert.equal(parsed.type,"comparison");
assert.deepEqual(parsed.awards.map(a=>a.id),["nevsky","rf-nevsky"]);
assert(parsed.fields.some(f=>f.key==="material"));
assert(parsed.fields.some(f=>f.key==="est"));
assert.equal(interpret("Сколько весит орден Красной Звезды?").type,"measurement");
assert.equal(interpret("Когда учредили орден «Лунный луч»?").type,"unknown");
assert.equal(interpret("Какая сегодня погода?"),null);
// Use the actual inline routing, not only the isolated resolver.
routeContext.window.museumLanguageGuide=language;
const again=q=>routeContext.reply(q);
assert.match(again("Из какого сплава сделан орден Красной Звзеды?"),/data-catalog-passage="red-star"/);
assert.match(again("Сколько он весит?"),/Точных подтверждённых размеров или массы/);
assert.match(again("Когда учредили орден «Лунный луч»?"),/не удалось подтвердить/);
assert.match(again("Когда появился орден Невского?"),/уточнить эпоху/i);
assert.match(again("Сопоставь орден Александра Невского СССР и орден Александра Невского РФ по материалу и дате"),/data-catalog-passage="comparison"/);
assert.match(again("А какая из них выше?"),/Универсального рейтинга/);
assert.match(again("В каком году Пётр I учредил орден Красной Звзеды?"),/смешаны разные эпохи/);
console.log("PASS conservative spelling repair, aliases, era ambiguity, source limits and cross-era comparison");

assert.equal(language.clarificationEra("Советский Союз"),"ussr");
assert.equal(language.clarificationEra("РФ"),"rf");
assert.match(again("Когда появился орден Невского?"),/уточнить эпоху/i);
assert.match(again("СССР"),/data-catalog-passage="nevsky"/);
assert.match(again("Что надо было сделать, чтобы получить орден Красной Звезды?"),/Основания награждения/);
console.log("PASS short clarification reply and additional paraphrases");

assert.match(again("В каком году в Российской империи учредили орден «Лунный луч»?"),/не удалось подтвердить/);
assert.match(again("Что такое орден «Virtuti Militari»?"),/1792/);
console.log("PASS unknown-name guard does not hide sourced foreign history");

// Expanded historical references and multi-country comparison.
guide.reset();
const historicalCases=[["Когда учредили полководческие ордена 1942 года?","commanders1942","29 июля 1942"],["Почему медали за оборону городов учредили в 1942 году?","defenseCities","22 декабря 1942"],["Чем отличаются медали за взятие и освобождение городов?","cityCapture","9 июня 1945"],["Почему в 1943 году изменилось ношение наград?","reform1943","19 июня 1943"],["Когда учредили ордена Ушакова и Нахимова?","naval1944","3 марта 1944"],["Почему дата на медали отличается от даты учреждения?","awardDates","9 июня 1945"],["Какие награды есть в США?","usa","1963"],["А в Индии?","india","1954"],["А в Австралии?","australia","1975"]];
for(const [q,id,date] of historicalCases)check(q,id,new RegExp(date));
guide.reset();
const countries=check("Сравни наградные системы США и Индии","comparison",/1954/);
assert.equal(countries.sections.length,2);
assert.match(countries.text,/1963/);
routeGuide.reset();
routeContext.window.museumHistory.answerTheme=q=>routeGuide.answerTheme(q);
for(const [q,id,date] of historicalCases)assert.match(again(q),new RegExp(date),q);
assert.match(again("Когда учредили орден Красной Звезды?"),/1930/);
assert.equal(routeGuide.answerTheme("Когда учредили ордена Ушакова и Нахимова в РФ?"),null);
console.log("PASS new thematic answers, sources, country follow-ups and catalogue precedence");

// Stage four: calculate from verified dates, not from loosely matched years.
const {museumTimeline,museumDateFact}=require("../assets/neuroguide-ai.js");
const byAwardId=id=>awards.find(a=>a.id===id);
assert.equal(museumDateFact("31 февраля 1943"),null);
assert.equal(museumDateFact("1698"),null);
assert.equal(museumDateFact("22 сентября (3 октября) 1782"),null);
assert.equal(museumDateFact("1 января 1918"),null);
assert.equal(museumDateFact("29 февраля 1944").day,29);
assert.equal(museumDateFact("29 февраля 1943"),null);
const dates=museumTimeline(["glory","lenin","suvorov"].map(byAwardId),{interval:true});
assert.deepEqual(dates.items.map(a=>a.id),["lenin","suvorov","glory"]);
assert.match(dates.note,/4964 календарных дня/);
assert.match(dates.note,/13 лет 7 месяцев 2 дня/);
assert.match(museumTimeline(["red-star","lenin"].map(byAwardId),{sameDay:true,causal:true}).note,/Все указанные даты совпадают: 6 апреля 1930/);
assert.match(museumTimeline(["red-star","lenin"].map(byAwardId),{sameDay:true,causal:true}).note,/нельзя вывести причины/);
assert.match(museumTimeline(["red-banner","lenin"].map(byAwardId)).note,/точный порядок и интервал по этим записям не вычисляю/);
assert.match(museumTimeline([{name:"А",est:"29 февраля 1944"},{name:"Б",est:"28 февраля 1945"}],{interval:true}).note,/1 год \(365 календарных дней\)/);
assert.equal(interpret("Сравни орден Ленина, орден Красной Звезды и орден «Лунный луч»").type,"incompleteComparison");
assert.equal(interpret("Сравни орден Ленина, орден Красной Звезды и «Лунный луч»").type,"incompleteComparison");

routeContext.window.museumTimeline=museumTimeline;
routeContext.window.museumHistory.answerTheme=(q,o)=>routeGuide.answerTheme(q,o);
routeContext.window.museumHistory.answerReasoning=(q,o)=>routeGuide.answerReasoning(q,o);
const complex=again("Расположи в хронологическом порядке орден Ленина, орден Славы и орден Суворова");
assert.match(complex,/data-catalog-passage="comparison"/);
assert(complex.indexOf("6 апреля 1930")<complex.indexOf("29 июля 1942"));
assert(complex.indexOf("29 июля 1942")<complex.indexOf("8 ноября 1943"));
assert.match(complex,/example.test\/lenin/);
assert.match(complex,/example.test\/suvorov/);
assert.match(complex,/example.test\/glory/);
assert.match(again("А сколько дней между ними?"),/4964 календарных дня/);
assert.match(again("Почему орден Ленина и орден Красной Звезды учредили в один день?"),/нельзя вывести причины/);
assert.match(again("Ордена Ленина и Славы учредили одновременно?"),/Не все даты совпадают/);
assert.match(again("Орден Ленина и орден Славы учредили одновременно?"),/Не все даты совпадают/);
assert.match(again("На сколько лет раньше учредили орден Александра Невского СССР, чем орден Александра Невского РФ?"),/68 лет 1 месяц 9 дней/);
assert.match(again("Когда раньше: орден Красного Знамени или орден Ленина?"),/точный порядок и интервал/);
assert.match(again("Сравни орден Ленина, орден Красной Звезды и орден Славы по материалу"),/example.test\/glory/);
assert.match(again("Сравни орден Ленина, орден Красной Звезды и орден «Лунный луч»"),/не удалось однозначно распознать/iu);

const historicalTimeline=check("Что было раньше: реформа ношения наград 1943 года или учреждение орденов Ушакова и Нахимова?","historicalTimeline",/19 июня 1943/);
assert(historicalTimeline.sections.length===2);
assert(historicalTimeline.sources.length>=3);
check("А сколько дней между ними?","historicalTimeline",/258 календарных дней/);
check("Сколько дней прошло между учреждением полководческих орденов и медалей за оборону городов?","historicalTimeline",/146 календарных дней/);
assert.match(again("Что было раньше: реформа ношения наград 1943 года или учреждение орденов Ушакова и Нахимова?"),/Сопоставление|19 июня 1943/);
assert.match(again("А сколько дней между ними?"),/258 календарных дней/);
assert.match(again("Когда учредили орден Славы?"),/8 ноября 1943/);
console.log("PASS multi-award and historical-event chronology, calendar calculations, follow-ups, source links, false premises and uncertainty");
assert.match(again("Правда ли, что орден Ленина учредили раньше 1940 года?"),/Да, это подтверждается/);
assert.match(again("Правда ли, что орден Ленина учредили в 1943 году?"),/Нет, это не совпадает/);
assert.match(again("Орден Красного Знамени учредили после 1920 года?"),/без уточнения этапа/);
assert.match(again("Орден Ленина учредили после 1920 года?"),/Да, это подтверждается/);
assert.match(again("Орден Ленина учредили до 1920 года?"),/Нет, это не совпадает/);
console.log("PASS direct year claims and multi-stage caution");

// Stage five: evidence scoped to the claim, not just a generic list of URLs.
const {museumAwardEvidence,museumEvidenceRequest}=require("../assets/neuroguide-ai.js");
const awardRefs=require("../assets/museum-award-sources.js");
routeContext.window.museumAwardEvidence=museumAwardEvidence;
routeContext.window.museumAwardSources=awardRefs;
routeContext.window.museumHistory.answerEvidence=(q,o)=>routeGuide.answerEvidence(q,o);
const expertCases=[
  ["Почему орден Андрея Первозванного датируют 1698 или 1699 годом?","imp-andrew",4,/предположительное учреждение/i],
  ["Почему орден Красного Знамени датируют 1918 и 1924 годами?","red-banner",2,/общесоюзного ордена/],
  ["Когда учредили III степень ордена Кутузова?","kutuzov",2,/8 февраля 1943/],
  ["Почему медаль Золотая Звезда имеет даты 1934 и 1939?","gold-star",3,/звание Героя Советского Союза/],
  ["Почему орден Святого Георгия датируют 1992 и 2000 годами?","rf-george",3,/утратил силу/],
  ["Какие документы подтверждают дату медали За взятие Парижа?","imp-paris",3,/1826–1832/],
  ["Почему Георгиевский крест РФ имеет даты 1992 и 2000?","rf-george-cross",3,/восстановлении ордена и креста/]
];
for(const [q,id,count,pattern] of expertCases){
  const r=interpret(q);
  assert.equal(r?.type,"evidence",q);
  assert.equal(r.award.id,id,q);
  const d=museumAwardEvidence(r.award,r.request,awardRefs.forAward(id));
  assert.equal(d.stages.length,count,q);
  assert.match(d.stages.map(x=>x.date+" "+x.event).join(" ")+" "+d.note,pattern,q);
  assert(d.stages.every(x=>x.source.url.startsWith("https://")));
  const rendered=again(q);assert.match(rendered,/data-catalog-passage="evidence"/,q);assert.match(rendered,pattern,q);
  for(const x of d.stages)assert(rendered.includes(x.source.url),q);
}
assert.equal(interpret("Какие документы подтверждают историю ордена Невского?").type,"clarify");
assert.equal(interpret("Какие источники подтверждают орден «Лунный луч»?").type,"unknown");
assert.equal(interpret("Какие источники подтверждают орден Почётного легиона?",{topic:byAwardId("lenin")})?.type,undefined);
assert.match(again("Какие источники подтверждают число награждений орденом Ленина?"),/не равнозначны общему итогу/);
assert.match(again("Когда учредили орден Ленина?"),/1930/);
const proof=again("А чем это подтверждается?");
assert.match(proof,/Дата и этапы/);assert.match(proof,/619149/);
assert.match(again("Как проверить исторический источник?"),/Указ определяет правовую норму/);
guide.reset();check("Какие награды есть в США?","usa",/1963/);
const historyProof=check("А какие источники это подтверждают?","historicalEvidence",/Национальный архив США/);
assert(historyProof.sources.length>=3);
assert.equal(guide.answerEvidence("Какая сегодня погода?"),null);
const fakeRef={title:"описание",url:"https://example.test/desc",scope:"Описание в указанной редакции; не подтверждает автоматически дату первого учреждения.",kind:"law"};
const scoped=museumAwardEvidence(byAwardId("lenin"),{field:"est"},[fakeRef]);
assert.match(scoped.note,/нет ссылки с явно указанным охватом/);
assert.match(museumAwardEvidence(byAwardId("lenin"),{field:"provenance"},[]).note,/нельзя подтвердить подлинность/);
console.log("PASS source-level expert dossiers, ambiguous dates, scoped evidence, unknown claims and follow-up");

// Stage six: full collection's field-by-field evidence coverage.
const {museumAwardProfile}=require("../assets/neuroguide-ai.js");
assert.equal(awards.length,83);
const totals={reviewed:0,scoped:0,uncovered:0,missing:0};
for(const award of awards){
  const refs=awardRefs.forAward(award.id);
  const dossier=museumAwardProfile(award,refs);
  assert.equal(dossier.rows.length,8,award.id);
  assert.equal(new Set(dossier.rows.map(r=>r.key)).size,8);
  assert.equal(Object.values(dossier.counts).reduce((a,b)=>a+b,0),8);
  for(const [key,n] of Object.entries(dossier.counts))totals[key]+=n;
  for(const row of dossier.rows){
    assert(row.next,award.id);
    assert(row.sources.every(r=>refs.some(x=>x.url===r.url)),award.id);
    if(row.status==="scoped")assert(row.sources.length>0&&row.value,award.id);
    if(row.status==="uncovered")assert(row.sources.length===0&&row.value,award.id);
    if(row.status==="missing")assert.equal(row.value,null,award.id);
    if(row.status==="reviewed")assert(dossier.stages.length>0&&row.key==="est",award.id);
  }
  const era={empire:"Российская империя",ussr:"СССР",rf:"Российская Федерация"}[eraFor(award)];
  const question="Экспертный разбор: "+award.name+" "+era;
  const parsed=interpret(question);
  assert.equal(parsed?.type,"evidence",question);
  assert.equal(parsed.award.id,award.id,question);
  assert.equal(parsed.request.profile,true,question);
  assert.match(again(question),/data-expert-profile/,question);
}
assert.equal(totals.reviewed,7);
assert.equal(Object.values(totals).reduce((a,b)=>a+b,0),664);
assert(totals.uncovered>0&&totals.scoped>0&&totals.missing>0);
console.log("PASS 83 expert profiles and 664 field statuses",totals);
const full=again("Сделай экспертный разбор ордена Ленина");
assert.match(full,/Паспорт источников/);
assert.match(full,/Дата и этапы/);
assert.match(full,/Нет данных в карточке/);
assert.match(full,/https:\/\/www.prlib.ru\/history\/619149/);
assert.match(full,/не доказывает конкретный факт/);
const gaps=again("Что ещё требует проверки?");
assert.match(gaps,/Что требует дальнейшей проверки/);
assert.match(gaps,/Орден Ленина/);
assert.match(again("Какие источники подтверждают материал?"),/Материал/);
assert.equal(interpret("Сделай экспертный разбор ордена Невского").type,"clarify");
assert.equal(interpret("Сделай экспертный разбор ордена «Лунный луч»").type,"unknown");
assert.equal(interpret("Экспертный разбор ордена Почётного легиона",{topic:byAwardId("lenin")})?.type,undefined);
const missing=museumAwardProfile({id:"test",name:"Тест",est:"—",look:"Описание"},[fakeRef]);
assert.equal(missing.rows.find(x=>x.key==="est").status,"missing");
assert.equal(missing.rows.find(x=>x.key==="look").status,"scoped");
assert.equal(museumAwardProfile(byAwardId("imp-andrew"),[]).counts.reviewed,0);
assert(!museumAwardProfile(byAwardId("imp-andrew"),awardRefs.forAward("imp-andrew"),{gaps:true}).rows.some(x=>x.status==="reviewed"));
console.log("PASS full profiles, contextual verification gaps, uncertainty and no fabricated sources");

// Stage seven: individually sourced fragments, not broad confidence labels.
const verifiedAwards=["lenin","red-star","red-banner","nevsky","suvorov","kutuzov","glory","patriotic","victory","ushakov","nakhimov"];
let verifiedCount=0;
for(const id of verifiedAwards){
  const refs=awardRefs.forAward(id);
  const dossier=museumAwardProfile(byAwardId(id),refs);
  for(const reference of refs.filter(r=>r.evidence)){
    for(const [key,fragment] of Object.entries(reference.evidence)){
      verifiedCount++;
      assert(fragment.text&&fragment.basis,id+" "+key);
      const row=dossier.rows.find(r=>r.key===key);
      assert(row.sources.some(r=>r.url===reference.url&&r.proofs.some(p=>p.text===fragment.text)),id+" "+key);
    }
  }
}
assert.equal(verifiedCount,63);
assert(totals.uncovered<=329);
const leninCount=again("Сколько было награждений орденом Ленина?");
assert.match(leninCount,/41 тысяче человек/);
assert.match(leninCount,/Это не итог за весь период/);
assert.match(leninCount,/data-verified-fragment/);
assert.match(again("Когда учредили орден Ленина и утвердили статут?"),/5 мая/);
assert.match(again("Какие источники подтверждают материал ордена Ленина?"),/последнего типа содержит золото/);
assert.match(again("Какие источники подтверждают материалы ордена Славы?"),/вторая из серебра с позолоченным медальоном/);
assert.match(again("Какие источники подтверждают число награждений орденом Победа?"),/16 лиц и 19 неотменённых награждений/);
assert.match(again("Экспертный разбор ордена Александра Невского СССР"),/Николая Черкасова/);
const partial= museumAwardProfile(byAwardId("lenin"),awardRefs.forAward("lenin"));
assert.equal(partial.rows.find(r=>r.key==="count").status,"missing","war-period data is not lifetime total");
assert.equal(museumAwardEvidence(byAwardId("lenin"),{field:"provenance"},awardRefs.forAward("lenin")).sources.flatMap(r=>r.proofs).length,0,"no provenance proof from general history");
console.log("PASS 63 sourced fragments across 11 exhibits, precise partial totals, date distinction, and field isolation");

for(const [q,id,term] of [
 ["Что на реверсе медали Пушкина?","rf-pushkin",/подпись/],
 ["Что на обороте ордена Пирогова?","rf-pirogov",/Милосердие/],
 ["Как выглядит реверс ордена Мужества?","rf-courage",/Мужество/],
 ["Что на обороте медали Суворова РФ?","rf-suvorov-medal",/шпага/],
]){
 const result=interpret(q);
 assert.equal(result?.type,"fact",q);
 assert.equal(result.award.id,id,q);
 assert(result.fields.some(f=>f.key==="look"),q);
 assert.match(result.award.look,term,q);
}
console.log("PASS reverse-side lookup for four award descriptions");

for(const a of awards.filter(a=>a.id.startsWith("rf-"))){const r=awardRefs.forAward(a.id);assert(r.some(x=>x.evidence?.look),a.id+" reverse evidence");assert(r.some(x=>x.visualReference),a.id+" official drawing");assert(awardRefs.renderVisual(a.id).includes("Официальный рисунок"),a.id);}
console.log("PASS all 22 Russian Federation awards have individually sourced descriptions and normative drawings");
