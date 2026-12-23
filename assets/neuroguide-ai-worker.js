let engine=null,working=false;
self.onmessage=async({data})=>{
  try{
    if(data.type==="load"&&!engine&&!working){
      working=true;
      const webllm=await import("https://esm.run/@mlc-ai/web-llm@0.2.89");
      engine=await webllm.CreateMLCEngine("Qwen2.5-1.5B-Instruct-q4f16_1-MLC",{initProgressCallback:p=>self.postMessage({type:"progress",progress:p.progress})});
      self.postMessage({type:"ready"});
    }else if(data.type==="answer"&&engine&&!working){
      working=true;
      const result=await engine.chat.completions.create({messages:data.messages,temperature:0.2,max_tokens:240,stream:false});
      self.postMessage({type:"answer",request:data.request,text:result.choices[0]?.message?.content||""});
    }else return;
  }catch{self.postMessage({type:"error"});}
  finally{working=false;}
};