const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const options={headless:true,args:['--no-sandbox']};if(process.env.CHROMIUM_PATH)options.executablePath=process.env.CHROMIUM_PATH;
 const browser=await chromium.launch(options);
 try{
 const errors=[];
 const page=await browser.newPage({viewport:{width:1280,height:900}});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('rf.html')+'?award=rf-merit');
 await page.locator('#preview svg').waitFor();
 assert.equal(await page.locator('#catalog button').count(),22);
 assert.equal(await page.locator('#award-name').innerText(),'Орден «За заслуги перед Отечеством»');
 const inv=await page.evaluate(()=>data.map(a=>[a.id,a.grades.map(v=>v.parts.map(p=>p.img))]));
 assert.equal(inv.reduce((n,a)=>n+a[1].length,0),32);
 const files=[...new Set(inv.flatMap(a=>a[1].flat()))].map(s=>'assets/rf-awards/'+s+'.webp');
 await page.evaluate(async files=>{await Promise.all(['assets/rf-base.webp',...files].map(src=>{let img=new Image();img.src=src;return img.decode();}));},files);
 for(let f of files)assert.ok(fs.statSync(f).size>1000);
 await page.locator('#clear').click();
 for(const [id,variants] of inv){
  await page.locator('#catalog [data-id="'+id+'"]').click();
  let btn=page.locator('#degrees button');assert.equal(await btn.count(),variants.length);
  for(let i=0;i<variants.length;i++){
    await btn.nth(i).click();
    if(await page.locator('#wear').innerText()==='Надеть на китель')await page.locator('#wear').click();
    let parts=await page.locator('#preview .award-photo[data-award="'+id+'"]').evaluateAll(es=>es.map(e=>e.getAttribute('href').split('/').pop().replace('.webp','')));
    assert.deepEqual(parts.sort(),variants[i].slice().sort(),id+' '+i);
  }
  if(variants.length>1){
   await page.locator('#compare').click();assert.equal(await page.locator('#compare-grid .compare-card').count(),variants.length);
   await page.locator('#compare-grid .compare-card').first().locator('button').click();
   assert.equal(await page.evaluate(()=>worn.get(current)),0);
   await page.locator('#close-compare').click();
  }
  await page.locator('#wear').click();
 }
 await page.locator('#search').fill('дружбы');assert.equal(await page.locator('#catalog button').count(),1);
 await page.locator('#search').fill('');await page.locator('#category').selectOption('order');assert.equal(await page.locator('#catalog button').count(),9);
 await page.locator('#category').selectOption('all');await page.locator('#catalog [data-id="rf-george"]').click();await page.locator('#degrees button').first().click();await page.locator('#wear').click();
 await page.locator('#compare').click();
 if(process.env.RF_SCREENSHOTS){await page.locator('#comparison').screenshot({path:'desktop-comparison.png'});await page.locator('#close-compare').click();await page.locator('figure').screenshot({path:'desktop-sash.png'});}
 for(const width of [390,320]){
   await page.setViewportSize({width,height:844});await page.goto('file://'+path.resolve('rf.html')+'?award=rf-george-cross');
   assert.equal(await page.locator('#degrees button').count(),4);await page.locator('#degrees button').nth(2).click();
   assert.equal(await page.locator('#preview .award-photo').getAttribute('href'),'assets/rf-awards/george-cross-3.webp');
   await page.locator('#compare').click();assert.equal(await page.locator('#compare-grid .compare-card').count(),4);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile overflow '+width);
   if(process.env.RF_SCREENSHOTS&&width===390){await page.locator('#comparison').screenshot({path:'mobile-comparison.png'});await page.locator('#close-compare').click();await page.locator('figure').screenshot({path:'mobile-uniform.png'});}
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: 22 awards, 32 variants, all image assets, wear/remove, degree selection, comparison, filters and deep links; 1280/390/320 px, no JS errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
