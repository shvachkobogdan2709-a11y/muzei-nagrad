/* Load the optional 3D renderer only when a visitor asks to see a model. */
(function(){
  let pending=null;
  window.loadMuseumModelViewer=function(){
    if(customElements.get("model-viewer"))return Promise.resolve();
    if(pending)return pending;
    pending=new Promise((resolve,reject)=>{
      const script=document.createElement("script");script.type="module";
      script.src="https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js";
      let done=false;
      const finish=err=>{if(done)return;done=true;clearTimeout(timer);if(err){script.remove();reject(err);}else resolve();};
      const timer=setTimeout(()=>finish(new Error("3D renderer timeout")),10000);
      script.onerror=()=>finish(new Error("3D renderer unavailable"));
      customElements.whenDefined("model-viewer").then(()=>finish());
      document.head.append(script);
    }).catch(err=>{pending=null;throw err;});
    return pending;
  };
})();
