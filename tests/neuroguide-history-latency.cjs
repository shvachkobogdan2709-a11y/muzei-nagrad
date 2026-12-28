const assert=require('node:assert/strict'),fs=require('node:fs'),{performance}=require('node:perf_hooks'),{chromium}=require('playwright');
(async()=>{
 const base='http://127.0.0.1:8765/',b=await chromium.launch({args:['--no-sandbox']});
 const results=[];
 try{
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
   const p=await b.newPage({viewport});
   await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await p.addInitScript(()=>localStorage.setItem('guide-voice','off'));
   await p.goto(base+'heroes.html',{waitUntil:'domcontentloaded'});
   assert.equal(await p.locator('#svoGrid article.vet').count(),8);
   assert.equal(await p.locator('[data-grad-evidence]').count(),0);
   assert.equal(await p.locator('#svoGrid [data-award-evidence]').count(),0);
   assert.equal(await p.locator('#svoGrid .vet-aw .g-chip').count(),4);
   assert.equal(await p.locator('#svoAwardGrid button').count(),4);
   await p.locator('#navGuide').click();
   for(const [kind,q,re] of [
    ['first','Когда учредили орден Славы?',/1943/],
    ['comparison','Сравни орден Ленина и орден Красной Звезды по материалу',/Орден Ленина/],
    ['source','Какие источники подтверждают сведения об ордене Ленина?',/источник|Источниковедческий/i],
    ['archive','Какими наградами награждён Лызлов?',/Орден Мужества/],
    ['archive-partial','Какие награды получил Есаулков?',/не нашёл однозначного перечня/],
    ['archive-pending','Какие награды у Рязанова?',/не нашёл однозначного перечня/],
    ['archive-individual','Какие награды Бадртдинова?',/II степени/]
   ]){
    await p.locator('#gInput').fill(q);
    const start=performance.now();
    await p.locator('#gForm button[type=submit]').click();
    await p.waitForFunction(()=>!document.querySelector('.g-typing'),{}, {timeout:20000});
    const msg=p.locator('#gLog .g-msg').last();
    assert.match(await msg.innerText(),re,kind);
    if(kind.startsWith('archive'))assert.equal(await msg.locator('[data-museum-answer="grad-awards"]').count(),1);
    if(kind==='archive-individual'){
     assert.equal(await msg.locator('li').count(),3);
     assert(!/не подтверждена|поисковый фрагмент|Требуется первичный источник/i.test(await msg.innerText()));
    }
    const ms=Math.round(performance.now()-start); results.push({viewport:viewport.width,kind,ms});
    console.log('LATENCY',viewport.width,kind,ms+'ms');
   }
   await p.close();
  }
 }finally{await b.close();fs.mkdirSync('audit-output',{recursive:true});fs.writeFileSync('audit-output/neuroguide-latency.json',JSON.stringify({scope:'End-to-end local browser response with speech disabled and external requests blocked; includes Playwright overhead, not production network or TTS latency.',results},null,2));}
})().catch(err=>{console.error(err);process.exit(1)});
