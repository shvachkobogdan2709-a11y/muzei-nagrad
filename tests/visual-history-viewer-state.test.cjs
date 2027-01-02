const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const pages=['index','exhibition','guides','heroes','quiz','sources','timeline','tours'];
const extract=page=>fs.readFileSync(page+'.html','utf8').match(/function initSuvorovDemo\(\)\{[\s\S]*?\n\}(?=\r?\nconst awardModelSources)/)[0];
class Element {
 constructor(dataset={}){this.dataset=dataset;this.attrs=new Map();this.events={};this.hidden=false;this.isConnected=true;this.loaded=false;this.textContent='';}
 addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
 fire(type,detail){for(const fn of this.events[type]??[])fn({detail})}
 setAttribute(k,v){this.attrs.set(k,v)}
 removeAttribute(k){this.attrs.delete(k)}
 getAttribute(k){return this.attrs.get(k)??null}
 cloneNode(){return new Element()}
 replaceWith(next){this.isConnected=false;this.replace(next)}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(){
 let now=0,id=0;const tasks=new Map(),pending=[];
 let viewer=new Element(),photo=new Element(),panel=new Element(),status=new Element(),fallback=new Element();
 const b3=new Element({suvMode:'3d'}),bp=new Element({suvMode:'photo'}),front=new Element({suvSide:'front'}),back=new Element({suvSide:'reverse'}),reset=new Element();
 panel.hidden=true;fallback.hidden=true;panel.querySelector=()=>viewer;
 const root={isConnected:true,dataset:{modelSrc:'models/test.glb'},querySelector:s=>({'[data-suv-photo]':photo,'[data-suv-panel]':panel,'model-viewer':viewer,'[data-suv-status]':status,'[data-suv-fallback]':fallback,'[data-suv-reset]':reset})[s],querySelectorAll:s=>s==='[data-suv-mode]'?[bp,b3]:[front,back]};
 function attach(v){v.replace=next=>{viewer=next;attach(next)}}
 attach(viewer);
 const dlg={open:true};
 const ctx={dContent:{querySelector:()=>root},dlg,window:{loadMuseumModelViewer:()=>new Promise((resolve,reject)=>pending.push({resolve,reject}))},setTimeout:(fn,delay)=>{tasks.set(++id,{fn,at:now+delay});return id},clearTimeout:id=>tasks.delete(id)};
 vm.runInNewContext(extract('index')+'\ninitSuvorovDemo()',ctx);
 return {root,dlg,pending,photo,panel,status,fallback,b3,bp,front,back,reset,get viewer(){return viewer},async tick(ms){const end=now+ms;while(true){const next=[...tasks].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;const [k,t]=next;tasks.delete(k);now=t.at;t.fn();await flush()}now=end;await flush()}};
}
async function start(s){s.b3.fire('click');s.pending.at(-1).resolve();await flush()}
function complete(s){s.viewer.loaded=true;s.viewer.fire('load',{url:s.root.dataset.modelSrc})}
test('same card controller in all eight entry pages',()=>{for(const p of pages)assert.equal(extract(p),extract('index'),p)});
test('slow first render: module at 8s, model at 28s must not fall back at 18s',async()=>{const s=setup();s.b3.fire('click');await s.tick(8000);s.pending[0].resolve();await flush();await s.tick(20000);assert.equal(s.panel.hidden,false);complete(s);await s.tick(70000);assert.equal(s.panel.hidden,false);assert.equal(s.fallback.hidden,true);assert.equal(s.viewer.getAttribute('src'),s.root.dataset.modelSrc)});
test('blocked renderer returns the visitor to photo; retry succeeds',async()=>{const s=setup();s.b3.fire('click');s.pending[0].reject(new Error('blocked'));await flush();assert.equal(s.panel.hidden,true);assert.equal(s.photo.hidden,false);assert.equal(s.fallback.hidden,false);await start(s);complete(s);assert.equal(s.panel.hidden,false);assert.equal(s.fallback.hidden,true)});
test('model error replaces the failed viewer so stale loaded state cannot prevent retry',async()=>{const s=setup();await start(s);const old=s.viewer;old.loaded=true;old.fire('error',{type:'loadfailure'});assert.equal(s.panel.hidden,true);assert.notEqual(s.viewer,old);await start(s);old.fire('load',{url:s.root.dataset.modelSrc});complete(s);assert.equal(s.panel.hidden,false);assert.match(s.viewer.getAttribute('src'),/^models\/test\.glb\?museum-retry=/)});
test('pending render timeout shows original photo; new attempt is independent',async()=>{const s=setup();await start(s);const old=s.viewer;await s.tick(61000);assert.equal(s.panel.hidden,true);assert.equal(s.photo.hidden,false);assert.equal(s.fallback.hidden,false);assert.notEqual(s.viewer,old);await start(s);old.fire('error');complete(s);assert.equal(s.panel.hidden,false);assert.match(s.viewer.getAttribute('src'),/^models\/test\.glb\?museum-retry=/)});
test('switch to photo while the renderer is pending; old promise cannot reactivate it',async()=>{const s=setup();s.b3.fire('click');s.bp.fire('click');s.pending[0].resolve();await flush();assert.equal(s.panel.hidden,true);assert.equal(s.viewer.getAttribute('src'),null);await start(s);complete(s);assert.equal(s.panel.hidden,false)});
test('photo during model fetch cancels old viewer; stale events do not corrupt new mode',async()=>{const s=setup();await start(s);const old=s.viewer;s.bp.fire('click');assert.equal(s.panel.hidden,true);assert.notEqual(s.viewer,old);await start(s);old.fire('error');old.fire('load',{url:s.root.dataset.modelSrc});complete(s);assert.equal(s.panel.hidden,false);s.bp.fire('click');assert.equal(s.photo.hidden,false);s.b3.fire('click');assert.equal(s.panel.hidden,false);assert.equal(s.viewer.loaded,true);assert.equal(s.viewer.getAttribute('src'),s.root.dataset.modelSrc)});

test('returning from uniform mode while a model is pending starts an independent attempt',async()=>{const s=setup();await start(s);const old=s.viewer;s.panel.hidden=true;await start(s);assert.notEqual(s.viewer,old);old.fire('error');complete(s);assert.equal(s.panel.hidden,false);assert.equal(s.viewer.getAttribute('src'),s.root.dataset.modelSrc)});
test('a successfully loaded award can return from uniform mode without a second fetch',async()=>{const s=setup();await start(s);s.panel.hidden=true;complete(s);const old=s.viewer;s.b3.fire('click');assert.equal(s.viewer,old);assert.equal(s.pending.length,1);assert.equal(s.panel.hidden,false)});
