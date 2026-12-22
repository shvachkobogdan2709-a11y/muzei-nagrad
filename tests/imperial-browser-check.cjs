const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+process.cwd()+'/imperial.html');
 await page.waitForSelector('#preview svg');
 assert.equal(await page.locator('#catalog button').count(),15);
 const stats=await page.evaluate(()=>({total:data.length,variants:data.reduce((n,a)=>n+a.grades.length,0),ids:data.map(a=>a.id)}));console.log(stats);
 
 for(const id of stats.ids){
  await page.locator('[data-id="'+id+'"]').click();
  const buttons=page.locator('#degrees button');let n=await buttons.count();
  for(let i=0;i<n;i++){
   await buttons.nth(i).click();
   if(await page.locator('#wear').textContent()==='Надеть на мундир')await page.locator('#wear').click();
   assert.equal(await page.evaluate(()=>worn.get(current)),i);
   assert.ok(await page.locator('#preview svg').count());
   assert.ok((await page.locator('#degree-description').textContent()).length>10);
  }
  if(n>1){
   await page.locator('#compare').click();
   assert.equal(await page.locator('#compare-grid .compare-card').count(),n);
   await page.locator('#close-compare').click();
  }
  await page.locator('#wear').click();
 }
 await page.locator('#search').fill('георгиевская');
 assert.equal(await page.locator('#catalog button').count(),1);
 await page.locator('#search').fill('несуществующее');assert.equal(await page.locator('#catalog button').count(),0);
 await page.locator('#search').fill('');
 await page.locator('#category').selectOption('order');assert.equal(await page.locator('#catalog button').count(),9);
 await page.locator('#category').selectOption('all');
 await page.locator('[data-id="george"]').click();await page.locator('#degrees button').nth(0).click();await page.locator('#wear').click();
 await page.locator('[data-id="vladimir"]').click();await page.locator('#degrees button').nth(0).click();await page.locator('#wear').click();
 assert.equal(await page.evaluate(()=>worn.has('george')),false);
 await page.locator('#compare').click();
 await page.locator('[data-compare-view="chest"]').click(); assert.equal(await page.locator('#compare-grid svg').first().getAttribute('viewBox'),'260 145 620 760');
 await page.locator('#compare-grid button').nth(2).click();assert.equal(await page.evaluate(()=>worn.get('vladimir')),2);
 await page.locator('figure nav button[data-view="chest"]').click();assert.equal(await page.locator('#preview svg').getAttribute('viewBox'),'260 145 620 760');
 await page.locator('#clear').click();assert.equal(await page.evaluate(()=>worn.size),0);
 assert.deepEqual(errors,[]);
 let mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true});
 await mobile.goto('file://'+process.cwd()+'/imperial.html?award=imp-anna');
 assert.equal(await mobile.locator('#award-name').textContent(),'Орден Святой Анны');
 
 await mobile.locator('#degrees button').nth(3).click();
 assert.equal(await mobile.evaluate(()=>worn.get('anna')),3);
 await mobile.locator('#compare').click();
 assert.equal(await mobile.locator('.compare-card').count(),4);
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 
 await mobile.locator('#close-compare').click(); await mobile.locator('[data-id="george-cross"]').click(); assert.equal(await mobile.locator('#award-name').textContent(),'Георгиевский крест');
 console.log('PASS all variants, compare, search/filter, sash conflict, zoom, reset, deep link, mobile, no JS errors');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
