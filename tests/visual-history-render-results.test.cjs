const {test}=require('node:test');
const assert=require('node:assert/strict');
const {assertRenderResults}=require('./visual-history-full-render.cjs');
const rows=Array.from({length:68},(_,i)=>({id:'model-'+i}));
const good=()=>rows.map(({id})=>({id,status:'rendered',photoLoaded:true}));
test('accepts 68 unique successful models and reference images',()=>assert.doesNotThrow(()=>assertRenderResults(rows,good())));
test('rejects a failed model render even with 68 results',()=>{
 const results=good();results[5]={id:rows[5].id,status:'review-render-error',error:'Resource not found'};
 assert.throws(()=>assertRenderResults(rows,results),/model-5.*review-render-error/);
});
test('rejects a missing reference image',()=>{
 const results=good();results[6].photoLoaded=false;
 assert.throws(()=>assertRenderResults(rows,results),/model-6.*photoLoaded/);
});
test('rejects fewer than 68 results',()=>assert.throws(()=>assertRenderResults(rows,good().slice(1)),/68 render results/));
test('rejects duplicate result IDs',()=>{
 const results=good();results[0].id=results[1].id;
 assert.throws(()=>assertRenderResults(rows,results),/duplicate render result IDs/);
});
test('rejects unexpected ID replacing an expected model',()=>{
 const results=good();results[10].id='unexpected';
 assert.throws(()=>assertRenderResults(rows,results),/model-10.*missing/);
});
test('rejects duplicate inventory IDs',()=>{
 const invalid=rows.map(row=>({...row}));invalid[0].id=invalid[1].id;
 assert.throws(()=>assertRenderResults(invalid,good()),/duplicate inventory IDs/);
});
