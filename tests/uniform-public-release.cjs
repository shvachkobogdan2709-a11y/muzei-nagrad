const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{chromium}=require('playwright');
const base='https://shvachkobogdan2709-a11y.github.io/muzei-nagrad/';
const paths=['imperial.html','soviet.html','rf.html','assets/atlas-uniform-v1.js',...['index','exhibition','guides','heroes','quiz','sources','timeline','tours'].map(x=>x+'.html')];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const expected=new Map(paths.map(p=>[p,hash(fs.readFileSync(p))]));
(async()=>{
 let pending=paths.slice();
 for(let i=0;i<30&&pending.length;i++){
  const checks=await Promise.all(pending.map(async p=>{
   try{
    const r=await fetch(base+p+'?stage4='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
    return r.ok&&hash(Buffer.from(await r.arrayBuffer()))===expected.get(p)?null:p;
   }catch{return p;}
  }));
  pending=checks.filter(Boolean);
  if(pending.length){console.log('Waiting for deployed bytes:',pending.join(', '));await new Promise(r=>setTimeout(r,12000));}
 }
 assert.deepEqual(pending,[],'Published assets do not match tested commit');
 console.log('PASS byte identity of 3 fitting halls, shared composer, 8 entry pages');
 const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('blob:')?r.continue():r.abort());
  for(const [path,id,degree] of [['imperial.html','anna',3],['soviet.html','patriotic',1],['rf.html','rf-george',1]]){
   await page.goto(base+path+'?award='+id+'&stage4='+Date.now(),{waitUntil:'domcontentloaded'});
   await page.locator('#preview svg').waitFor();
   await page.locator('#degrees button').nth(degree).click();
   await page.locator('#compare').click();
   assert.ok(await page.locator('#compare-grid .compare-card').count()>1,path);
   await page.locator('#close-compare').click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' mobile width');
   await page.evaluate(async()=>{for(const im of document.querySelectorAll('#preview image')){const i=new Image();i.src=im.getAttribute('href');await i.decode();}});
   console.log('PASS public fitting and grade comparison',path);
  }
  await page.goto(base+'index.html?stage4='+Date.now(),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.AtlasUniform?.supported.length===56&&typeof openAward==='function');
  await page.evaluate(()=>openAward('rf-catherine'));
  await page.locator('[data-suv-mode="3d"]').click();
  await page.waitForFunction(()=>{const panel=document.querySelector('[data-suv-panel]'),v=panel?.querySelector('model-viewer');return !panel?.hidden&&v?.loaded&&v.getAttribute('src');},undefined,{timeout:42000});
  assert.ok(await page.locator('[data-suv-panel] model-viewer').isVisible());
  await page.locator('[data-suv-side="reverse"]').click();
  console.log('PASS public standalone first load and reverse');
  for(const id of ['gold-star','kutuzov','courage','rf-hero','rf-otvaga']){
   await page.evaluate(id=>openAward(id),id);
   await page.locator('[data-uniform-mode]').click();
   await page.waitForFunction(()=>document.querySelector('[data-uniform-viewer]')?.loaded,undefined,{timeout:30000});
   const dim=await page.locator('[data-uniform-viewer]').evaluate(e=>e.getDimensions().y);
   assert.ok(dim>.7,id+' composed dimension');
   await page.locator('[data-suv-mode="photo"]').click();
   assert.equal(await page.locator('[data-uniform-panel]').isVisible(),false);
   console.log('PASS public volume fitting',id);
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
