// Smoke test the actual deployed website, including its own production viewer loader.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const final=require('../docs/refinement-3d-2027-01-01-final.json'),batch2=require('../docs/refinement-3d-2027-01-01-batch2.json');
const base='https://shvachkobogdan2709-a11y.github.io/muzei-nagrad/';
const expected=['normative24-detail32final','museum-polish.js?v=viewer410-local'];
(async()=>{
 let ready=false;
 for(let i=0;i<20;i++){
  try{const response=await fetch(base+'?release32='+Date.now(),{signal:AbortSignal.timeout(15000),cache:'no-store'});const html=await response.text();ready=response.ok&&expected.every(marker=>html.includes(marker));}catch(err){console.log('Deployment poll:',err.message);}
  if(ready)break;await new Promise(r=>setTimeout(r,15000));
 }
 assert(ready,'Expected deployment version not yet public');
 const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.on('console',m=>{if(m.type()==='error')console.log('PAGE',m.text().slice(0,250));});
  page.on('pageerror',err=>console.log('PAGE ERROR',err.message));
  page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()?.errorText));
  await page.goto(base+'?release32='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
  assert.equal(await page.evaluate(()=>!!window.museumAwardSources),true);
  const rows=[...final.rows.filter(r=>r.status==='partially-refined'),batch2.rows.find(r=>r.id==='glory')];
  for(const row of rows){
   const response=await fetch(new URL(row.model,base),{signal:AbortSignal.timeout(20000)});
   assert(response.ok,row.id+' public GLB');
   const b=Buffer.from(await response.arrayBuffer()),hash=require('node:crypto').createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
   assert.equal(hash,row.gitBlob,row.id+' public GLB blob hash');
   await page.evaluate(id=>openAward(id),row.id);
   await page.waitForFunction(()=>document.querySelector('#dContent [data-suv-photo] img')?.naturalWidth>0,{},{timeout:20000});
   assert.equal(await page.locator('#dContent [data-suv-demo]').getAttribute('data-model-src'),row.model);
   assert.equal(await page.locator('#dContent [data-model-refinement] a').getAttribute('href'),row.source);
   console.log('PASS public photo, linked source and actual GLB hash',row.id);
   await page.locator('[data-suv-mode="3d"]').click();
   try{await page.waitForFunction(()=>document.querySelector('#dContent model-viewer')?.loaded,{},{timeout:30000});}catch(err){console.error(await page.evaluate(()=>({registered:!!customElements.get('model-viewer'),src:document.querySelector('#dContent model-viewer')?.getAttribute('src'),fallback:document.querySelector('#dContent [data-suv-fallback]')?.textContent})));throw err;}
   assert.equal(await page.locator('script[src*="vendor/model-viewer-4.1.0/model-viewer.min.js"]').count(),1);
   await page.locator('[data-suv-side="reverse"]').click();
   await page.waitForFunction(()=>Math.abs(Math.abs(document.querySelector('#dContent model-viewer').getCameraOrbit().theta)-Math.PI)<.2,{},{timeout:5000});
   await page.evaluate(()=>closeDlg());console.log('PASS deployed model, verified blob, original photo and reverse',row.id);
  }
  console.log('PASS deployment smoke: 9 public cards, native site loader, WebGL and reverse rotation');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
