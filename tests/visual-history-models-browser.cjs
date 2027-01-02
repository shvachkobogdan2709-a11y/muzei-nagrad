const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {waitReady}=require('./visual-history-card-check.cjs');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof window.loadMuseumModelViewer==='function');
  for(const [id,path,w,h] of [
   ['rf-catherine','models/rf/rf-catherine-detail-v3.glb',350,356],
   ['rf-bravery','models/rf/rf-bravery-detail-v2.glb',228,409],
   ['rf-fellowship','models/rf/rf-fellowship-detail-v2.glb',400,700],
   ['border','models/ussr/border-detail-v4.glb',486,857]
  ]){
   const dims=await page.evaluate(async path=>{const b=await (await fetch(path)).arrayBuffer(),d=new DataView(b),n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(b.slice(20,20+n))),i=j.images[0],v=j.bufferViews[i.bufferView],start=n+28+(v.byteOffset||0),bitmap=await createImageBitmap(new Blob([b.slice(start,start+v.byteLength)],{type:i.mimeType}));const out=[bitmap.width,bitmap.height];bitmap.close();return out;},path);
   assert.deepEqual(dims,[w,h]);
   console.log('PASS image decode',id,w,h);
   if(id==='border'){
    const dims=await page.evaluate(async path=>{const b=await (await fetch(path)).arrayBuffer(),d=new DataView(b),n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(b.slice(20,20+n))),i=j.images[1],v=j.bufferViews[i.bufferView],start=n+28+v.byteOffset,bitmap=await createImageBitmap(new Blob([b.slice(start,start+v.byteLength)],{type:i.mimeType}));const out=[bitmap.width,bitmap.height];bitmap.close();return out;},path);
    assert.deepEqual(dims,[261,285]);console.log('PASS reverse image decode',id);
   }
   await page.evaluate(id=>openAward(id),id);
   await page.waitForFunction(()=>document.querySelector('#dContent [data-suv-photo] img')?.naturalWidth>0);
   assert.equal(await page.locator('#dContent [data-suv-demo]').getAttribute('data-model-src'),path);
   if(id==='rf-catherine'){assert.match(await page.locator('#dContent [data-suv-photo]').textContent(),/Нагрудная звезда ордена/);assert.match(await page.locator('[data-model-audit]').textContent(),/Показана только нагрудная звезда ордена образца 2012 года/);}
   await page.locator('[data-suv-mode="3d"]').click();
   await page.locator('#dContent [data-suv-panel] model-viewer').scrollIntoViewIfNeeded();
   await waitReady(page);
   assert.equal(await page.locator('#dContent [data-suv-panel] model-viewer').isVisible(),true);
   assert.equal(await page.locator('script[src*="vendor/model-viewer-4.1.0/model-viewer.min.js"]').count(),1);
   console.log('PASS browser model load via production same-origin loader',id);
   await page.evaluate(()=>closeDlg());
  }
  const refined=['refinement-3d-2027-01-01.json','refinement-3d-2027-01-01-batch2.json','refinement-3d-2027-01-01-final.json'].flatMap(f=>require('../docs/'+f).rows.filter(r=>r.status==='partially-refined'));
  for(const r of refined){
   await page.evaluate(id=>openAward(id),r.id);
   assert.equal(await page.locator('#dContent [data-suv-demo]').getAttribute('data-model-src'),r.model);
   await page.locator('[data-suv-mode="3d"]').click();
   await page.locator('#dContent [data-suv-panel] model-viewer').scrollIntoViewIfNeeded();
   await waitReady(page);
   const note=page.locator('#dContent [data-model-refinement]');
   assert.match(await note.textContent(),/Источник уточнения модели/);
   assert.equal(await note.locator('a').getAttribute('href'),r.source);
   await page.locator('[data-suv-side="reverse"]').click();
   await page.waitForFunction(()=>Math.abs(Math.abs(document.querySelector('#dContent [data-suv-panel] model-viewer').getCameraOrbit().theta)-Math.PI)<0.2,{},{timeout:5000});
   await page.evaluate(()=>closeDlg());
   console.log('PASS detailed model and reverse',r.id);
  }
  for(const [id,degree] of [['suvorov','II'],['kutuzov','I'],['ushakov','II'],['nakhimov','I'],['glory','I'],['khmelnitsky','I'],['maternal-glory','I'],['labour-glory','I'],['service','I']]){
   await page.evaluate(id=>openAward(id),id);
   const note=page.locator('[data-model-audit]');
   await note.waitFor({state:'attached'});assert.match(await note.textContent(),new RegExp(' '+degree+' степени'));
   await page.evaluate(()=>closeDlg());
   console.log('PASS degree note',id,degree);
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
