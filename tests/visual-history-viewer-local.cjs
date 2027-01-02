const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const path='assets/vendor/model-viewer-4.1.0/';
for(const [file,sha] of [['model-viewer.min.js','8367184a607fbe07a78b650c0d359e5ebbd96f7e2b22f95f761f559b63430386'],['LICENSE','cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30']]){
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path+file)).digest('hex'),sha,'original pinned NPM '+file);
}
const loader=fs.readFileSync('assets/museum-polish.js','utf8');
assert(loader.includes('vendor/model-viewer-4.1.0/model-viewer.min.js'));
assert(!loader.includes('cdn.jsdelivr.net'));
for(const page of ['index','exhibition','guides','heroes','quiz','sources','timeline','tours'])assert(fs.readFileSync(page+'.html','utf8').includes('museum-polish.js?v=viewer410-local-33-r2'));
console.log('PASS pinned vendor checksum, original license and same-origin lazy loader on eight pages');
