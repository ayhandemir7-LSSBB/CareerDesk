const fs=require('node:fs'),D=require('../frontend/engine.js'),A=require('node:assert/strict');
const seed=JSON.parse(fs.readFileSync('private/workspace/desk.json'));
if(fs.existsSync('private/workspace/portfolio.json')) Object.assign(seed.profile,JSON.parse(fs.readFileSync('private/workspace/portfolio.json')));
D.personalise(seed.profile);
const job={id:'fixture',title:'Head of Operational Excellence',company:'Example Europe',location:'Berlin',description:'Lead continuous improvement, standardisation and process mapping. Establish an operating model. Own AI adoption for European markets. Partner with manufacturing and customer experience leaders on process excellence.',url:'https://example.com/job/1'};
A.equal(D.assess(job).verdict,'Prioritise');
if(seed.profile.builds){
 const aiRole={...job,title:'AI Automation Lead',description:'Workflow automation, n8n, prompt engineering and RAG for customer service.'};
 A.ok(D.stories(aiRole,seed.profile).some(c=>c.id==='IH04'));
 A.ok(D.stories(aiRole,seed.profile).some(c=>c.id==='IH03'));
 A.equal(new Set(seed.profile.builds.map(c=>c.id)).size,9);
}
A.equal(D.assess({...job,description:"Fluent German required. Master's degree required."}).issues.length,2);
A.equal(D.assess({...job,description:"German B2 preferred. Master's degree or equivalent experience."}).issues.length,0);
A.equal(D.assess({...job,description:"Fluent German required. Fluent German is a plus."}).issues.length,1);
A.equal(D.safe('javascript:alert(1)'),'');
A.equal(D.shortlist([job,{...job,id:'dup'}],[]).length,1);
A.equal(D.shortlist([job], [{...job,id:'other'}]).length,0);
A.equal(D.shortlist([{...job,location:'New York, USA'}],[]).length,0);
A.equal(D.validate({...D.draft(job,seed.profile),intro:'Invented'}).length,1);
A.equal(seed.jobs.length,102);A.equal(seed.jobs.filter(x=>x.stage==='applied').length,21);
const sample=seed.jobs.find(x=>x.draft?.focus==='Business planning');
A.equal(D.stories(sample,seed.profile)[0].id,'CS03');
A.equal(D.assess(sample).issues.length,0);
A.deepEqual(D.validate(sample.draft),[]);
A.ok(D.validate({...sample.draft,letter:sample.draft.letter+' $999M'}).length);
let fixtures=[D.pages(sample,seed.profile,sample.draft)];
for(const theme of D.themes){
 let draft=D.draft(job,seed.profile,theme.name);
 A.deepEqual(D.validate(draft),[]);
 fixtures.push(D.pages(job,seed.profile,draft));
}
fs.mkdirSync('.build',{recursive:true});fs.writeFileSync('.build/tests.json',JSON.stringify(fixtures));console.log('Scoring, deduplication, filters, import and template checks passed.');
