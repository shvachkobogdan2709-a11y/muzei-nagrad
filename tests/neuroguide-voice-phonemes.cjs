const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {createMuseumStress}=require("../assets/neuroguide-voice.js");
(async()=>{
  const dir=path.resolve("node_modules/@diffusionstudio/piper-wasm/build");
  const factory=require(path.join(dir,"piper_phonemize.js"));
  const data=fs.readFileSync(path.join(dir,"piper_phonemize.data"));
  const wasm=fs.readFileSync(path.join(dir,"piper_phonemize.wasm"));
  const rows=[];
  const mod=await factory({wasmBinary:wasm,getPreloadedPackage:()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),
    locateFile:f=>path.join(dir,path.basename(f)),print:v=>{try{const row=JSON.parse(v);if(row.phoneme_ids)rows.push(row);}catch{}},printErr:()=>{}});
  const stress=createMuseumStress();
  const sentence="Фалеристика, орден Первозванного, Георгиевский крест, Суворов.";
  const words=[sentence,...stress.hints(sentence).map(h=>h.word),"Медаль, награда, орден, праздник, бронза, звезда, награждение, империя, Ушаков."];
  try{mod.callMain(["-l","ru","--input",JSON.stringify(words.map(text=>({text}))),"--espeak_data","/espeak-ng-data"]);}catch(error){if(rows.length!==words.length)throw error;}
  assert.equal(rows.length,words.length,"Piper phonemizer must return one row per input");
  const map={};
  for(const {phonemes:p,phoneme_ids:ids} of rows){
    assert(Array.isArray(p));
    assert.equal(ids.length,p.length*2+3,"Piper BOS/pad/EOS format");
    map["^"]=[ids[0]];map["_"]=[ids[1]];map["$"]=[ids.at(-1)];
    p.forEach((v,i)=>{map[v]=[ids[2+i*2]];});
  }
  for(const row of rows)assert.deepEqual(stress.encode(row.phonemes,map),row.phoneme_ids);
  const samples=Object.fromEntries(words.slice(1).map((w,i)=>[w,rows[i+1]]));
  const result=stress.fix(rows[0],samples,sentence,map);
  assert(Array.isArray(result.ids)&&result.ids.length>0);
  console.log("PASS actual Piper WASM phoneme ID format, isolated samples, and safe stress processing.",result.changed);
})().catch(err=>{console.error(err);process.exit(1);});
