const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base='http://127.0.0.1:8765/';
const options={headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']};
if(process.env.CHROMIUM_PATH)options.executablePath=process.env.CHROMIUM_PATH;
(async()=>{
 const browser=await chromium.launch(options);
 try{
 const page=await browser.newPage({viewport:{width:430,height:900},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('blob:')?r.continue():r.abort());
 await page.goto(base+'index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof openAward==='function'&&window.AtlasUniform&&typeof window.loadMuseumModelViewer==='function');
 const all=await page.evaluate(()=>AtlasUniform.supported);assert.equal(all.length,56);
 const shard=Number(process.env.UNIFORM_SHARD??-1),ids=all.filter((_,i)=>shard<0||i%2===shard);
 fs.mkdirSync('screenshots',{recursive:true});
 for(const id of ids){
  await page.evaluate(id=>openAward(id),id);
  const root=page.locator('[data-suv-demo]'),viewer=root.locator('[data-uniform-viewer]');
  await root.locator('[data-uniform-mode]').click();
  await page.waitForFunction(()=>document.querySelector('[data-uniform-viewer]')?.loaded,undefined,{timeout:25000});
  const dimensions=await viewer.evaluate(e=>{const d=e.getDimensions();return [d.x,d.y,d.z]});
  assert.ok(dimensions[0]>.5&&dimensions[1]>.7&&dimensions[2]>.15,id+' invalid dimensions '+dimensions);
  await root.locator('[data-uniform-closeup]').click();await root.locator('[data-uniform-reset]').click();
  if(['rf-hero','rf-otvaga','gold-star','red-star','courage','patriotic','kutuzov'].includes(id)){
   await viewer.screenshot({path:'screenshots/'+id+'.png'});
   await root.locator('[data-suv-mode="photo"]').click();
   assert.equal(await root.locator('[data-uniform-panel]').isVisible(),false,id);
   await root.locator('[data-suv-mode="3d"]').click();
   await page.waitForFunction(()=>document.querySelector('[data-suv-panel] model-viewer')?.loaded,undefined,{timeout:25000});
  }
  console.log('PASS',id,dimensions.join(','));
 }
 await page.evaluate(()=>openAward('rf-andrew'));
 assert.equal(await page.locator('[data-uniform-mode]').count(),0);
 console.log('PASS',ids.length,'3D fitting views; photo/3D switching and unsupported special cases');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
