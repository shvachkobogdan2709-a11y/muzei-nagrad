const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
 let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);return res.end();}
 if(p===root)p=path.join(root,'index.html');
 fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(b);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 for(const file of ['index.html','exhibition.html','guides.html','heroes.html','quiz.html','sources.html','timeline.html']){
  const html=fs.readFileSync(file,'utf8');
  assert.equal((html.match(/class="fitting-card"/g)||[]).length,2,file);
  assert.match(html,/hall-design\.css\?v=2/);
  assert.match(html,/href="soviet\.html\?v=2"/);
  assert.match(html,/href="imperial\.html\?v=2"/);
  for(const [,attrs,script] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(script.trim()&&!/type\s*=/i.test(attrs)&&!script.trim().startsWith('{'))new Function(script);}
 }
 for(const viewport of [{width:1280,height:900},{width:390,height:844},{width:320,height:740}]){
  const page=await browser.newPage({viewport});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/exhibition.html',{waitUntil:'domcontentloaded'});
  await page.locator('#eras .era').first().waitFor({state:'visible'});
  for(const [era,room,asset] of [['empire','imperial','imperial'],['ussr','soviet','soviet']]){
   const tab=page.locator('#eras [data-era="'+era+'"]');
   await tab.click();
   assert.equal(await tab.getAttribute('aria-selected'),'true');
   const card=page.locator('#halls .fitting-card:visible');
   assert.equal(await card.count(),1);
   await card.scrollIntoViewIfNeeded();
   assert.equal(await card.getAttribute('href'),room+'.html?v=2');
   const photo=card.locator('img');
   await photo.evaluate(async img=>{await img.decode();});
   assert.equal(await photo.getAttribute('src'),'assets/'+asset+'-base.webp');
   assert.ok(await photo.evaluate(img=>img.naturalWidth>100));
   const metrics=await card.evaluate(el=>{
    const b=el.getBoundingClientRect(),a=el.querySelector('.fitting-action').getBoundingClientRect(),s=getComputedStyle(el);
    return {left:b.left,right:b.right,width:innerWidth,actionLeft:a.left,actionRight:a.right,hasBorder:s.borderTopStyle==='solid',display:s.display};
   });
   assert.ok(metrics.left>=-1&&metrics.right<=metrics.width+1,JSON.stringify(metrics));
   assert.ok(metrics.actionLeft>=metrics.left&&metrics.actionRight<=metrics.right+1);
   assert.ok(metrics.hasBorder&&metrics.display==='grid');
   await Promise.all([page.waitForURL('**/'+room+'.html?v=2'),card.click()]);
   await page.locator('#preview svg').waitFor();
   await page.goBack({waitUntil:'domcontentloaded'});
   await page.locator('#eras .era').first().waitFor({state:'visible'});
  }
  await page.locator('#eras [data-era="rf"]').click();
  assert.equal(await page.locator('#halls .fitting-card:visible').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS '+viewport.width+'px: both fitting cards, correct images and navigation, RF hidden, no overflow');
  await page.close();
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
