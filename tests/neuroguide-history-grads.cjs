const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const pages=['index','exhibition','guides','heroes','quiz','sources','timeline','tours'];
const section=s=>s.slice(s.indexOf('const GRADS ='),s.indexOf('const PERSON_ICON='));
const canonical=section(fs.readFileSync('index.html','utf8'));
for(const name of pages){
 const h=fs.readFileSync(name+'.html','utf8');
 assert.equal(section(h),canonical,name);
 assert(h.includes('data-museum-answer="grad-awards"'));
 assert(h.includes('gradAwardEvidenceHTML(g,e)'));
 for(const m of h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
}
const data=vm.runInNewContext(canonical+';({GRADS,GRAD_AWARD_EVIDENCE,gradAwardEvidenceHTML})');
assert.equal(data.GRADS.length,8);
const counts={};
for(const g of data.GRADS){
 const ev=data.GRAD_AWARD_EVIDENCE[g.id];
 assert(ev&&ev.note);
 counts[ev.status]=(counts[ev.status]||0)+1;
 for(const s of ev.sources)assert(s.title&&s.basis&&s.url.startsWith('https://'));
 assert(data.gradAwardEvidenceHTML(g,String).includes('data-grad-evidence="'+ev.status+'"'));
}
assert.deepEqual(counts,{publication:1,pending:4,'no-record':1,partial:2});
assert.equal(data.GRAD_AWARD_EVIDENCE.lyzlov.status,'publication');
assert.match(data.GRAD_AWARD_EVIDENCE.esaulkov.note,/нельзя однозначно/);
assert.match(data.GRAD_AWARD_EVIDENCE.ryazanov.note,/не подтверждаются/);
assert.match(data.GRAD_AWARD_EVIDENCE.terenin.note,/не означает/);
console.log('PASS synchronized archive, evidence status per biography, links and conservative evidence labels',counts);
