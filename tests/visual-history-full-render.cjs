const assert=require('node:assert/strict'),fs=require('node:fs');
function assertRenderResults(rows,results){
 const expected=rows.map(row=>row.id);
 assert.equal(expected.length,68,'expected 68 active models');
 assert.equal(new Set(expected).size,68,'duplicate inventory IDs');
 assert.equal(results.length,68,'expected 68 render results');
 const byId=new Map(results.map(row=>[row.id,row]));
 assert.equal(byId.size,68,'duplicate render result IDs');
 const failures=expected.filter(id=>{
  const result=byId.get(id);
  return !result||result.status!=='rendered'||result.photoLoaded!==true;
 }).map(id=>({id,result:byId.get(id)||'missing'}));
 assert.equal(failures.length,0,'Incomplete model audit: '+JSON.stringify(failures));
}
module.exports={assertRenderResults};
if(require.main===module)(async()=>{
 const {chromium}=require('playwright');
 const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const results=[];
 let rows=[];
 fs.mkdirSync('audit-output/views',{recursive:true});
 try{
  const page=await browser.newPage({viewport:{width:950,height:700}});
  const base='http://127.0.0.1:8765/';
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'index.html',{waitUntil:'domcontentloaded'});
  await page.addScriptTag({url:base+'node_modules/@google/model-viewer/dist/model-viewer.min.js',type:'module'});
  await page.waitForFunction(()=>customElements.get('model-viewer'));
  rows=JSON.parse(fs.readFileSync('audit-output/model-inventory.json')).rows.filter(r=>r.model);
  await page.evaluate(()=>{ document.body.innerHTML='<main style="background:#e8e8e8;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:12px"><div><p id="caption"></p><img id="reference" alt="Фото карточки" style="width:430px;height:560px;object-fit:contain;background:white"></div><div id="view"></div></main>';});
  for(const row of rows){
   try{
    await page.evaluate(({id,photo,model})=>{
     document.querySelector('#caption').textContent=id;
     const img=document.querySelector('#reference');if(photo)img.src=photo;else img.removeAttribute('src');
     const viewer=document.createElement('model-viewer');viewer.setAttribute('src',model);viewer.setAttribute('camera-controls','');viewer.setAttribute('camera-orbit','0deg 75deg 105%');viewer.style.cssText='width:430px;height:580px;background:#fff';document.querySelector('#view').replaceChildren(viewer);
    },row);
    await page.waitForFunction(()=>document.querySelector('model-viewer')?.loaded,{}, {timeout:14000});
    await page.waitForFunction(()=>document.querySelector('#reference')?.complete,{}, {timeout:14000});
    for(const [angle,label] of [[0,'a'],[180,'b']]){
     await page.evaluate(angle=>{const v=document.querySelector('model-viewer');v.cameraOrbit=angle+'deg 75deg 105%';v.jumpCameraToGoal();},angle);
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     await page.screenshot({path:'audit-output/views/'+row.id+'-'+label+'.png'});
    }
    const photoLoaded=await page.locator('#reference').evaluate(el=>el.naturalWidth>0);
    results.push({id:row.id,status:'rendered',photoLoaded}); console.log('RENDER',row.id,'photo='+photoLoaded);
   }catch(e){results.push({id:row.id,status:'review-render-error',error:String(e).slice(0,200)});console.log('RENDER REVIEW',row.id,String(e).slice(0,120));}
  }
 }finally{await browser.close();fs.writeFileSync('audit-output/model-render.json',JSON.stringify({warning:'Two opposite camera angles, not certified front/reverse. Rendering success is not historical accuracy.',results},null,2));}
 console.log('RENDER SUMMARY',results.filter(x=>x.status==='rendered'&&x.photoLoaded===true).length,'of',results.length);
 assertRenderResults(rows,results);
})().catch(err=>{console.error(err);process.exit(1)});
