const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+process.cwd()+'/soviet.html');
 await page.waitForSelector('#preview svg');
 assert.equal(await page.locator('#catalog button').count(),46);
 assert.equal(await page.evaluate(()=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i.naturalWidth===1086);i.onerror=reject;i.src='assets/soviet-base.webp'})),true);
 const stats=await page.evaluate(()=>({total:data.length,variants:data.reduce((n,a)=>n+a.grades.length,0),ids:data.map(a=>a.id)}));console.log(stats);
 assert.equal(stats.variants,64);
 const files=await page.evaluate(()=>data.flatMap(a=>a.grades.map(v=>photoFor(a,v))));
 assert.equal(new Set(files).size,64);
 assert.equal(await page.evaluate(async files=>{await Promise.all(files.map(src=>{let img=new Image();img.src=src;return img.decode();}));return true;},files),true);
 for(const path of files)assert.ok(fs.statSync(path).size>1000);
 await page.locator('#clear').click();
 for(const id of stats.ids){
  await page.locator('[data-id="'+id+'"]').click();
  const buttons=page.locator('#degrees button');let n=await buttons.count();
  for(let i=0;i<n;i++){
   await buttons.nth(i).click();
   if(await page.locator('#wear').textContent()==='Надеть на китель')await page.locator('#wear').click();
   assert.equal(await page.evaluate(()=>worn.get(current)),i);
   assert.ok(await page.locator('#preview svg').count());
   assert.equal(await page.locator('#preview .award-photo[data-award="'+id+'"]').getAttribute('href'),'assets/soviet-awards/'+id+'-'+i+'.webp');
   assert.equal(await page.locator('#photo').getAttribute('src'),'assets/soviet-awards/'+id+'-'+i+'.webp');
   assert.ok((await page.locator('#degree-description').textContent()).length>10);
  }
  if(n>1){
   await page.locator('#compare').click();
   assert.equal(await page.locator('#compare-grid .compare-card').count(),n);
   assert.equal(new Set(await page.locator('#compare-grid .grade-detail').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src')))).size,n);
   await page.locator('#close-compare').click();
  }
  await page.locator('#wear').click();
 }
 await page.locator('#search').fill('суворова');
 assert.equal(await page.locator('#catalog button').count(),1);
 await page.locator('#search').fill('несуществующее');assert.equal(await page.locator('#catalog button').count(),0);
 await page.locator('#search').fill('');
 await page.locator('#category').selectOption('order');assert.equal(await page.locator('#catalog button').count(),21);
 await page.locator('#category').selectOption('all');
 await page.locator('[data-id="glory"]').click();await page.locator('#degrees button').nth(0).click();await page.locator('#wear').click();
 await page.locator('[data-id="patriotic"]').click();await page.locator('#degrees button').nth(0).click();await page.locator('#wear').click();
 assert.equal(await page.evaluate(()=>worn.has('glory')&&worn.has('patriotic')),true);
 await page.locator('#compare').click();
 await page.locator('[data-compare-view="right"]').click();
 assert.equal(await page.locator('#compare-grid .compare-card > svg').first().getAttribute('viewBox'),'116 215 420 710');
 await page.locator('#compare-grid button').nth(1).click();assert.equal(await page.evaluate(()=>worn.get('patriotic')),1);
 await page.locator('figure nav button[data-view="left"]').click();assert.equal(await page.locator('#preview svg').getAttribute('viewBox'),'550 215 420 710');
 await page.locator('#close-compare').click();
 await page.locator('#clear').click();assert.equal(await page.evaluate(()=>worn.size),0);
 assert.deepEqual(errors,[]);
 let mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true});
 await mobile.goto('file://'+process.cwd()+'/soviet.html?award=maternal-glory');
 assert.equal(await mobile.locator('#award-name').textContent(),'Орден «Материнская слава»');
 await mobile.locator('#degrees button').nth(2).click();
 assert.equal(await mobile.evaluate(()=>worn.get('maternal-glory')),2);
 await mobile.locator('#compare').click();
 assert.equal(await mobile.locator('.compare-card').count(),3);
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await mobile.locator('#close-compare').click();
 await mobile.locator('[data-id="glory"]').click();assert.equal(await mobile.evaluate(()=>current),'glory');
 for(const path of ['index.html','exhibition.html','guides.html','heroes.html','quiz.html','sources.html','timeline.html']){
  const html=fs.readFileSync(path,'utf8');
  assert.match(html,/href="soviet\.html\?v=2"/);
  assert.match(html,/soviet\.html\?v=2&amp;award=/);
  assert.match(html,/body\[data-era="ussr"\] #halls \.soviet-fitting/);
  for(const [,attrs,script] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
   if(script.trim() && !/type\s*=/i.test(attrs) && !script.trim().startsWith('{'))new Function(script);
  }
 }
 console.log('PASS 46 awards, 64 distinct decoded photo assets, compare, search/filter, multiple awards, zoom, reset, deep links, mobile, museum integration, no JS errors');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
