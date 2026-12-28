const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const pages=['index','exhibition','guides','heroes','quiz','sources','timeline','tours'];
const section=s=>s.slice(s.indexOf('const GRADS ='),s.indexOf('const PERSON_ICON='));
const canonical=section(fs.readFileSync('index.html','utf8'));
for(const name of pages){
 const h=fs.readFileSync(name+'.html','utf8');
 assert.equal(section(h),canonical,name);
 assert(h.includes('data-museum-answer="grad-awards"'));
 assert(h.includes('gradAwardCardHTML(g,e)'));
 assert(!h.includes('gradAwardEvidenceHTML'));
 assert(!h.includes('data-grad-evidence'));
 assert(!h.includes('data-award-evidence'));
 for(const m of h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
}
const data=vm.runInNewContext(canonical+';({GRADS,GRAD_AWARD_EVIDENCE,gradAwardCardHTML,gradAwardAnswerHTML,gradPublicationAwards,gradVerifiedCatalogIds})');
assert.equal(data.GRADS.length,8);
const counts={};
for(const g of data.GRADS){
 const ev=data.GRAD_AWARD_EVIDENCE[g.id];
 assert(ev&&ev.note);
 counts[ev.status]=(counts[ev.status]||0)+1;
 for(const s of ev.sources)assert(s.title&&s.basis&&s.url.startsWith('https://'));
 assert.equal(!!data.gradAwardCardHTML(g,String),ev.items.some(a=>a.status==='publication'));
}
assert.deepEqual(counts,{publication:1,pending:1,'no-record':1,partial:5});
assert.equal(data.GRAD_AWARD_EVIDENCE.lyzlov.status,'publication');
assert.match(data.GRAD_AWARD_EVIDENCE.esaulkov.note,/нельзя однозначно/);
assert.match(data.GRAD_AWARD_EVIDENCE.ryazanov.note,/не подтверждаются/);
assert.match(data.GRAD_AWARD_EVIDENCE.terenin.note,/не означает/);
const statuses={};
for(const g of data.GRADS){
 const ev=data.GRAD_AWARD_EVIDENCE[g.id];
 for(const item of ev.items){
  statuses[item.status]=(statuses[item.status]||0)+1;
  if(Number.isInteger(item.source))assert(ev.sources[item.source]);
  if(item.status==="publication")assert(Number.isInteger(item.source));
  const html=data.gradAwardCardHTML(g,String);
  assert.equal(html.includes(item.name),item.status==='publication');
  assert(!html.includes('data-award-evidence'));
  if(item.catalog&&item.status!=="publication")assert(!html.includes('data-open="'+item.catalog+'"'));
 }
}
assert.deepEqual(statuses,{publication:4,fragment:7,pending:5,ambiguous:1});
assert.deepEqual(Array.from(data.gradVerifiedCatalogIds(data.GRADS.find(g=>g.id==="badrtdinov"))),["rf-bravery","rf-combat-dist","rf-fellowship"]);
assert.equal(data.gradVerifiedCatalogIds(data.GRADS.find(g=>g.id==="sokolov")).length,0);
assert.equal(data.GRAD_AWARD_EVIDENCE.ryazanov.items[0].catalog,undefined);
assert.equal(data.GRAD_AWARD_EVIDENCE.terenin.items.length,0);
for(const name of pages){
 const h=fs.readFileSync(name+'.html','utf8');
 assert(h.includes('GRADS.flatMap(gradVerifiedCatalogIds)'));
 assert(h.includes('filter(g=>gradVerifiedCatalogIds(g).includes(a.id))'));
 assert(!h.includes('Награждён орденом Мужества посмертно.'));
}
assert.match(data.gradAwardAnswerHTML(data.GRADS.find(g=>g.id==='esaulkov'),String),/не нашёл однозначного перечня/);
assert.match(data.gradAwardAnswerHTML(data.GRADS.find(g=>g.id==='badrtdinov'),String),/II степени/);
console.log('PASS clean cards, preserved private review data and concise source-based answers',statuses);
console.log('PASS synchronized archive, evidence status per biography, links and conservative evidence labels',counts);
