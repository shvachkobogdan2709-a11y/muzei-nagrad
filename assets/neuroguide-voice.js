/* Neuroguide voice profile: Dmitri + subtle electronic resonance; no paid API. */
(()=>{
  "use strict";
  const voiceId="ru_RU-dmitri-medium";
  let modulePromise=null, queue=Promise.resolve();
  // Cache only rendered audio in this page, with strict memory limits.
  const cache=new Map();let cacheBytes=0;
  function remember(key,value){
    if(value.blob.size>12*1024*1024)return;
    if(cache.has(key)){cacheBytes-=cache.get(key).blob.size;cache.delete(key);}
    cache.set(key,value);cacheBytes+=value.blob.size;
    while(cache.size>48||cacheBytes>12*1024*1024){const k=cache.keys().next().value;cacheBytes-=cache.get(k).blob.size;cache.delete(k);}
  }
  function split(text){
    const chunks=[];let rest=text.trim();
    while(rest){
      const max=chunks.length?240:135;
      if(rest.length<=max){chunks.push(rest);break;}
      const head=rest.slice(0,max+1);
      const positions=[...head.matchAll(/[.!?…](?=\s)/g)].map(m=>m.index+1);
      const clauses=[...head.matchAll(/[,;:](?=\s)/g)].map(m=>m.index+1);
      let cut=positions.filter(p=>p>=25).pop()||clauses.filter(p=>p>=45).pop()||head.lastIndexOf(" ");
      if(cut<1)cut=rest.indexOf(" ",max);
      if(cut<1){chunks.push(rest);break;}
      chunks.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();
    }
    return chunks;
  }
  function load(){
    return modulePromise ||= import("https://esm.sh/@mintplex-labs/piper-tts-web@1.0.5?bundle&deps=onnxruntime-web@1.18.0").catch(error=>{modulePromise=null;throw error;});
  }
  function deadline(p,ms){
    let timer;
    return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Голос не успел загрузиться")),ms);})]).finally(()=>clearTimeout(timer));
  }
  function wavPCM(buffer){
    const n=buffer.length, channels=buffer.numberOfChannels, out=new ArrayBuffer(44+n*channels*2), v=new DataView(out);
    const str=(off,s)=>{for(let i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i));};
    str(0,"RIFF");v.setUint32(4,out.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,buffer.sampleRate,true);v.setUint32(28,buffer.sampleRate*channels*2,true);
    v.setUint16(32,channels*2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*channels*2,true);
    const samples=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));
    for(let i=0;i<n;i++)for(let ch=0;ch<channels;ch++){
      const s=Math.max(-1,Math.min(1,samples[ch][i]));v.setInt16(44+(i*channels+ch)*2,s<0?s*32768:s*32767,true);
    }
    return new Blob([out],{type:"audio/wav"});
  }
  async function color(blob){
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Offline)return {blob,processed:false};
    try{
      const decoder=new Offline(1,1,24000), input=await decoder.decodeAudioData(await blob.arrayBuffer());
      const ctx=new Offline(input.numberOfChannels,input.length+Math.ceil(input.sampleRate*.025),input.sampleRate);
      const source=ctx.createBufferSource();source.buffer=input;
      const eq=ctx.createBiquadFilter();eq.type="peaking";eq.frequency.value=1500;eq.Q.value=.85;eq.gain.value=1.5;
      const dry=ctx.createGain();dry.gain.value=.93;
      const delay=ctx.createDelay(.05);delay.delayTime.value=.012;
      const wet=ctx.createGain();wet.gain.value=.055;
      source.connect(eq);eq.connect(dry);dry.connect(ctx.destination);
      eq.connect(delay);delay.connect(wet);wet.connect(ctx.destination);
      source.start(0);
      return {blob:wavPCM(await ctx.startRendering()),processed:true};
    }catch(error){return {blob,processed:false};}
  }
  function predict(text,progress,active=()=>true){
    const key=text.trim();
    if(!active())return Promise.reject(new Error("Отменено"));
    if(cache.has(key)){const value=cache.get(key);cache.delete(key);cache.set(key,value);return Promise.resolve(value);}
    const job=queue.then(async()=>{
      if(!active())throw new Error("Отменено");
      if(cache.has(key))return cache.get(key);
      const tts=await load();
      if(!active())throw new Error("Отменено");
      const blob=await tts.predict({text,voiceId},progress);
      if(!active())throw new Error("Отменено");
      if(!(blob instanceof Blob)||!blob.size)throw new Error("Пустая озвучка");
      const value=await color(blob);if(active())remember(key,value);return value;
    });
    queue=job.catch(()=>{});
    return deadline(job,45000);
  }
  window.museumGuideHybrid=Object.freeze({voiceId,predict,color,split});
})();