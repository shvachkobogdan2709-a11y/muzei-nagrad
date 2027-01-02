const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const options={headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']};
if(process.env.CHROMIUM_PATH)options.executablePath=process.env.CHROMIUM_PATH;
(async()=>{
 const browser=await chromium.launch(options);
 try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [hall,total] of [['imperial',15],['soviet',46],['rf',22]]){
  await page.goto('file://'+process.cwd()+'/'+hall+'.html');
  const results=await page.evaluate(hall=>{
   const parse=s=>new DOMParser().parseFromString(s,'image/svg+xml').documentElement;
   let variants=0;
   for(const a of data)for(const [n,v] of a.grades.entries()){
    variants++;
    const e=hall==='imperial'?getGrade(a,v):{a,v,n};
    const svg=parse(scene([e]));
    if(svg.tagName!=='svg'||svg.querySelector('parsererror'))throw Error(a.id+' invalid SVG');
    if(hall!=='imperial'){
      const pics=[...svg.querySelectorAll('.award-photo')];
      const eparts=hall==='rf'?v.parts:[{pos:a.position}];
      if(pics.length!==eparts.length)throw Error(a.id+' missing part');
      pics.forEach((pic,i)=>{
       const pos=eparts[i].pos,x=Number(pic.getAttribute('x')),y=Number(pic.getAttribute('y')),w=Number(pic.getAttribute('width')),h=Number(pic.getAttribute('height'));
       if(!(w>0&&h>0&&x>=0&&y>=0&&x+w<=1086&&y+h<=1448))throw Error(a.id+' invalid geometry');
       const cx=x+w/2;
       if(pos==='right'&&cx>=543)throw Error(a.id+' wrong right side');
       if(['left','high','victory','chest','star','sash'].includes(pos)&&cx<=543)throw Error(a.id+' wrong left side');
       if(pos==='neck'&&Math.abs(cx-543)>.1)throw Error(a.id+' wrong neck side');
      });
    }
   }
   function place(pairs){
    const es=pairs.map(([id,n])=>{const a=byId[id],v=a.grades[n];return hall==='imperial'?getGrade(a,v):{a,v,n};});
    return parse(scene(es));
   }
   if(hall==='imperial'){
    const expected={andrew:['right','left'],catherine:['right','left'],nevsky:['left','left'],'white-eagle':['left','left'],george:['right','left'],vladimir:['right','left'],anna:['left','right'],stanislav:['right','left']};
    for(const [id,[side,star]] of Object.entries(expected)){
     const g=byId[id].grades[0];if(g.side!==side||g.star!==star)throw Error(id+' wrong shoulder/star');
    }
    for(const id of ['george','vladimir'])if(byId[id].grades.map(v=>v.kind).join()!=='sash,neck,neck,chest')throw Error(id+' degrees');
    const order=byId.anna.grades.map(v=>v.kind).join();if(order!=='sash,neck,chest,separate')throw Error('Anna degrees');
    if(!place([['anna',3]]).textContent.includes('Вне мундира'))throw Error('Anna IV shown on the uniform');
   }
   if(hall==='soviet'){
    const svg=place([['red-star',0],['patriotic',1],['suvorov',0],['lenin',0],['courage',0],['gold-star',0],['victory',0]]);
    const pics=Object.fromEntries([...svg.querySelectorAll('.award-photo')].map(e=>[e.dataset.award,{x:+e.getAttribute('x')+(+e.getAttribute('width'))/2,y:+e.getAttribute('y')}]));
    if(!(pics.suvorov.x>pics.patriotic.x&&pics['red-star'].y>pics.suvorov.y))throw Error('Soviet right-side precedence');
    if(!(pics.lenin.x<pics.courage.x&&pics['gold-star'].y<pics.lenin.y&&pics.victory.y>pics.lenin.y))throw Error('Soviet left-side/high/victory precedence');
    if(!document.querySelector('.intro').textContent.includes('повседневного'))throw Error('Unqualified form reconstruction');
   }
   if(hall==='rf'){
    const svg=place([['rf-merit',1],['rf-george',1],['rf-hero',0],['rf-courage',0]]);
    const neck=[...svg.querySelectorAll('[data-part="neck"]')],stars=[...svg.querySelectorAll('[data-part="star"]')];
    const textiles=[...svg.querySelectorAll('[data-neck-ribbon]')];
    if(textiles.length!==neck.length||textiles.some(t=>!(t.compareDocumentPosition(neck[0])&Node.DOCUMENT_POSITION_FOLLOWING)))throw Error('RF ribbon must be behind badges');
    for(const arr of [neck,stars]){
     if(arr.length!==2||arr[0].dataset.award!=='rf-george'||arr[1].dataset.award!=='rf-merit')throw Error('RF precedence');
     if(+arr[0].getAttribute('y')+(+arr[0].getAttribute('height'))>+arr[1].getAttribute('y'))throw Error('RF overlapping pieces');
    }
    worn.clear();wear('rf-andrew',0);wear('rf-catherine',0);render();
    if(worn.has('rf-andrew')||!worn.has('rf-catherine')||!document.querySelector('#notice').textContent.includes('снята'))throw Error('RF sash conflict');
   }
   return {total:data.length,variants};
  },hall);
  assert.equal(results.total,total);
  console.log('PASS',hall,results);
  for(const width of [390,320]){
   await page.setViewportSize({width,height:844});await page.reload();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),hall+' overflow at '+width);
  }
  await page.setViewportSize({width:1280,height:900});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS all 83 exhibits, historical placement/degree variants, combination rules and mobile layout');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
