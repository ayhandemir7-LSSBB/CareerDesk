/* node tests/test_search_ui.js. No private profile or browser login required. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/?view=find'});
const w=dom.window,d=w.document;
w.structuredClone=structuredClone;w.confirm=()=>true;
w.element=d.querySelector('#component');
const profile={rules:{language:'B1'},head:['Test','','',''],themes:['Operations','Customer experience','AI delivery','Manufacturing','Risk & controls','Business planning'].map(name=>({name}))};
const state={profile,jobs:[],revision:3};
const filters={focus:['Process excellence'],places:['Berlin area'],titles:[],companies:[],keywords:'',excludeJunior:true};
const work={language:'English workplace',workplace:'Berlin',languageState:'ok',locationState:'ok',languageEvidence:'English <img src=x>'};
const scores={match:85,fit:84,win:65,recorded:[],checks:[],work};
const role={company:'Test',location:'Berlin',source:'Employer site',title:'Head of Process Excellence',description:'Continuous improvement. '.repeat(15),url:'https://example.test/jobs/1',new:true,tags:[],tier:'strong',scores};
const report={kind:'daily',at:'2026-12-19 08:00',filters,checked:4,duplicates:0,baseline:true,sources:[],jobs:[role,
  {...role,title:'German mandatory',url:'https://example.test/jobs/2',tier:'excluded',scores:{...scores,match:30,work:{...work,languageState:'blocked',language:'German required'}}}]};
const info={prefs:{filters,time:'08:00',enabled:true},report,mail:{supported:false},catalog:{...filters,default:filters,boards:[],feedback:['Wrong location']}};
let saved;
w.server={command:async x=>{
 if(x.action==='load')return {state};
 if(x.action==='search_status')return structuredClone(info);
 if(x.action==='search_feedback'){
   role.feedback=x.reason;role.tier=x.reason?'excluded':'strong';
   return structuredClone(info);
 }
 if(x.action==='fetch')return {job:{company:'GEA',title:'Lead',location:'Berlin',snippet:true,url:x.url,description:''}};
 if(x.action==='preview_posting')return {scores:x.job.description? scores:{...scores,match:null,win:null}};
 if(x.action==='read_posting')return {job:{title:'Candidate',description:x.text,assistant:true}};
 if(x.action==='save'){saved=x.state;return {revision:4}}
 throw Error('Unexpected request '+x.action)
}};
const wait=()=>new Promise(r=>setImmediate(r));
const query=s=>{let x=d.querySelector(s);assert(x,s+' missing. '+d.body.textContent.slice(-350));return x};
const click=async (act,id)=>{query('button[data-act="'+act+'"]'+(id?'[data-id="'+id+'"]':'')).click();await wait()};
(async()=>{
 w.eval(['engine','interactions','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await wait();
 assert.equal(d.querySelectorAll('.listing').length,1);assert(!d.querySelector('.quote img'));
 await click('tier','excluded');assert.equal(query('.listing .match b').textContent,'30');
 await click('tier','strong');await click('more');await click('feedback');
 assert(query('details.feedback').open);await click('vote','0|Wrong location');
 assert.equal(d.querySelectorAll('.listing').length,0);
 await click('tier','excluded');await click('more');await click('feedback');await click('vote','0|Undo');
 await click('tier','strong');assert.equal(d.querySelectorAll('.listing').length,1);
 await click('add');query('#url').value='https://example.test/post';await click('fetch');
 assert.equal(query('#company').value,'GEA');assert.equal(query('#postingPreview .match b').textContent,'–');
 const hint=()=>query('.editor').textContent.includes('The assistant read this text.');
 assert(!hint());
 query('#description').value='A pasted posting';await click('extract');assert(hint());
 assert.equal(query('#company').value,'GEA');
 assert.equal(query('#postingPreview .match b').textContent,'85');
 assert.equal(query('#role').value,'Lead');
 await click('fetch');assert(!hint());
 query('#description').value='A pasted posting';await click('extract');await click('post');
 assert.deepEqual([saved.jobs[0].company,saved.jobs[0].description],['GEA','A pasted posting']);
 assert(!('assistant' in saved.jobs[0])&&!('cachedImport' in saved.jobs[0]));
 console.log('Search UI passed: grouping, exclusions, safe evidence, feedback, undo, partial autofill, text import and scores.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
