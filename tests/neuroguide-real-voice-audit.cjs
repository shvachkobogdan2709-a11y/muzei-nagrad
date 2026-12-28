const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const OUT='voice-result';
const samples=[
 ['museum','В Рефтинском музее изучают фалеристику, историю орденов и медалей.'],
 ['order-stress','Орден Славы. История ордена. Ордена и медали.'],
 ['names','Орден Андрея Первозванного, Георгиевский крест, Суворов, Кутузов и Ушаков.'],
 ['format','3D-модель имеет диаметр 32 мм. Рассмотрим историю наград в XVIII–XIX веках.'],
 ['material','Экспонат, эмаль, колодка, гравировка, реконструкция и музейная экспозиция.']
];
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const report={scope:'Actual website Piper Dmitri browser synthesis, runner network and CPU; not user device',samples:[],requestFailures:[]};
 const browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:800}});
  p.on('requestfailed',r=>{if(/onnx|piper|wasm|huggingface|esm\.sh/i.test(r.url()))report.requestFailures.push({url:r.url().split('?')[0],failure:r.failure()?.errorText});});
  await p.addInitScript(()=>localStorage.setItem('guide-voice','off'));
  await p.goto('http://127.0.0.1:8768/index.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.museumGuideHybrid);
  for(const [id,raw] of samples){
   const parts=await p.evaluate(raw=>{const e=window.museumGuideHybrid;return e.split(e.prepare(raw));},raw);
   assert(parts.length>0);
   for(let i=0;i<parts.length;i++){
    const text=parts[i],r=await p.evaluate(async(text)=>{
     const e=window.museumGuideHybrid,start=performance.now(),a=await e.predict(text);
     const ms=performance.now()-start;
     const c=performance.now(),repeat=await e.predict(text),cacheMs=performance.now()-c;
     const bytes=Array.from(new Uint8Array(await a.blob.arrayBuffer()));
     return {ms,cacheMs,cacheHit:repeat===a,processed:a.processed,enginePath:a.enginePath,corrections:a.stressCorrections,bytes};
    },text);
    const path=id+'-'+(i+1)+'.wav',bytes=Buffer.from(r.bytes);delete r.bytes;
    assert.equal(bytes.toString('ascii',0,4),'RIFF');assert(bytes.length>10000);assert(r.cacheHit);assert(r.enginePath==='phoneme'||r.enginePath==='legacy');
    fs.writeFileSync(OUT+'/'+path,bytes);report.samples.push({path,raw,text,...r,bytes:bytes.length});
    console.log('VOICE',path,JSON.stringify(r));
   }
  }
  // Existing real tour voice path: capture the real playing event and callback.
  report.playback=await p.evaluate(async()=>{
    const orig=HTMLMediaElement.prototype.play,started=performance.now(),events=[];
    HTMLMediaElement.prototype.play=function(...args){
      this.addEventListener('playing',()=>events.push({event:'playing',ms:performance.now()-started}),{once:true});
      this.addEventListener('ended',()=>events.push({event:'ended',ms:performance.now()-started}),{once:true});
      return orig.apply(this,args);
    };
    try{
      const success=await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error('playback timed out')),65000);
        window.museumTourVoice('Экспонат, эмаль, колодка, гравировка, реконструкция и музейная экспозиция.',ok=>{clearTimeout(timeout);resolve(ok);});
      });
      return {success,events,ms:performance.now()-started};
    }finally{HTMLMediaElement.prototype.play=orig;}
  });
  assert(report.playback.success&&report.playback.events.some(e=>e.event==='playing')&&report.playback.events.some(e=>e.event==='ended'));
  console.log('PLAYBACK',JSON.stringify(report.playback));
  assert(report.samples.every(x=>x.enginePath==='phoneme'),'Actual corrected phoneme path unavailable; fallback cannot certify dictionary pronunciation');
 }catch(e){report.error=String(e);throw e;}finally{fs.writeFileSync(OUT+'/browser-report.json',JSON.stringify(report,null,2));await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
