/* node tests/test_ai_ui.js with jsdom. Fake replies in memory, no key and no network. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),A=require('node:assert/strict');
const {profile,pack,job}=require('./test_tailoring');
const D=require('../frontend/engine'),T=require('../frontend/tailoring'),S=require('../frontend/assistant');
const evidence=T.pack(pack);
const skilled={...profile,sections:[...profile.sections,['section','CORE SKILLS'],['skill','Service: knowledge base, contact centre'],['skill','Analysis: SQL'],['section','CERTIFICATES'],['skill','Training: Controls']]};
const saved={...job,description:job.description+'\nJobs at <img src=x> are fun.'};
const applied={...job,id:'z9',company:'Elm <b>Works</b>',stage:'applied',date:'2026-12-03',title:'Operations Head'};
const twin={...job,id:'t1',company:'Elm',title:'Leiter Operations',url:'https://example.org/t1'};
const wait=()=>new Promise(r=>setImmediate(r));

// One browser page with a fake server.
async function open(ai,replies=[],proof=evidence){
 const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/'});
 const w=dom.window,d=w.document,sent=[];
 let state={version:1,profile:skilled,evidence:proof,jobs:[saved,applied,twin],trash:[],revision:0,boards:''};
 w.structuredClone=structuredClone;w.element=d.querySelector('#component');w.confirm=()=>true;
 w.server={command:async data=>{
  sent.push(structuredClone(data));
  if(data.action==='load')return {state:structuredClone(state),ratings:{},ai};
  if(data.action==='save'){state=structuredClone(data.state);state.revision++;return {revision:state.revision}}
  if(data.action==='check_duplicates')return {marks:[{id:'t1',other:'z9',applied:true,reason:'Same <i>role</i>.'},{id:'gone',other:'z9',applied:true,reason:''}],checked:2,assistant:ai||null,warning:''};
  if(data.action==='trash_saved'){
   A.equal(data.expected,state.revision);
   state.trash=state.jobs.filter(j=>data.ids.includes(j.id));state.jobs=state.jobs.filter(j=>!data.ids.includes(j.id));state.revision++;
   return {state:structuredClone(state),ratings:{}};
  }
  if(data.action==='chat'){w.whileWriting?.();w.whileWriting=null;return replies.shift()}
  if(data.action==='pdf')return w.pdfError?{error:w.pdfError}:{bytes:''};
  throw Error('Unexpected request '+data.action);
 }};
 w.eval(['tailoring','engine','interactions','assistant','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await wait();
 const q=s=>{const el=d.querySelector(s);A.ok(el,s+' missing. '+d.body.textContent.slice(-300));return el};
 return {w,d,q,sent,board:()=>state,
  click:async(act,id)=>{q('main button[data-act="'+act+'"]'+(id?'[data-id="'+id+'"]':'')).click();await wait();await wait()},
  type:(id,text)=>{const x=q('#'+id);x.value=text;x.dispatchEvent(new w.Event('input',{bubbles:true}))},
  tick:id=>{const x=q('[data-duplicate="'+id+'"]');x.checked=!x.checked;x.dispatchEvent(new w.Event('input',{bubbles:true}))}};
}
const editor=async page=>{page.q('nav [data-id="saved"]').click();await wait();await page.click('select','a1');await page.click('draft')};
const nothing={reply:'',headline:'',summary:'',highlights:[],skills:[],letter:''};
const highlights=[
 {text:'Fewer repeat contacts: designed a knowledge base for customer service.',sources:['a']},
 {text:'Survey analysis: used SQL and analytics to read customer experience scores.',sources:['b']},
 {text:'Quality on the line: introduced quality assurance and reduced rework in manufacturing.',sources:['c']},
 {text:'Improvement and control: led a Lean Six Sigma programme and removed a $2M control gap across five offices.',sources:['d','profile-1']}];
const letter='Dear Cedar Hiring Team,\n\nI used SQL to analyse customer experience.\n\nSincerely,\nSample Applicant';
const summary='Process improvement specialist with $5M in documented impact.';

async function withoutKey(){
 const page=await open(false);await editor(page);
 A.equal(page.d.querySelector('#draftChat'),null);A.equal(page.d.querySelector('.source'),null);
 await page.click('back');await page.click('back');await page.click('checkDuplicates');
 A.match(page.q('#duplicates').textContent,/written rules only/);page.w.close();
}
async function chat(){
 const page=await open(true,[
  {...nothing,reply:'Done <img src=x>',headline:'Lead · Service · Lean Six Sigma',summary,highlights,letter},
  {...nothing,reply:'Shorter.',letter:letter.replace('analyse','read')},
  {...nothing,reply:'One.',highlights:highlights.slice(0,1)},
  {error:'OpenAI took too long.'},
  {...nothing,reply:'Added.',highlights:[{text:'Reporting: built Power BI reports for twelve teams at Contoso.',sources:['b']},{...highlights[1],sources:['nowhere']},...highlights.slice(2)]}]);
 await editor(page);
 const {q,d,click,type,sent}=page;
 A.equal(d.querySelectorAll('.source').length,4);
 await click('chatSend');A.match(q('#notice').textContent,/Write a comment/);
 await click('chatStart');
 const last=()=>sent.findLast(x=>x.action==='chat'), request=last();
 A.equal(request.messages[0].text,S.start);
 A.match(request.posting,/Company: Cedar/);A.match(request.evidence,/\[a\] Care: Designed/);A.match(request.fixed,/must contain \$5M/);
 for(const personal of ['Sample Applicant','City','Site'])A.ok(!request.career.includes(personal));
 // Both documents changed, nothing is saved and the reply cannot add markup.
 A.equal(q('#intro').value,summary);A.equal(q('#b3').value,highlights[3].text);
 A.equal(d.querySelector('#draftChat img'),null);A.equal(page.board().jobs[0].draft,undefined);
 A.match(d.querySelectorAll('.source')[3].textContent,/Process \+ Profile highlight 2/);
 A.equal(d.querySelectorAll('.chatMessage li').length,0,q('#draftChat').textContent);
 A.match(q('#draftReview').textContent,/4 linked highlights/);
 // A change to the letter keeps the undo for the CV.
 type('chatText','Shorter please');page.w.whileWriting=()=>{q('#intro').value=summary+' Typed.'};await click('chatSend');
 A.ok(q('#letter').value.includes('read customer'));A.equal(last().messages.length,3);
 await click('chatUndo','letter');A.equal(q('#letter').value,letter);
 await click('tab','cv');A.ok(q('#intro').value.endsWith('Typed.'));type('intro',summary+' Mine.');
 page.w.confirm=()=>false;await click('chatUndo','cv');A.ok(q('#intro').value.endsWith('Mine.'));
 // One highlight instead of four must not remove the others.
 type('chatText','Only one');await click('chatSend');
 A.equal(q('#b3').value,highlights[3].text);A.match(q('#draftChat').textContent,/Only 1 of 4/);A.match(last().draft,/Mine\./);
 // After an error the comment is still there.
 type('chatText','Try this');await click('chatSend');
 A.match(q('#notice').textContent,/too long/);A.equal(q('#chatText').value,'Try this');
 // Invented facts are named.
 await click('chatSend');
 const notes=[...d.querySelectorAll('.chatMessage:last-child li')].map(x=>x.textContent).join('\n');
 A.match(notes,/Highlight 1 says 12, Power BI/);A.match(notes,/Contoso/);A.match(notes,/Highlight 2 has no source/);
 await new Promise(r=>setTimeout(r,20));A.match(q('#draftReview').textContent,/2 linked highlights/);
 // Undo goes back one reply and keeps the applicant's own edit.
 page.w.confirm=()=>true;await click('chatUndo','cv');
 A.ok(q('#intro').value.endsWith('Mine.'));A.equal(q('#b0').value,highlights[0].text);
 await click('tab','letter');await click('saveDraft');A.equal(page.board().jobs[0].draft.letter,letter);
 await click('back');await click('draft');A.equal(d.querySelectorAll('.chatMessage').length,0);page.w.close();
}
// A better ATS match may change words, but never the structure of the CV.
async function atsMatch(){
 const report=T.pack({format:'career-evidence-v1',projects:[{id:'h',name:'Reports',tags:[],claim:'Built a weekly Power BI report for five service teams.'}]});
 const better=['Service: knowledge base, contact centre','Analysis: SQL, Power BI'];
 const page=await open(true,[{...nothing,summary,highlights,letter},{...nothing,reply:'Added.',skills:better},
  {...nothing,skills:[better.join(', ')]},{...nothing,skills:[better[0],'Tools: SQL, Power BI']},{...nothing,skills:[better[0],better[1]+', SQL'.repeat(40)]},
  {...nothing,headline:'Too long'}],[...evidence,...report]);
 await editor(page);
 const {q,d,click,sent}=page, cv=()=>sent.findLast(x=>x.action==='pdf'&&x.kind==='cv').rows, note=()=>d.querySelector('.chatMessage:last-child').textContent;
 await click('chatStart');
 const old=cv(), missing=/Proven but still missing · Power BI \(required\)/;A.match(note(),missing);
 await click('chatAts');
 const ask=sent.findLast(x=>x.action==='chat');
 A.equal(ask.messages.at(-1).text,S.ats);A.match(ask.keywords,/Missing but proven: Power BI \(required\)/);
 const [,before,after]=note().match(/CV keywords (\d+) → (\d+) of/);A.ok(Number(after)>Number(before));
 A.match(note(),/Document readiness \d+ → \d+/);A.match(note(),/New skill line · Analysis: SQL, Power BI/);A.ok(!missing.test(note()));
 // Same rows in the same order. Only one skill line has new words.
 A.deepEqual(cv().map(r=>r.kind),old.map(r=>r.kind));
 A.deepEqual(cv().filter((r,i)=>r.text!==old[i].text).map(r=>r.text),[better[1]]);
 // One line, another label or a far longer line would change the layout.
 for(let i=0;i<3;i++){await click('chatAts');A.match(note(),/another structure/)}
 // The real PDF decides whether the pages still fit.
 page.w.pdfError='Page 2 overflows near skill.';
 q('#chatText').value='Longer';await click('chatSend');A.match(note(),/Page 2 overflows/);page.w.pdfError='';
 await click('chatUndo','cv');A.ok(q('#career-desk main').textContent.includes(better[1]));page.w.close();
}
async function duplicates(){
 const page=await open(true), {q,d,click,tick,sent}=page;
 q('nav [data-id="saved"]').click();await wait();await click('checkDuplicates');
 A.match(q('#duplicates').textContent,/1 role marked.*Already applied.*Applied · 3 Dec 2026/s);A.equal(d.querySelector('#duplicates :is(b,i,img)'),null);
 A.equal(q('[data-duplicate]').checked,false);
 await click('trashDuplicates');A.match(q('#notice').textContent,/Tick at least one/);
 tick('t1');page.w.confirm=()=>false;await click('trashDuplicates');A.ok(!sent.some(x=>x.action==='trash_saved'));
 page.w.confirm=()=>true;await click('select','z9');await click('back');A.equal(q('[data-duplicate]').checked,true);
 tick('t1');await click('tickDuplicates');await click('trashDuplicates');
 A.deepEqual([...sent.at(-1).ids],['t1']);A.match(q('#duplicates').textContent,/No duplicates found/);
 await click('closeDuplicates');A.equal(d.querySelector('#duplicates'),null);page.w.close();
}
function checks(){
 D.personalise(profile);
 // The app's own drafts must not raise a false alarm.
 const draft=D.draft(job,profile,'',evidence);
 A.deepEqual(S.checks(job,profile,draft,evidence),[]);
 const source={claim:'Led a review with warehouse teams. Customers got a decision in two days instead of five.'};
 A.ok(T.linked('Faster decisions: led a warehouse review that cut the wait for customers from 5 days to two.',source));
 A.ok(!T.linked('Global leadership: directed an international restructuring in new regions.',source));
 A.deepEqual(T.missing('Saved 40 percent with SAP in two days.',source.claim),['40%','SAP']);
 const old=structuredClone(draft);old.tailoring.version=1;
 A.match(S.panel(S.newChat(),old,{e:String,btn:String}),/older format/);
 A.ok(T.closest(job,profile,draft,evidence).length<=20);
}
(async()=>{checks();await withoutKey();await chat();await atsMatch();await duplicates();
 console.log('Assistant passed. No key, both documents, undo, own edits, invented facts, ATS match, errors, saving and duplicates.');
})().catch(err=>{console.error(err);process.exitCode=1});
