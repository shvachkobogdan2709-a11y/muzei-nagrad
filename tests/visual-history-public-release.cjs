// Run against actual public Pages or a local checkout, with the site's production loader.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {rows,verifyInventory,checkCard,waitReady}=require('./visual-history-card-check.cjs');
const base=process.env.MUSEUM_TEST_URL||'https://shvachkobogdan2709-a11y.github.io/muzei-nagrad/';
const local=!!process.env.MUSEUM_TEST_URL;
const expected=['normative24-detail32final','museum-polish.js?v=viewer410-local-33-r2'];
const shard=Number(process.env.MODEL_SHARD??0),count=Number(process.env.MODEL_SHARDS??1),mobile=process.env.MODEL_VIEWPORT==='mobile';
assert(Number.isInteger(count)&&count>=1&&count<=68&&Number.isInteger(shard)&&shard>=0&&shard<count);
const selected=rows.filter((_,i)=>i%count===shard);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let ready=false;
 for(let i=0;i<(local?5:24);i++){
  try{const response=await fetch(base+'?release33='+Date.now(),{signal:AbortSignal.timeout(15000),cache:'no-store'});const html=await response.text();ready=response.ok&&expected.every(marker=>html.includes(marker));}
  catch(err){console.log('Deployment poll:',err.message);}
  if(ready)break;await pause(local?1000:15000);
 }
 assert(ready,'Expected deployment version not yet public');
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:900}});
  page.on('console',m=>{if(m.type()==='error')console.log('PAGE',m.text().slice(0,250));});
  page.on('pageerror',err=>console.log('PAGE ERROR',err.message));
  page.on('requestfailed',r=>{if(/\.glb|model-viewer/.test(r.url()))console.log('REQUEST FAILED',r.url(),r.failure()?.errorText);});
  if(local)await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'?release33='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>window.museumAwardSources&&typeof window.loadMuseumModelViewer==='function');
  await verifyInventory(page);
  // A real failed GLB request must leave the original photo usable and allow a retry.
  if(local&&shard===0){
   const row=selected[0],url=new URL(row.model,base).href;
   await page.route(url,r=>r.abort('failed'));
   await page.evaluate(id=>openAward(id),row.id);
   try{
    await page.locator('#dContent [data-suv-mode="3d"]').click();
    await page.locator('#dContent [data-suv-fallback]').waitFor({state:'visible',timeout:95000});
    assert(await page.locator('#dContent [data-suv-photo]').isVisible());
    assert(!(await page.locator('#dContent [data-suv-panel] model-viewer').isVisible()));
    await page.unroute(url);
    await page.locator('#dContent [data-suv-mode="3d"]').click();
    await page.locator('#dContent [data-suv-panel] model-viewer').scrollIntoViewIfNeeded();
    await waitReady(page);
    assert.match(await page.locator('#dContent [data-suv-panel] model-viewer').getAttribute('src'),/\?museum-retry=/);
   }finally{await page.unroute(url);await page.evaluate(()=>closeDlg());}
   console.log('PASS intentional GLB network failure returns to photo and retry restores 3D',row.id);
  }
  const passed=[],failed=[];
  for(const row of selected){
   const start=Date.now();
   try{await checkCard(page,base,row,{hash:true,reopen:row===selected[0]});passed.push(row.id);console.log('PASS production card, GLB hash, photo, visible model, reverse, front, reset',row.id,(Date.now()-start)+'ms');}
   catch(err){failed.push(row.id);console.error('FAIL',row.id,err.message);}
  }
  console.log(JSON.stringify({deployment:local?'local':'public',viewport:mobile?'mobile':'desktop',shard,count,expected:selected.map(r=>r.id),passed,failed}));
  assert.deepEqual(passed,selected.map(r=>r.id),'Every expected card must pass');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
