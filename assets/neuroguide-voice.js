/* Neuroguide voice profile: Dmitri + subtle electronic resonance; no paid API. */
(()=>{
  "use strict";
  const voiceId="ru_RU-dmitri-medium";
  let modulePromise=null, queue=Promise.resolve();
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
    const job=queue.then(async()=>{
      if(!active())throw new Error("Отменено");
      const tts=await load();
      if(!active())throw new Error("Отменено");
      const blob=await tts.predict({text,voiceId},progress);
      if(!active())throw new Error("Отменено");
      if(!(blob instanceof Blob)||!blob.size)throw new Error("Пустая озвучка");
      return color(blob);
    });
    queue=job.catch(()=>{});
    return deadline(job,45000);
  }
  window.museumGuideHybrid=Object.freeze({voiceId,predict,color});
})();