const assert=require("node:assert/strict");
const {createMuseumHistoryGuide}=require("../assets/neuroguide-ai.js");
const guide=createMuseumHistoryGuide();
function check(question,id,expected,options){
  const result=guide.answer(question,options);
  assert.equal(result?.id,id,question);
  if(id){assert.match(result.text,expected); assert(result.sources.length>0); for(const [name,url] of result.sources){assert(name);assert.match(url,/^https:\/\//);}}
  return result;
}
assert.equal(guide.topicCount,55);
assert.equal(guide.sourceCount,67);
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
assert.equal(guide.passageCount,110);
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
