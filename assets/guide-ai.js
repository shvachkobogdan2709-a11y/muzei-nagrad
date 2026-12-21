// Loaded only after a visitor opts in. All inference runs on this device.
let encode, index;
self.onmessage = async ({data}) => {
  try {
    if(data.type==="load"){
      const {pipeline,env}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js");
      env.allowLocalModels=false;
      env.backends.onnx.wasm.numThreads=1;
      let last=-1;
      const response=await fetch("./guide-e5-index.json?v=1");
      if(!response.ok)throw Error();
      index=(await response.json()).map(([id,key,encoded])=>{
        const values=Int8Array.from(atob(encoded),c=>c.charCodeAt(0));
        if(values.length!==384)throw Error();
        return {id,key,values,length:Math.hypot(...values)};
      });
      encode=await pipeline("feature-extraction","Xenova/multilingual-e5-small",{
        device:"wasm", dtype:"q8",
        progress_callback:event=>{
          if(event.status!=="progress"||!event.file?.endsWith(".onnx"))return;
          const pct=Math.min(100,Math.floor(event.progress));
          if(Number.isFinite(pct)&&pct>last){last=pct;self.postMessage({type:"progress",pct});}
        }
      });
      self.postMessage({type:"ready"});
      return;
    }
    const q=(await encode("query: "+data.question,{pooling:"mean",normalize:true})).data;
    const scores=index.map(({id,key,values,length})=>{
      let dot=0;
      for(let i=0;i<values.length;i++)dot+=q[i]*values[i];
      return {id,key,score:dot/length};
    });
    self.postMessage({type:"answer",scores});
  }catch{self.postMessage({type:"error"});}
};
