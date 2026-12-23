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
export function answer(input,catalog,weights){
 if(!input||typeof input.question!=="string"||input.question.length>200||!input.question.trim()||!Array.isArray(input.ids)||input.ids.length>2)return null;
 const ids=[...new Set(input.ids)].filter(id=>typeof id==="string"&&Object.hasOwn(catalog,id));
 if(!ids.length)return null;
 const result=predict(input.question,weights);
 // The guide falls back to trusted search when the MLP is uncertain, never invents historical facts.
 if(result.confidence<.8||result.margin<.25||result.intent==="unknown")return null;
 const multi=result.intent==="compare";
 if(multi&&ids.length!==2)return null;
 const selected=multi?ids:ids.slice(0,1);
 const fields=multi?["est","statute","material"]:result.intent==="overview"?["statute","history"]:[result.intent];
 const rows=[];
 for(const id of selected){
  const card=catalog[id],values=fields.map(k=>[k,card[k]]).filter(([k,v])=>typeof v==="string"&&v.trim()&&v!=="—");
  if(values.length)rows.push({id,text:card.name+". "+values.map(([k,v])=>titles[k]+": "+v).join(". ")});
 }
 return rows.length?{text:rows.map(r=>r.text).join("\n\n"),ids:rows.map(r=>r.id),intent:result.intent,version:weights.version}:null;
}