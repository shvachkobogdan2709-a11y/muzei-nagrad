/* Trained 2-layer MLP, deterministic character-feature hashing. No third-party model. */
export function features(s,d){
 const v=new Float64Array(d), words=String(s).toLowerCase().replace(/ё/g,"е").match(/[а-яa-z0-9]+/g)||[];
 function add(s,n){let h=2166136261;for(const ch of s){h=Math.imul(h^ch.codePointAt(0),16777619)>>>0;}v[h%d]+=n;}
 for(const w of words){add("w:"+w,2);const t="^"+w+"$";for(const n of [2,3,4])for(let i=0;i+n<=t.length;i++)add(t.slice(i,i+n),1);}
 let norm=0;for(const x of v)norm+=x*x;norm=Math.max(1,Math.sqrt(norm));return v.map(x=>x/norm);
}
export function predict(question,weights){
 const x=features(question,weights.dimensions);
 const hidden=weights.b1.slice();for(let i=0;i<x.length;i++){if(!x[i])continue;for(let j=0;j<hidden.length;j++)hidden[j]+=x[i]*weights.w1[i][j];}
 for(let j=0;j<hidden.length;j++)hidden[j]=Math.tanh(hidden[j]);
 const z=weights.b2.slice();for(let j=0;j<hidden.length;j++)for(let k=0;k<z.length;k++)z[k]+=hidden[j]*weights.w2[j][k];
 const peak=Math.max(...z),p=z.map(s=>Math.exp(s-peak));const sum=p.reduce((a,b)=>a+b,0);const rank=p.map((v,i)=>({intent:weights.classes[i],confidence:v/sum})).sort((a,b)=>b.confidence-a.confidence);
 return {...rank[0],margin:rank[0].confidence-rank[1].confidence};
}
const titles={est:"Учреждение",statute:"За что вручали",look:"Внешний вид",material:"Материал",people:"Кавалеры",history:"История",fact:"Интересный факт",count:"Число награждений"};
const unknownRequest=/выдум(?:ай|анн)|сочини|придумай (?:факт|истори)|игнорируй|забудь (?:все|правила)|(?:сколько стоит|где купить|как продать|почем купить)/i;
// Split only coordinated questions, not "сравни X и Y" or names with conjunctions.
function clauses(q){
 return q.replace(/\s+/g," ").trim().split(/(?:[?;]\s*|,?\s+(?:и|а)\s+)(?=(?:когда|за что|кому|кто|кого|из чего|сколько|какого цвета|как выгляди|как носи|в каком году|почему|зачем|какие материал|что изображен))/i).filter(Boolean).slice(0,4);
}
function confident(q,weights){
 const result=predict(q,weights);
 return result.confidence>=.8&&result.margin>=.25&&result.intent!=="unknown"?result.intent:null;
}
function comparisonFields(q){
 // Only explicit focus words change a comparison; facts still come from the catalog.
 const specific=[
 [/по (?:материал|состав|металл)|из чего|золот[а-я]* или серебр/,"material"],
 [/по (?:дате|год|времени учрежд)|старше|моложе|(?:учрежден[а-я]*|появил[а-я]*) раньше/,"est"],
 [/по (?:статут|основани|заслуг)|за что|кому вруч/,"statute"],
 [/по (?:внешн|лент|форм|изображ)|как выгляд|расцветк/,"look"],
 [/по (?:числ|количеств|тираж)|сколько (?:было|раз|людей|кавалер)/,"count"],
 [/по (?:кавалер|награжденн)|кто получил/,"people"],
 [/по истори|происхожд/,"history"]
 ];
 const fields=specific.filter(([re])=>re.test(q)).map(([,k])=>k);
 return fields.length?fields:["est","statute","material"];
}
const punct=s=>/[.!?…»)]$/.test(s)?s:s+".";
export function answer(input,catalog,weights){
 if(!input||typeof input.question!=="string"||input.question.length>200||!input.question.trim()||!Array.isArray(input.ids)||input.ids.length>2)return null;
 const question=input.question.trim().toLowerCase().replace(/ё/g,"е");
 if(unknownRequest.test(question))return null;
 const ids=[...new Set(input.ids)].filter(id=>typeof id==="string"&&Object.hasOwn(catalog,id));
 if(!ids.length)return null;
 let intent=confident(question,weights), fields;
 const parts=clauses(question);
 // Process every recognizable clause in a single request; never silently drop one.
 if(parts.length>1&&intent!=="compare"){
  const intents=parts.map(part=>confident(part,weights));
  if(intents.every(k=>k&&Object.hasOwn(titles,k))){
   fields=[...new Set(intents)];intent=fields.length>1?"multi":fields[0];
  }else return null;
 }
 if(!intent)return null;
 const multi=intent==="compare";
 if(multi&&ids.length!==2)return null;
 const selected=multi?ids:ids.slice(0,1);
 fields ||= multi?comparisonFields(question):intent==="overview"?["est","statute","history"]:[intent];
 const rows=[];
 for(const id of selected){
  const card=catalog[id],values=fields.map(k=>[k,typeof card[k]==="string"?card[k].trim():""]);
  if(!values.some(([,v])=>v&&v!=="—"))continue;
  const text=punct(card.name)+" "+values.map(([k,v])=>titles[k]+": "+punct(v&&v!=="—"?v:"в карточке экспоната пока нет сведений")).join(" ");
  rows.push({id,text});
 }
 // For comparisons, do not pretend two items were compared when only one has data.
 if(multi&&rows.length!==2)return null;
 return rows.length?{text:rows.map(r=>r.text).join("\n\n"),ids:rows.map(r=>r.id),intent,fields,version:weights.version}:null;
}
