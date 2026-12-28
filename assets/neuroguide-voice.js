/* A speech-only layer. Museum cards and historical reference text are never edited.
   The same Russian Dmitri voice is used; punctuation, numbers and stress hints
   are prepared locally before synthesis. */
function createMuseumSpeechText(){
  const cardinalSmall=["ноль","один","два","три","четыре","пять","шесть","семь","восемь","девять","десять","одиннадцать","двенадцать","тринадцать","четырнадцать","пятнадцать","шестнадцать","семнадцать","восемнадцать","девятнадцать"];
  const tens=["","","двадцать","тридцать","сорок","пятьдесят","шестьдесят","семьдесят","восемьдесят","девяносто"];
  const hundreds=["","сто","двести","триста","четыреста","пятьсот","шестьсот","семьсот","восемьсот","девятьсот"];
  const ordinals=["","первый","второй","третий","четвёртый","пятый","шестой","седьмой","восьмой","девятый","десятый","одиннадцатый","двенадцатый","тринадцатый","четырнадцатый","пятнадцатый","шестнадцатый","семнадцатый","восемнадцатый","девятнадцатый"];
  const tensOrd=["","","двадцатый","тридцатый","сороковой","пятидесятый","шестидесятый","семидесятый","восьмидесятый","девяностый"];
  const hundOrd=["","сотый","двухсотый","трёхсотый","четырёхсотый","пятисотый","шестисотый","семисотый","восьмисотый","девятисотый"];
  const join=(...a)=>a.filter(Boolean).join(" ");
  function card(n){if(n<20)return cardinalSmall[n];if(n<100)return join(tens[Math.floor(n/10)],n%10?card(n%10):"");return join(hundreds[Math.floor(n/100)],n%100?card(n%100):"");}
  function ord(n){if(n<20)return ordinals[n];if(n<100)return n%10?join(tens[Math.floor(n/10)],ord(n%10)):tensOrd[n/10];if(n<1000)return n%100?join(hundreds[Math.floor(n/100)],ord(n%100)):hundOrd[n/100];if(n===1000)return "тысячный";if(n===2000)return "двухтысячный";if(n>=1000&&n<3000)return join(n<2000?"тысяча":"две тысячи",ord(n%1000));return String(n);}
  function inflect(s,gram="nom"){
    if(gram==="nom")return s;
    return s.replace(/\S+$/,w=>{
      if(w==="третий")return {gen:"третьего",prep:"третьем",fem:"третья",femgen:"третьей",neut:"третье",dat:"третьему"}[gram];
      const soft=w.endsWith("ий"), base=w.slice(0,-2);
      if(!/(?:ый|ой|ий)$/.test(w))return w;
      return base+({gen:soft?"его":"ого",prep:soft?"ем":"ом",fem:soft?"яя":"ая",femgen:soft?"ей":"ой",neut:soft?"ее":"ое",dat:soft?"ему":"ому"}[gram]||"");
    });
  }
  const mon=["","января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  const roman={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10,XI:11,XII:12,XIII:13,XIV:14,XV:15,XVI:16,XVII:17,XVIII:18,XIX:19,XX:20,XXI:21,XXII:22,XXIII:23,XXIV:24,XXV:25,XXVI:26,XXVII:27,XXVIII:28,XXIX:29,XXX:30};
  const romanToken="[IVX]{1,6}";
  const year=(n,g)=>inflect(ord(+n),g);
  function restoreYo(text){
    const substitutions=[
      [/(^|[^а-яё])(награжд|учрежд|вруч|посвящ|провед|утвержд|соверш|сохран|закрепл|возвращ|лиш|награжд)(ен(?=$|[^а-яё])|енн[а-яё]*)/giu,(_,a,b,c)=>a+b+(c[0]==="Е"?"Ё":"ё")+c.slice(1)],
      [/(^|[^а-яё])(петр|федор|семен|артем|алексе?й)(?=$|[^а-яё])/giu,(m,a,w)=>a+({петр:"пётр",федор:"фёдор",семен:"семён",артем:"артём"}[w.toLowerCase()]?.replace(/^./,ch=>w[0]===w[0].toUpperCase()?ch.toUpperCase():ch)||w)],
      [/(^|[^а-яё])(трех|четырех|четверт(?:ый|ая|ое|ые|ого|ой|ому|ым|ом|ую|ых|ыми)|черн(?:ый|ая|ое|ые|ого|ой|ому|ым|ом|ую|ых|ыми)|желт(?:ый|ая|ое|ые|ого|ой|ому|ым|ом|ую|ых|ыми)|летчик[а-яё]*)(?=$|[^а-яё])/giu,(m,a,w)=>{
        // "летний" is intentionally not changed: it refers to summer or age.
        const lower=w.toLowerCase();
        if(lower.startsWith("летн"))return m;
        return a+w.replace(/е/i,c=>c==="Е"?"Ё":"ё");
      }],
      [/(^|[^а-яё])(звезд(?:ам|ами|ах|очек|очк[а-яё]*)?)(?=$|[^а-яё])/giu,(m,a,w)=>a+w.replace(/е/i,c=>c==="Е"?"Ё":"ё")],
      [/(^|[^а-яё])(все)(?=\s+(?:это|равно|таки|больше|меньше))/giu,(m,a,w)=>a+w.replace(/е/i,c=>c==="Е"?"Ё":"ё")],
      [/(^|[^а-яё])(еще)(?=$|[^а-яё])/giu,(_,a,w)=>a+w.slice(0,-1)+(w.endsWith("Е")?"Ё":"ё")]
    ];
    for(const [re,fn] of substitutions)text=text.replace(re,fn);
    return text;
  }
  const ending=(match,offset,whole)=>/\.$/.test(match)&&/^(?:\s+[А-ЯЁA-Z]|\s*$)/.test(whole.slice(offset+match.length))?".":"";
  function prepare(raw){
    let t=String(raw??"").normalize("NFC").replace(/[\u00a0\u202f]/g," ").replace(/[\u200b\u200c\u200d\ufeff]/g,"").replace(/\u0301/g,"");
    t=t.replace(/[«»„“”"]/g,"").replace(/\s*↗\s*/g," ").replace(/≈\s*/g,"около ").replace(/№\s*/g,"номер ");
    t=t.replace(/(?<!\d)(\d{1,2})[./](\d{1,2})[./](\d{4})(?!\d)(?:\s*г\.(?![а-яё]))?/gi,(m,d,mo,y,offset,whole)=>+d>=1&&+d<=31&&mon[+mo]?inflect(ord(+d),"gen")+" "+mon[+mo]+" "+year(y,"gen")+" года"+ending(m,offset,whole):m);
    t=t.replace(/(?<!\d)(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+(\d{4})(?:\s*(?:года|г\.(?![а-яё])))?/gi,(m,d,mo,y,offset,whole)=>+d>=1&&+d<=31?inflect(ord(+d),"gen")+" "+mo+" "+year(y,"gen")+" года"+ending(m,offset,whole):m);
    t=t.replace(/(?<!\d)(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/gi,(m,d,mo)=>+d>=1&&+d<=31?inflect(ord(+d),"gen")+" "+mo:m);
    // Expand explicit year ranges, then dates with grammatical case.
    t=t.replace(/(^|[^а-яё\d])(?:(в|за|до|после)\s+)?(\d{4})\s*[–—-]\s*(\d{4})\s*(гг\.|год(?:а|ы|ах|ов)?)(?![а-яё])/giu,(m,prefix,pre,a,b,k,offset,whole)=>{
      if(+a<1000||+a>=3000||+b<1000||+b>=3000||+a>+b)return m;
      const p=pre?.toLowerCase();
      const range="с "+year(a,"gen")+" года по "+year(b,"nom")+" год";
      let spoken=range;
      if(p==="в"||p==="за")spoken=pre+" период "+range;
      else if(p==="до"||p==="после")spoken=pre+" периода "+range;
      else if(/годов/i.test(k))spoken="периода "+range;
      else if(/годы/i.test(k))spoken="период "+range;
      return prefix+spoken+ending(m,offset,whole);
    });
    t=t.replace(/(^|[^а-яё])(в|к|до|после|с|от|около)\s+(\d{4})(?:\s*(?:год(?:у|а|е|ом)?|г\.(?![а-яё]))|(?=$|[.,;:)!?]))(?![\dа-яё])/giu,(m,a,pre,y,offset,whole)=>{
      if(+y<1000||+y>2999)return m;
      const p=pre.toLowerCase();
      return a+pre+" "+year(y,p==="в"?"prep":p==="к"?"dat":"gen")+" "+(p==="в"?"году":p==="к"?"году":"года")+ending(m,offset,whole);
    });
    t=t.replace(/(?<!\d)(\d{4})\s*(год(?:у|а|е|ом)?|г\.(?![а-яё]))/gi,(m,y,suf,offset,whole)=>+y>=1000&&+y<3000?year(y,/году|годе/i.test(suf)?"prep":/года/i.test(suf)?"gen":"nom")+" "+(/^г\.$/i.test(suf)?"год":suf)+ending(m,offset,whole):m);
    // A range of centuries in a prepositional phrase is not two standalone ordinals.
    t=t.replace(new RegExp("(^|[^а-яё])([Вв])\\s+("+romanToken+")\\s*[–—-]\\s*("+romanToken+")\\s+веках(?=$|[^а-яё])","gu"),(m,a,pre,x,y)=>{
      if(!roman[x]||!roman[y]||roman[x]>=roman[y])return m;
      return a+pre+" период с "+inflect(ord(roman[x]),"gen")+" по "+ord(roman[y])+" век";
    });
    // Roman numerals: only when their meaning is clear in this museum.
    t=t.replace(new RegExp("(^|[^а-яё])((?:П[её]тр|Александр|Николай|Павел|Иван|Константин|Филипп|Карл|Георг|Наполеон|Екатерина|Елизавета|Анна))\\s+("+romanToken+")(?=$|[^A-Zа-яё])","g"),(m,a,name,r)=>roman[r]?a+name+" "+inflect(ord(roman[r]),/Екатерина|Елизавета|Анна/.test(name)?"fem":"nom"):m);
    t=t.replace(new RegExp("(^|[^а-яё])((?:Петра|Александра|Николая|Павла|Ивана|Константина|Карла|Наполеона|Екатерины|Елизаветы|Анны))\\s+("+romanToken+")(?=$|[^A-Zа-яё])","g"),(m,a,name,r)=>roman[r]?a+name+" "+inflect(ord(roman[r]),/Екатерины|Елизаветы|Анны/.test(name)?"femgen":"gen"):m);
    t=t.replace(new RegExp("(^|[^A-Za-zа-яё])("+romanToken+")\\s*(степен(?:ь|и)|ст\\.)(?=$|[^а-яё])","giu"),(m,a,r,k)=>roman[r.toUpperCase()]?a+inflect(ord(roman[r.toUpperCase()]),/степени/i.test(k)?"femgen":"fem")+" "+(/степени/i.test(k)?"степени":"степень"):m);
    t=t.replace(new RegExp("(^|[^A-Za-zа-яё])("+romanToken+")\\s*(век(?:а|е|ов)?|вв?\\.)(?=$|[^а-яё])","gu"),(m,a,r,k)=>roman[r]?a+inflect(ord(roman[r]),/веке/.test(k)?"prep":/века/.test(k)?"gen":"nom")+" "+(/вв?\./.test(k)?"век":k):m);
    t=t.replace(new RegExp("(^|[^A-Za-zа-яё])("+romanToken+")\\s+(лет|год[ауы]?)(?=$|[^а-яё])","gu"),(m,a,r,k)=>roman[r]?a+(k==="лет"?card(roman[r]):ord(roman[r]))+" "+k:m);
    // A standalone roman numeral is a degree/century in these museum texts;
    // spell it rather than allow an English reading. Do not touch ordinary Latin words.
    t=t.replace(new RegExp("(^|[\\s(–—-])("+romanToken+")(?=$|[\\s),.;:–—-])","g"),(m,a,r)=>roman[r]?a+ord(roman[r]):m);
    t=t.replace(/(^|[^а-яё])в\s+СССР(?=$|[^а-яё])/giu,"$1в Советском Союзе").replace(/(^|[^а-яё])СССР(?=$|[^а-яё])/gu,"$1эс эс эс эр")
      .replace(/(^|[^а-яё])РСФСР(?=$|[^а-яё])/gu,"$1эр эс эф эс эр").replace(/(^|[^а-яё])РФ(?=$|[^а-яё])/gu,"$1эр эф")
      .replace(/(^|[^а-яё])ВОВ(?=$|[^а-яё])/gu,"$1Великая Отечественная война")
      .replace(/(^|[^а-яё])ВМФ(?=$|[^а-яё])/gu,"$1военно-морской флот").replace(/(^|[^а-яё])ВВС(?=$|[^а-яё])/gu,"$1военно-воздушные силы")
      .replace(/(^|[^а-яё])РККА(?=$|[^а-яё])/gu,"$1Рабоче-крестьянская Красная армия")
      .replace(/(^|[^а-яё])СНК(?=$|[^а-яё])/gu,"$1Совет народных комиссаров")
      .replace(/(^|[^а-яё])ЦИК(?=$|[^а-яё])/gu,"$1Центральный исполнительный комитет")
      .replace(/(^|[^а-яё])3D[-\s]+модель(?=$|[^а-яё])/giu,"$1трёхмерная модель")
      .replace(/(^|[^а-яё])3D[-\s]+(?=модел[а-яё]+(?=$|[^а-яё]))/giu,"$1три дэ ")
      .replace(/(^|[^а-яё])3D(?=$|[^а-яё])/giu,"$1трёхмерная модель")
      .replace(/\bVirtuti\s+Militari\b/gi,"Виртути милитари");
    t=t.replace(/(^|[^а-яё])им\.(?=\s)/giu,"$1имени");
    const letters={А:"а",Б:"бэ",В:"вэ",Г:"гэ",Д:"дэ",Е:"е",Ё:"ё",Ж:"жэ",З:"зэ",И:"и",К:"ка",Л:"эль",М:"эм",Н:"эн",О:"о",П:"пэ",Р:"эр",С:"эс",Т:"тэ",У:"у",Ф:"эф",Х:"ха",Ц:"цэ",Ч:"чэ",Ш:"ша",Э:"э",Ю:"ю",Я:"я"};
    t=t.replace(/(?:[А-ЯЁ]\.\s*){1,3}(?=[А-ЯЁ][а-яё])/g,m=>m.replace(/([А-ЯЁ])\.\s*/g,(_,ch)=>(letters[ch]||ch)+" "));
    const unitForms={мм:["миллиметр","миллиметра","миллиметров"],см:["сантиметр","сантиметра","сантиметров"],кг:["килограмм","килограмма","килограммов"],г:["грамм","грамма","граммов"]};
    function unit(number,kind){
      const forms=unitForms[kind.toLowerCase()];
      if(/[.,]/.test(number))return number+" "+forms[1];
      const n=Number(number),last=n%10,last2=n%100;
      return number+" "+forms[last2>=11&&last2<=14?2:last===1?0:last>=2&&last<=4?1:2];
    }
    t=t.replace(/(?<![\d.,])(\d+(?:[.,]\d+)?)\s*(мм|см|кг)(?=$|[^а-яё])/giu,(_,n,k)=>unit(n,k));
    // Decimal weight or an explicit mass/weight phrase; do not confuse г. (год).
    t=t.replace(/(?<![\d.,])(\d+[.,]\d+)\s*г\.(?=$|[^а-яё])/giu,(m,n,off,whole)=>unit(n,"г")+ending(m,off,whole));
    t=t.replace(/((?:массой|масса|весит|вес|весом)\s*[:=]?\s*)(\d+)\s*г\.(?=$|[^а-яё])/giu,(m,prefix,n,off,whole)=>prefix+unit(n,"г")+ending(m,off,whole));
    t=t.replace(/(\d)\s+(?=\d{3}(?:\D|$))/g,"$1").replace(/(\d)\s*млн\.?/gi,"$1 миллионов").replace(/(\d)\s*тыс\.?/gi,"$1 тысяч").replace(/вкл\./gi,"включая").replace(/т\s*\.\s*е\./gi,"то есть").replace(/т\s*\.\s*д\./gi,"и так далее").replace(/(^|\s)ст\./g,"$1степень").replace(/(^|\s)гг\./g,"$1годы");
    return restoreYo(t).replace(/\s*[—–]\s*/g,", ").replace(/\s+([,.:;!?])/g,"$1").replace(/([,:;!?])(?=[а-яёa-z])/giu,"$1 ").replace(/\.{2,}/g,".").replace(/\s+/g," ").trim();
  }
  // Prefer one sentence per request. Long sentences are cut only at real
  // whitespace/clause boundaries, and all content is retained.
  function split(raw,max=118){
    const text=String(raw??"").trim();if(!text)return [];
    const sentences=text.split(/(?<=[.!?…])\s+/);
    const chunks=[];
    for(const sentence of sentences){
      let rest=sentence.trim();if(!rest)continue;
      while(rest.length>max){
        let candidates=[...rest.slice(0,max+1).matchAll(/[,;:](?=\s)/g)].map(m=>m.index+1).filter(p=>p>=45);
        let cut=candidates.pop()||rest.lastIndexOf(" ",max);
        if(cut<1)cut=rest.indexOf(" ",max);
        if(cut<1)break;
        if(rest.length-cut<22&&candidates.length)cut=candidates.pop();
        // Don't detach a preposition/conjunction or a hyphenated word from its next word.
        const pre=rest.slice(0,cut).match(/(?:^|\s)(в|на|с|к|о|у|за|по|для|из|и|а|не|до|от|или)$/i);
        if(pre&&cut-pre[0].length>=35)cut-=pre[0].length;
        const part=rest.slice(0,cut).trim();if(!part)break;
        chunks.push(part);rest=rest.slice(cut).trim();
      }
      if(rest)chunks.push(rest);
    }
    return chunks;
  }
  return {prepare,split,ordinal:ord};
}
function createMuseumStress(){
  // Accents explicitly encode the stressed vowel (U+0301). Words with different
  // stresses depending on context, e.g. "ордена", are not globally overridden.
  const entries=[
    "о́рден","о́рдену","о́рденом","о́рдене","ордено́в","ордена́м","ордена́ми","ордена́х",
    "меда́ль","меда́ли","меда́лей","меда́лью","меда́лями","медальо́н","медальо́ны","медалье́р","медалье́ры","медалье́рный","медалье́рного",
    "кавале́р","кавале́ра","кавале́ры","кавале́ров","кавале́рами","кавале́рский","кавале́рская","кавале́рственного",
    "первозва́нный","первозва́нного","первозва́нному","первозва́нным",
    "гео́ргиевский","гео́ргиевского","гео́ргиевской","гео́ргиевская","гео́ргиевские",
    "гварде́йский","гварде́йской","гварде́йская","гварде́йские","фалери́стика","фалери́стики","фалери́стике","фалери́стический",
    "награ́да","награ́ды","награ́д","награ́дой","награ́дами","награжде́ние","награжде́ния","награжде́ний","награждён","награждённый","награждённые","награждённых",
    "учрежде́ние","учрежде́ния","учреждён","учреждённый","учреждённые","стату́т","стату́та","стату́том","стату́ты","положе́ние","положе́ния",
    "эма́ль","эма́ли","эмалиро́ванный","эмалиро́ванного","позоло́та","позоло́той","гравиро́вка","гравиро́вки",
    "суво́ров","суво́рова","суво́рову","куту́зов","куту́зова","куту́зову","нахи́мов","нахи́мова","ушако́в","ушако́ва","ушако́ву","багратио́н","багратио́на",
    "ге́рб","двугла́вый","двугла́вого","бриллиа́нт","бриллиа́нтовый","бриллиа́нтами","матери́нство","матери́нства","матери́нская","многоде́тный","многоде́тных",
    "вруче́ние","вруче́ния","вручён","вручённый","посме́ртно","посме́ртный","юбиле́йный","юбиле́йная","юбиле́йные","юбиле́йных",
    "росси́йский","росси́йской","росси́йские","сове́тский","сове́тской","сове́тского","сове́тских","импе́рия","импе́рии","импе́рский",
    "олимпи́йский","олимпи́йская","олимпи́йские","олимпи́йских","президе́нт","президе́нта","президе́нтский","пара́дный","пара́дном","мунди́р","мунди́ра","мунди́ре",
    "спа́сская","спа́сской","прямоуго́льный","прямоуго́льной","прямоуго́льную","госуда́рственный","госуда́рственного","госуда́рственной","герба́","гербо́м","коло́дка","коло́дки","коло́дкой","чека́нка","чека́нки","ште́мпель","ште́мпели","орденоно́сец","орденоно́сцы","орденоно́сцев",
    "экспона́т","экспона́та","экспона́ты","экспона́тов","экспози́ция","экспози́ции","экспози́цией","музе́йный","музе́йная","музе́йного","музе́йных",
    "исто́чник","исто́чника","исто́чники","исто́чников","фотогра́фия","фотогра́фии","фотогра́фий","реконстру́кция","реконстру́кции","реконстру́кций",
    "трёхме́рный","трёхме́рная","трёхме́рную","трёхме́рной","трёхме́рные","трёхме́рных","достове́рность","достове́рности","диа́метр","диа́метра","крепле́ние","крепле́ния",
    // Местное произношение: Ре́фтинский, ударение на первом слоге.
    "ре́фтинский","ре́фтинского","ре́фтинскому","ре́фтинским","ре́фтинском","ре́фтинская","ре́фтинской","ре́фтинскую","ре́фтинское","ре́фтинские","ре́фтинских","ре́фтинскими"
  ];
  const byWord=new Map();
  for(let hint of entries){
    hint=hint.replace(/\u00ad/g,"").replace(/á/g,"а\u0301").normalize("NFD");
    const word=hint.replace(/\u0301/g,"").normalize("NFC").toLowerCase();
    const idx=hint.indexOf("\u0301");
    const vowels=(word.match(/[аеёиоуыэюя]/g)||[]);
    const prior=(hint.slice(0,idx<0?hint.length:idx).replace(/\u0301/g,"").normalize("NFC").match(/[аеёиоуыэюя]/g)||[]).length;
    const target=idx>=0?prior-1:word.includes("ё")?(word.slice(0,word.indexOf("ё")+1).match(/[аеёиоуыэюя]/g)||[]).length-1:-1;
    if(target>=0)byWord.set(word,{word,target,vowels});
  }
  const vowel=/^[aæɐɑɒʌəɛeɪiɨɯɔoʊuyøɵɜɞɘɤ]$/u;
  const full={а:"a",я:"a",о:"o",ё:"o",е:"e",э:"ɛ",и:"i",ы:"ɨ",у:"u",ю:"u"};
  // "ордена": genitive singular (о́рдена) and nominative/accusative
  // plural (ордена́). Only use high-confidence grammatical cues.
  function orderTargets(text){
    const value=String(text??"").toLowerCase();
    return [...value.matchAll(/(?<![а-яё])ордена(?![а-яё])/gu)].map(m=>{
      const left=value.slice(0,m.index),right=value.slice(m.index+m[0].length);
      const prev=left.match(/([а-яё]+)\s*$/u)?.[1]||"";
      if(/^(?:два|две|три|четыре|оба|полтора|этого|того|одного|первого|второго|третьего|данного|каждого|любого|самого|нового|старого|боевого|советского|российского|императорского|почётного|почетного|высшего|названного|учреждения|учреждение|история|истории|статут|статута|статуте|степень|степени|степеней|знак|знака|звезда|звезды|лента|ленты|колодка|колодки|кавалер|кавалера|кавалеры|кавалеров|описание|описания|название|названия|символика|символики|изображение|изображения|модель|модели|формы|форма|материал|материалы|диаметр|реверс|аверс|образец|экземпляр|тираж|номер|дата|создание|создания|вручение|вручения|получение|получения|внешность|появление|появления|у|без|от|для)$/u.test(prev))return 0;
      if(/^(?:все|всё|эти|те|такие|какие|многие|разные|другие|новые|старые|боевые|советские|российские|императорские|почётные|почетные|высшие|государственные|первые|вторые|третьи|учреждены|вручены|выдавали|вручали|получил|получили|получать|учредили|носят|носятся|носили|показать|посмотреть|рассмотреть|изучать)$/u.test(prev))return 2;
      if(/^\s*(?:и|или)\s+медал[ьи](?![а-яё])/u.test(right)||/^\s*(?:были|бывают|учреждены|вручены|отличаются|делятся|выдавались|появились|сохранились)(?![а-яё])/u.test(right))return 2;
      // A standalone section title names the plural category.
      if((!left.trim()||/[.!?;:]\s*$/.test(left))&&(/^\s*[.!?]?$/.test(right)||/^\s+(?:российской империи|советского союза|российской федерации|россии|эс эс эс эр|эр эф)(?![а-яё])/u.test(right)))return 2;
      return null;
    });
  }
  function hints(text){
    const words=(String(text).toLowerCase().match(/[а-яё]+/gu)||[]);
    const rows=[...new Set(words)].filter(w=>byWord.has(w)).map(w=>({...byWord.get(w),count:words.filter(x=>x===w).length}));
    const targets=orderTargets(text);
    if(targets.some(x=>x!==null))rows.push({word:"ордена",target:targets.find(x=>x!==null),vowels:["о","е","а"],count:targets.length,targets});
    return rows;
  }
  // Explicit speech-only accents also reach the fallback voice. Do not mark
  // ambiguous occurrences for which no grammatical cue was found.
  function localStress(text){
    const value=String(text??""),targets=orderTargets(value);let orderIndex=0;
    return value.replace(/[а-яё]+/giu,(word)=>{
      const w=word.toLowerCase(),hint=byWord.get(w);
      const target=w==="ордена"?targets[orderIndex++]:/^(?:орден(?:у|ом|е|ов|ам|ами|ах)?|рефтинск[а-яё]+)$/u.test(w)?hint?.target:null;
      if(target==null)return word;
      let i=0;
      return word.replace(/[аеёиоуыэюя]/giu,v=>i++===target?v+"\u0301":v);
    });
  }
  function encode(phonemes,map){
    if(!Array.isArray(phonemes)||!map?.["^"]||!map?.["_"]||!map?.["$"])return null;
    const ids=[...map["^"],...map["_"]];
    for(const p of phonemes){if(!map[p])return null;ids.push(...map[p],...map["_"]);}
    ids.push(...map["$"]);return ids;
  }
  function corrected(wordPhonemes,hint,map){
    const p=Array.from(wordPhonemes),vs=p.map((v,i)=>vowel.test(v)?i:-1).filter(i=>i>=0);
    if(vs.length!==hint.vowels.length||hint.target>=vs.length)return null;
    const stress=p.indexOf("ˈ");
    if(stress<0||p.lastIndexOf("ˈ")!==stress||p.includes("ˌ"))return null;
    const old=vs.findIndex(i=>i>stress);
    if(old<0||old===hint.target)return null;
    const target=vs[hint.target],original=vs[old],strong=full[hint.vowels[hint.target]];
    // Keep an already correctly coloured vowel. Restore a reduced vowel at
    // the new stress, and reduce the former stressed vowel conservatively.
    if(!strong||!map[strong]||!map["ˈ"])return null;
    const set=new Map([[target,strong]]);
    const former=hint.vowels[old];
    if(former==="а"||former==="о"){
      const weak=old===hint.target-1?"ɐ":"ə";
      if(map[weak])set.set(original,weak);
    }else if((former==="е"||former==="я")&&map["ɪ"])set.set(original,"ɪ");
    const out=[];
    for(let i=0;i<p.length;i++){
      if(i===stress)continue;
      if(i===target)out.push("ˈ");
      out.push(set.get(i)||p[i]);
    }
    return out;
  }
  function fix(result,wordResults,text,map){
    const original=result.phoneme_ids;
    if(!Array.isArray(result.phonemes)||!Array.isArray(original))return {ids:original,changed:[]};
    // Only alter the exact one-sentence encoding we can reproduce. Any
    // unknown phoneme, extra boundary token or different model map = untouched.
    const expected=encode(result.phonemes,map);
    if(!expected||expected.length!==original.length||!expected.every((v,i)=>v===original[i]))return {ids:original,changed:[]};
    let phonemes=result.phonemes.slice();const changed=[];
    const sep=x=>!x||/^[\s.,;:!?…]$/u.test(x);
    for(const hint of hints(text)){
      const sample=wordResults[hint.word]?.phonemes;
      if(!Array.isArray(sample))continue;
      // Remove only terminal punctuation and leading/trailing whitespace.
      const plain=sample.slice();while(sep(plain[0])&&plain.length)plain.shift();while(sep(plain.at(-1))&&plain.length)plain.pop();
      if(!plain.length)continue;
      const positions=[];
      for(let i=0;i<=phonemes.length-plain.length;i++){
        if(sep(phonemes[i-1])&&sep(phonemes[i+plain.length])&&plain.every((v,j)=>phonemes[i+j]===v))positions.push(i);
      }
      // Exact full-word match only. Contextual assimilations/homophones may
      // fail matching; in that case preserve the model's original reading.
      if(positions.length!==hint.count)continue;
      let applied=false;
      for(let i=positions.length-1;i>=0;i--){
        const target=hint.targets?hint.targets[i]:hint.target;
        if(target==null)continue;
        const replacement=corrected(plain,{...hint,target},map);
        if(!replacement)continue;
        phonemes.splice(positions[i],plain.length,...replacement);applied=true;
      }
      if(applied)changed.push(hint.word);
    }
    return {ids:changed.length?encode(phonemes,map)||original:original,changed};
  }
  return {hints,localStress,encode,corrected,fix,size:byWord.size};
}
// Dependency injection permits testing the cold-start scheduling without downloading the model.
function loadMuseumVoiceDependencies(runtime,phonemizer,config,model){
  return Promise.all([runtime(),phonemizer(),config(),model()]);
}
if(typeof module!=="undefined"&&module.exports)module.exports={createMuseumSpeechText,createMuseumStress,loadMuseumVoiceDependencies};
if(typeof window!=="undefined")(()=>{
  "use strict";
  const voiceId="ru_RU-dmitri-medium",speech=createMuseumSpeechText(),stress=createMuseumStress();
  const base="https://huggingface.co/diffusionstudio/piper-voices/resolve/main/ru/ru_RU/dmitri/medium/ru_RU-dmitri-medium.onnx";
  const wasmBase="https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize";
  let modulePromise=null,modelPromise=null,phonemeFactory=null,advancedAvailable=true,queue=Promise.resolve();
  const cache=new Map(),sampleCache=new Map();let cacheBytes=0;
  function remember(key,value){
    if(value.blob.size>12*1024*1024)return;
    if(cache.has(key)){cacheBytes-=cache.get(key).blob.size;cache.delete(key);}
    cache.set(key,value);cacheBytes+=value.blob.size;
    while(cache.size>48||cacheBytes>12*1024*1024){const k=cache.keys().next().value;cacheBytes-=cache.get(k).blob.size;cache.delete(k);}
  }
  function loadLegacy(){
    return modulePromise ||= import("https://esm.sh/@mintplex-labs/piper-tts-web@1.0.5?bundle&deps=onnxruntime-web@1.18.0").catch(error=>{modulePromise=null;throw error;});
  }
  function deadline(p,ms){
    let timer;
    return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Голос не успел загрузиться")),ms);})]).finally(()=>clearTimeout(timer));
  }
  async function getModelFile(url,progress){
    const filename=url.split("/").at(-1);let dir;
    try{
      const root=await navigator.storage.getDirectory();
      // Same directory and filenames used by the already installed Piper voice.
      dir=await root.getDirectoryHandle("piper",{create:true});
      const old=await (await dir.getFileHandle(filename)).getFile();
      if(old.size>(url.endsWith(".json")?32:1000000))return old;
    }catch{}
    const response=await fetch(url);if(!response.ok)throw Error("Файл голоса недоступен");
    const total=Number(response.headers.get("content-length"))||0;let blob;
    if(response.body&&progress&&total){
      const reader=response.body.getReader(),parts=[];let loaded=0;
      for(;;){const {done,value}=await reader.read();if(done)break;parts.push(value);loaded+=value.length;progress({url,total,loaded});}
      blob=new Blob(parts);
    }else blob=await response.blob();
    if(blob.size<(url.endsWith(".json")?32:1000000))throw Error("Неполный файл голоса");
    if(dir)try{const file=await dir.getFileHandle(filename,{create:true}),writer=await file.createWritable();await writer.write(blob);await writer.close();}catch{}
    return blob;
  }
  function loadFactory(){
    if(typeof window.createPiperPhonemize==="function")return Promise.resolve(window.createPiperPhonemize);
    return phonemeFactory ||= deadline(new Promise((resolve,reject)=>{
      const script=document.createElement("script");script.src=wasmBase+".js";script.async=true;script.crossOrigin="anonymous";
      script.onload=()=>typeof window.createPiperPhonemize==="function"?resolve(window.createPiperPhonemize):reject(Error("Фонемайзер недоступен"));
      script.onerror=()=>reject(Error("Не удалось загрузить фонемайзер"));document.head.append(script);
    }),12000).catch(e=>{phonemeFactory=null;throw e;});
  }
  async function loadModel(progress){
    return modelPromise ||= (async()=>{
      // Start the large voice download and storage lookup immediately, in
      // parallel with the runtime and phonemizer; keep the same voice/cache.
      const [ort,factory,configBlob,modelBlob]=await loadMuseumVoiceDependencies(
        ()=>import("https://esm.sh/onnxruntime-web@1.18.0"),loadFactory,
        ()=>getModelFile(base+".json"),()=>getModelFile(base,progress));
      const config=JSON.parse(await configBlob.text());
      if(!config?.espeak?.voice||!config.phoneme_id_map)throw Error("Несовместимая конфигурация голоса");
      ort.env.wasm.numThreads=window.crossOriginIsolated?Math.min(navigator.hardwareConcurrency||1,2):1;
      ort.env.wasm.wasmPaths="https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/";
      const session=await ort.InferenceSession.create(await modelBlob.arrayBuffer(),{executionProviders:["wasm"]});
      return {ort,config,session,factory};
    })().catch(e=>{modelPromise=null;throw e;});
  }
  async function phonemize(model,text){
    const missing=stress.hints(text).filter(h=>!sampleCache.has(h.word)).map(h=>h.word);
    // The distributed WASM has a fixed heap. One input per instance is
    // essential: repeated eSpeak processing in a single call can exhaust it.
    const one=async(input)=>{
      let row=null,problem="";
      const m=await model.factory({
        noInitialRun:true,
        print:v=>{try{const json=JSON.parse(v);if(Array.isArray(json.phoneme_ids))row=json;}catch{}},
        printErr:v=>{problem=String(v).slice(0,200);},
        locateFile:url=>url.endsWith(".wasm")?wasmBase+".wasm":url.endsWith(".data")?wasmBase+".data":url
      });
      try{m.callMain(["-l",model.config.espeak.voice,"--input",JSON.stringify([{text:input}]),"--espeak_data","/espeak-ng-data"]);}catch(error){if(!row)throw error;}
      if(!row)throw Error("Неполный результат фонемизации "+problem);
      return row;
    };
    const result=await one(stress.localStress(text));
    for(const word of missing)try{sampleCache.set(word,await one(word));}catch{sampleCache.set(word,null);}
    return stress.fix(result,Object.fromEntries(sampleCache),text,model.config.phoneme_id_map);
  }

  function wavFromSamples(pcm,rate){
    const out=new ArrayBuffer(44+pcm.length*2),v=new DataView(out);
    const str=(off,s)=>{for(let i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i));};
    str(0,"RIFF");v.setUint32(4,out.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);
    v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,pcm.length*2,true);
    for(let i=0;i<pcm.length;i++){const s=Math.max(-1,Math.min(1,pcm[i]));v.setInt16(44+i*2,s<0?s*32768:s*32767,true);}
    return new Blob([out],{type:"audio/wav"});
  }
  async function advancedPredict(text,progress,active){
    const model=await loadModel(progress);if(!active())throw Error("Отменено");
    const {ids,changed}=await phonemize(model,text);if(!active())throw Error("Отменено");
    if(!Array.isArray(ids)||ids.length<3)throw Error("Пустая фонемизация");
    const {ort,config,session}=model,scale=config.inference||{};
    const feeds={
      input:new ort.Tensor("int64",BigInt64Array.from(ids,BigInt),[1,ids.length]),
      input_lengths:new ort.Tensor("int64",BigInt64Array.of(BigInt(ids.length)),[1]),
      scales:new ort.Tensor("float32",Float32Array.of(scale.noise_scale??.667,(scale.length_scale??1)*1.045,scale.noise_w??.8),[3])
    };
    if(session.inputNames.includes("sid"))feeds.sid=new ort.Tensor("int64",BigInt64Array.of(0n),[1]);
    const result=await session.run(feeds);
    const pcm=result.output?.data;if(!pcm||!pcm.length)throw Error("Нет звуковых данных");
    return {blob:wavFromSamples(pcm,config.audio.sample_rate),changed};
  }
  async function color(blob){
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Offline)return {blob,processed:false};
    try{
      const decoder=new Offline(1,1,24000),input=await decoder.decodeAudioData(await blob.arrayBuffer());
      // A little silence before and after the utterance prevents hard cuts and
      // gives the last consonant room to finish. Keep the familiar electronic
      // colour, but reduce wet signal so overlapping voices don't blur words.
      const ctx=new Offline(1,input.length+Math.ceil(input.sampleRate*.19),input.sampleRate);
      const source=ctx.createBufferSource();source.buffer=input;
      const eq=ctx.createBiquadFilter();eq.type="peaking";eq.frequency.value=1800;eq.Q.value=.85;eq.gain.value=1.35;
      const dry=ctx.createGain();dry.gain.value=.96;
      const delay=ctx.createDelay(.05);delay.delayTime.value=.008;
      const wet=ctx.createGain();wet.gain.value=.018;
      source.connect(eq);eq.connect(dry);dry.connect(ctx.destination);
      eq.connect(delay);delay.connect(wet);wet.connect(ctx.destination);
      source.start(.035);
      const rendered=await ctx.startRendering();
      return {blob:wavFromSamples(rendered.getChannelData(0),rendered.sampleRate),processed:true};
    }catch(error){return {blob,processed:false};}
  }
  function predict(text,progress,active=()=>true){
    const key=text.trim();
    if(!active())return Promise.reject(new Error("Отменено"));
    if(cache.has(key)){const value=cache.get(key);cache.delete(key);cache.set(key,value);return Promise.resolve(value);}
    const job=queue.then(async()=>{
      if(!active())throw new Error("Отменено");if(cache.has(key))return cache.get(key);
      let result,enginePath="phoneme";
      if(advancedAvailable){
        try{result=await advancedPredict(key,progress,active);}
        catch(error){if(!active())throw error;advancedAvailable=false;
          // If the optional phoneme pipeline is unavailable, the original
          // Dmitri model still receives the cleaned, shorter text.
          if(modelPromise)modelPromise.then(m=>m.session.release?.()).catch(()=>{});
          modelPromise=null;
        }
      }
      if(!result){enginePath="legacy";const tts=await loadLegacy();if(!active())throw Error("Отменено");result={blob:await tts.predict({text:stress.localStress(key),voiceId},progress),changed:[]};}
      if(!active())throw Error("Отменено");
      if(!(result.blob instanceof Blob)||!result.blob.size)throw Error("Пустая озвучка");
      const value={...(await color(result.blob)),stressCorrections:result.changed,enginePath};
      if(active())remember(key,value);return value;
    });
    queue=job.catch(()=>{});
    return deadline(job,50000);
  }
  window.museumGuideHybrid=Object.freeze({voiceId,predict,color,split:speech.split,prepare:speech.prepare,localStress:stress.localStress,stressDictionarySize:stress.size});
})();
