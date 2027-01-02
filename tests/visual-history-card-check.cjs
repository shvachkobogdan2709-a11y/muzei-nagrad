const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const manifests=['refinement-3d-2027-01-01.json','refinement-3d-2027-01-01-batch2.json','refinement-3d-2027-01-01-final.json'].map(f=>require('../docs/'+f));
const rows=manifests.at(-1).rows;
assert.equal(rows.length,68);
assert.equal(new Set(rows.map(r=>r.id)).size,68);
assert.equal(new Set(rows.map(r=>r.model)).size,68);
const refined=new Map(manifests.flatMap(m=>m.rows.filter(r=>r.status==='partially-refined').map(r=>[r.id,r])));
assert.equal(refined.size,42);
for(const [id,r] of refined)assert.equal(rows.find(x=>x.id===id).model,r.model,id+' current refinement');

async function state(page){
 return page.evaluate(()=>{
  const root=document.querySelector('#dContent [data-suv-demo]'),v=root?.querySelector('[data-suv-panel] model-viewer');
  return {id:root?.dataset.awardId,registered:!!customElements.get('model-viewer'),src:v?.getAttribute('src'),loaded:v?.loaded,modelIsVisible:v?.modelIsVisible,panelHidden:root?.querySelector('[data-suv-panel]')?.hidden,status:root?.querySelector('[data-suv-status]')?.textContent,fallback:root?.querySelector('[data-suv-fallback]')?.textContent};
 });
}
async function waitReady(page){
 const result=await page.waitForFunction(()=>{
  const root=document.querySelector('#dContent [data-suv-demo]'),v=root?.querySelector('[data-suv-panel] model-viewer'),f=root?.querySelector('[data-suv-fallback]');
  if(f&&!f.hidden)return 'fallback';
  const src=v?.getAttribute('src'),canonical=root?.dataset.modelSrc;
  const correct=src&&canonical&&(src===canonical||(src.startsWith(canonical+'?museum-retry=')&&/^[-0-9]+$/.test(src.slice((canonical+'?museum-retry=').length))));
  return v?.loaded&&v.modelIsVisible&&correct&&!root.querySelector('[data-suv-panel]').hidden&&root.querySelector('[data-suv-status]').textContent.startsWith('Вращайте')?'ready':false;
 },null,{timeout:95000});
 assert.equal(await result.jsonValue(),'ready',JSON.stringify(await state(page)));
 assert(await page.locator('#dContent [data-suv-panel] model-viewer').isVisible());
}
async function verifyHash(base,row){
 const response=await fetch(new URL(row.model,base),{signal:AbortSignal.timeout(30000)});
 assert(response.ok,row.id+' HTTP '+response.status);
 const b=Buffer.from(await response.arrayBuffer());
 const hash=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(hash,row.gitBlob,row.id+' GLB blob hash');
}
async function verifyInventory(page){
 const ids=await page.evaluate(()=>Object.entries(awardModelSources));
 assert.deepEqual(ids.sort(([a],[b])=>a.localeCompare(b)),rows.map(r=>[r.id,r.model]).sort(([a],[b])=>a.localeCompare(b)));
}
async function checkCard(page,base,row,{hash=false,reopen=false}={}){
 const root=page.locator('#dContent [data-suv-demo]'),photo=root.locator('[data-suv-photo]'),viewer=root.locator('[data-suv-panel] model-viewer');
 if(hash)await verifyHash(base,row);
 await page.evaluate(id=>openAward(id),row.id);
 try{
  assert.equal(await root.getAttribute('data-award-id'),row.id);
  assert.equal(await root.getAttribute('data-model-src'),row.model);
  await page.waitForFunction(()=>document.querySelector('#dContent [data-suv-photo] img')?.naturalWidth>0,null,{timeout:25000});
  assert(await photo.isVisible());
  if(refined.has(row.id))assert.equal(await page.locator('#dContent [data-model-refinement] a').getAttribute('href'),refined.get(row.id).source);
  await root.locator('[data-suv-mode="3d"]').click();
  await viewer.scrollIntoViewIfNeeded();
  await waitReady(page);
  const actualSrc=await viewer.getAttribute('src');
  if(hash&&actualSrc!==row.model)await verifyHash(base,{...row,model:actualSrc});
  assert.equal(await root.locator('[data-suv-mode="3d"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('script[src*="vendor/model-viewer-4.1.0/model-viewer.min.js"]').count(),1);
  await root.locator('[data-suv-side="reverse"]').click();
  await page.waitForFunction(()=>Math.abs(Math.abs(document.querySelector('#dContent [data-suv-panel] model-viewer').getCameraOrbit().theta)-Math.PI)<.2,null,{timeout:10000});
  await root.locator('[data-suv-side="front"]').click();
  await page.waitForFunction(()=>Math.abs(document.querySelector('#dContent [data-suv-panel] model-viewer').getCameraOrbit().theta)<.2,null,{timeout:10000});
  await root.locator('[data-suv-reset]').click();
  await page.waitForFunction(()=>Math.abs(document.querySelector('#dContent [data-suv-panel] model-viewer').getCameraOrbit().phi-75*Math.PI/180)<.2,null,{timeout:10000});
  await root.locator('[data-suv-mode="photo"]').click();
  assert(await photo.isVisible());
  assert(!(await viewer.isVisible()));
  assert.equal(await root.locator('[data-suv-mode="photo"]').getAttribute('aria-pressed'),'true');
  if(reopen){await root.locator('[data-suv-mode="3d"]').click();await viewer.scrollIntoViewIfNeeded();await waitReady(page);}
 }catch(err){
  console.error('CARD DIAGNOSTICS',JSON.stringify(await state(page)));throw err;
 }finally{await page.evaluate(()=>closeDlg());}
}
module.exports={rows,refined,state,waitReady,verifyInventory,checkCard};
