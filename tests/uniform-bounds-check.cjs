const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('assets/atlas-uniform-v1.js','utf8');
// Test the actual private composer, without adding test APIs to the public site.
const context={window:{},document:{baseURI:'https://museum.invalid/'},URL,TextEncoder,TextDecoder,Blob};
vm.runInNewContext(source.replace('window.AtlasUniform=','globalThis.test={config,parse,positionBounds,compose,buildParadeJacket};window.AtlasUniform='),context);
const {config,parse,positionBounds,compose,buildParadeJacket}=context.test;
const inventory=Object.fromEntries([...fs.readFileSync('index.html','utf8').match(/const awardModelSources = Object.freeze\(\{([\s\S]*?)\}\);/)[1].matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map(m=>[m[1],m[2].split('?')[0]]));
function bounds(g){return JSON.parse(JSON.stringify(positionBounds(g)));}
const synthetic={scene:0,scenes:[{nodes:[0]}],nodes:[{scale:[2,3,4],translation:[1,2,3],children:[1]},{scale:[-1,2,1],translation:[1,0,1],mesh:0},{mesh:1}],meshes:[{primitives:[{attributes:{POSITION:0}}]},{primitives:[{attributes:{POSITION:1}}]}],accessors:[{min:[0,0,0],max:[1,2,3]},{min:[-100,-100,-100],max:[100,100,100]}]};
assert.deepEqual(bounds(synthetic),{lo:[1,2,7],hi:[3,14,19]});
assert.throws(()=>positionBounds({...synthetic,nodes:[{children:[0]}]}),/cycle/i);
assert.throws(()=>positionBounds({...synthetic,nodes:[{rotation:[0,0,0,1],mesh:0}]}),/Unsupported/);
(async()=>{
 const jackets={true:buildParadeJacket(true),false:buildParadeJacket(false)};
 let scaled=0;
 for(const [id,p] of Object.entries(config)){
  const file=inventory[id];assert.ok(file,id);
  const bytes=fs.readFileSync(file),award=parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'https://museum.invalid/'+file);
  if(award.g.nodes.some(n=>n.scale))scaled++;
  const b=bounds(award.g);assert.ok(b.hi[1]>b.lo[1],id);
  const composed=parse(await compose(jackets[Boolean(p.soviet)],award,p).arrayBuffer(),'https://museum.invalid/combined.glb');
  if(award.g.extensionsUsed?.includes('KHR_materials_unlit'))assert.ok(composed.g.extensionsUsed.includes('KHR_materials_unlit'),id+' extension');
  const root=composed.g.nodes.at(-1),selected={...composed.g,scene:0,scenes:[{nodes:[composed.g.nodes.length-1]}]};
  const rendered=bounds(selected);
  assert.equal(root.name,'Selected award');
  const center=(rendered.lo[0]+rendered.hi[0])/2;
  assert.ok(Math.abs(center-(p.x??.108))<1e-8,id+' center');
  assert.ok(Math.abs(rendered.hi[1]-p.top)<1e-8,id+' top');
  assert.ok(rendered.hi[1]-rendered.lo[1]<=p.height+1e-8,id+' height');
  assert.ok(rendered.hi[0]-rendered.lo[0]<=.065+1e-8,id+' width');
  assert.ok(rendered.lo[2]>0,id+' front');
 }
 assert.equal(Object.keys(config).length,56);
 assert.ok(scaled>0,'must exercise scaled award files');
 console.log('PASS 56 original GLBs composed in world space ('+scaled+' scaled), both jacket types, exact top/center and capped dimensions');
})().catch(e=>{console.error(e);process.exit(1)});
