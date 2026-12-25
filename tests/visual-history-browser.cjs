const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});
 try{
 for(const viewport of [{width:430,height:900},{width:1280,height:900}]){
 const page=await browser.newPage({viewport});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());
 await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof openAward==='function'&&document.getElementById('ngTour'));
 for(const id of ['imp-andrew','kutuzov','nakhimov','patriotic','suvorov','ushakov']){
  await page.evaluate(id=>openAward(id),id);
  await page.locator('[data-tour-award="'+id+'"]').waitFor({state:'visible'});
  assert.equal(await page.locator('#dContent [data-audio]').count(),0);
  await page.locator('[data-tour-award="'+id+'"]').click();
  assert.equal(await page.locator('#ngTour').evaluate(x=>x.open),true);
  assert.equal(await page.locator('#ngtAward').textContent(),await page.locator('#dTitle').textContent());
  assert.equal(await page.locator('[data-ngt=auto]').getAttribute('aria-pressed'),'false');
  assert.match(await page.locator('#ngtNarration').textContent(),/Дата и этапы/);
  await page.locator('[data-ngt=close]').click();
  await page.evaluate(()=>closeDlg());
 }
 await page.evaluate(()=>openAward('rf-merit'));
 await page.locator('[data-model-audit]').waitFor({state:'attached'});
 assert.match(await page.locator('[data-model-audit]').textContent(),/нагрудной звезды/);
 await page.evaluate(()=>closeDlg());
 await page.evaluate(()=>openAward('red-star'));assert.equal(await page.locator('#dContent [data-audio]').count(),1);
 for(const [pageName,id] of [['rf','rf-george'],['imperial','george'],['soviet','glory']]){
  await page.goto('http://127.0.0.1:8765/'+pageName+'.html?award='+id,{waitUntil:'domcontentloaded'});
  await page.locator('#preview svg').waitFor();
  assert.ok(await page.locator('#preview svg').isVisible());
 }
 console.log('PASS viewport',viewport.width);
 await page.close();
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
