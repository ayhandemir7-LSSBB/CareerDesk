/* node tests/test_tailoring_ui.js with jsdom. Entirely in memory. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),A=require('node:assert/strict');
const {profile,pack,job}=require('./test_tailoring');
const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/'});
const w=dom.window,d=w.document;
w.structuredClone=structuredClone;w.confirm=()=>true;
w.element=d.querySelector('#component');
w.URL.createObjectURL=()=>'blob:dummy';w.URL.revokeObjectURL=()=>{};
let downloads=0, failPdf=false;
w.HTMLAnchorElement.prototype.click=()=>{downloads++};
let state={version:1,profile,jobs:[job],revision:0,boards:''};
w.server={command:async data=>{
 if(data.action==='load')return {state:structuredClone(state)};
 if(['trash','restore','purge'].includes(data.action)){
  A.equal(data.expected,state.revision);
  state.trash??=[];
  const from=data.action==='trash'?state.jobs:state.trash;
  const i=from.findIndex(j=>j.id===data.id);
  A.ok(i>=0);
  const [picked]=from.splice(i,1);
  if(data.action!=='purge')(data.action==='trash'?state.trash:state.jobs).push(picked);
  state.revision++;
  return {state:structuredClone(state),ratings:{}};
 }
 if(data.action==='save'){
  A.equal(data.expected,state.revision);
  state=structuredClone(data.state);state.revision++;
  return {revision:state.revision};
 }
 if(data.action==='pdf'&&failPdf)return {error:'Page overflow'};
 if(data.action==='pdf')return {bytes:Buffer.from('%PDF-').toString('base64')};
 throw Error('Unexpected request '+data.action);
}};
const wait=()=>new Promise(r=>setImmediate(r));
const query=s=>{const el=d.querySelector(s);A.ok(el,s+' missing. '+d.body.textContent.slice(-350));return el};
const click=async (act,id)=>{query('button[data-act="'+act+'"]'+(id?'[data-id="'+id+'"]':'')).click();await wait()};
const field=(id,text)=>{let x=query('#'+id);x.value=text;x.dispatchEvent(new w.Event('input',{bubbles:true}))};
(async()=>{
 const legacy=process.env.TEST_OLD_DRAFT==='1';
 if(legacy){
   const D=require('../frontend/engine');
   const original=D.draft(job,profile);
   original.tailoring.version=1;delete original.tailoring.sections;
   original.bullets[0]='Previous personal wording.';
   state.jobs[0]={...job,draft:original};
 }
 w.eval(['tailoring','engine','interactions','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await wait();await click('go','backup');
 const upload=structuredClone(pack);upload.projects[0].name='Project <img src=x>';
 Object.defineProperty(query('#proofFile'),'files',{value:[{size:1024,text:async()=>JSON.stringify(upload)}]});
 await click('previewProof');A.ok(!d.querySelector('#proofPreview img'));A.equal(state.evidence,undefined);
 await click('importProof');A.equal(state.evidence.length,7);if(!legacy)A.equal(state.jobs[0].draft,undefined);
 await click('go','saved');await click('select');await click('draft');
 if(legacy){
   const before=structuredClone(state);
   A.equal(query('#b0').value,'Previous personal wording.');
   await click('previewDraft');
   A.notEqual(query('#b0').value,'Previous personal wording.');
   A.deepEqual(state,before);
   failPdf=true;await click('pdf');failPdf=false;
   A.equal(downloads,0);A.deepEqual(state,before);
 }
 A.match(query('#draftReview').textContent,/Power BI/);
 A.ok(!d.querySelector('#draftReview img'));
 const original=query('#b0').value;
 field('b0','Saved 98765% in one year.');
 await new Promise(r=>setTimeout(r,400));A.match(query('#draftReview').textContent,/98765/);
 await click('pdf');A.equal(downloads,0);
 field('b0',original);await click('tab','letter');
 const text=query('#letter').value;A.ok(text.includes(job.company));
 await click('pdf');A.equal(downloads,1);
 field('letter',text+' Personal edit.');await click('saveDraft');await click('back');await click('draft');await click('tab','letter');
 A.ok(query('#letter').value.endsWith('Personal edit.'));
 w.confirm=()=>false;await click('regenerate');A.ok(query('#letter').value.endsWith('Personal edit.'));
 w.confirm=()=>true;await click('regenerate');A.ok(!query('#letter').value.endsWith('Personal edit.'));
 A.ok(state.jobs[0].draft.letter.endsWith('Personal edit.'));
 await click('back');
 const beforeDownload=structuredClone(state);
 w.confirm=()=>false;await click('more');await click('savedLetter');A.equal(downloads,1);
 w.confirm=()=>true;await click('more');await click('savedCV');await click('more');await click('savedLetter');
 A.equal(downloads,3);A.deepEqual(state,beforeDownload);
 w.confirm=()=>false;await click('more');await click('trash');A.equal(state.jobs.length,1);
 w.confirm=()=>true;await click('more');await click('trash');A.equal(state.jobs.length,0);
 A.ok(query('#trashPanel').textContent.includes(job.company));
 await click('restore');A.ok(state.jobs[0].draft.letter.endsWith('Personal edit.'));
 field('stage','applied');await click('track');await click('more');await click('trash');
 A.equal(state.trash[0].stage,'applied');
 w.confirm=()=>false;await click('purge');A.equal(state.trash.length,1);
 w.confirm=()=>true;await click('purge');A.equal(state.trash.length,0);
 console.log('Trash passed. Cancel, restore saved draft, delete applied role and confirm purge.');
 console.log('Editor passed. Private import, escaping, live review, export, saved edits and explicit regeneration.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
