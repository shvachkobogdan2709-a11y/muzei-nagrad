const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {assertRenderResults}=require('./visual-history-full-render.cjs');
(async()=>{
 const base='http://127.0.0.1:8765/';
 const broken=base+'t01-intentional-missing.glb';
 const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage();
  let requests=0;
  await page.route('**/*',route=>{
   const url=route.request().url();
   if(url===broken){requests++;return route.fulfill({status:404,body:'Intentional test resource missing'});}
   return url.startsWith(base)?route.continue():route.abort();
  });
  await page.goto(base+'index.html',{waitUntil:'domcontentloaded'});
  await page.addScriptTag({url:base+'node_modules/@google/model-viewer/dist/model-viewer.min.js',type:'module'});
  await page.waitForFunction(()=>customElements.get('model-viewer'));
  const outcome=await page.evaluate(url=>new Promise((resolve,reject)=>{
   const viewer=document.createElement('model-viewer');
   viewer.style.cssText='width:200px;height:200px';
   const timeout=setTimeout(()=>reject(new Error('Missing model did not report an error')),15000);
   viewer.addEventListener('error',()=>{clearTimeout(timeout);resolve({status:'review-render-error',loaded:viewer.loaded});},{once:true});
   viewer.addEventListener('load',()=>{clearTimeout(timeout);reject(new Error('Unexpected successful load'));},{once:true});
   viewer.src=url;
   document.body.replaceChildren(viewer);
  }),broken);
  assert(requests>0,'missing model URL was requested');
  assert.equal(outcome.loaded,false);
  const rows=Array.from({length:68},(_,i)=>({id:'model-'+i}));
  const results=rows.map(({id})=>({id,status:'rendered',photoLoaded:true}));
  results[5]={id:rows[5].id,status:outcome.status,error:'Intentional HTTP 404'};
  assert.throws(()=>assertRenderResults(rows,results),/model-5.*review-render-error/);
  console.log('PASS real model-viewer error from intentional HTTP 404 rejects 68-row audit');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
