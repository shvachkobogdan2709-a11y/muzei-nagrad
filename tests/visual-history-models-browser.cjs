const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await page.addScriptTag({url:'http://127.0.0.1:8765/node_modules/@google/model-viewer/dist/model-viewer.min.js',type:'module'});
  await page.waitForFunction(()=>customElements.get('model-viewer'));
  for(const [id,path,w,h] of [
   ['rf-bravery','models/rf/rf-bravery-relief-v1.glb',228,409],
   ['rf-fellowship','models/rf/rf-fellowship-relief-v1.glb',400,700],
   ['border','models/ussr/border-relief-v1.glb',486,857]
  ]){
   const dims=await page.evaluate(async path=>{const b=await (await fetch(path)).arrayBuffer(),d=new DataView(b),n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(b.slice(20,20+n))),i=j.images[0],v=j.bufferViews[i.bufferView],start=n+28+(v.byteOffset||0),bitmap=await createImageBitmap(new Blob([b.slice(start,start+v.byteLength)],{type:i.mimeType}));const out=[bitmap.width,bitmap.height];bitmap.close();return out;},path);
   assert.deepEqual(dims,[w,h]);
   console.log('PASS image decode',id,w,h);
   if(id==='border')continue;
   await page.evaluate(id=>openAward(id),id);
   await page.waitForFunction(()=>document.querySelector('#dContent [data-suv-photo] img')?.naturalWidth>0);
   await page.locator('[data-suv-mode="3d"]').click();
   await page.waitForFunction(()=>document.querySelector('#dContent [data-suv-panel] model-viewer')?.loaded,{},{timeout:30000});
   assert.equal(await page.locator('#dContent [data-suv-panel] model-viewer').isVisible(),true);
   console.log('PASS browser model load',id);
   await page.evaluate(()=>closeDlg());
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
