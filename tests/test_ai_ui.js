/* node tests/test_ai_ui.js with jsdom. Fake replies in memory, no key and no network. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),A=require('node:assert/strict');
const {profile,pack,job}=require('./test_tailoring');
const D=require('../frontend/engine'),T=require('../frontend/tailoring'),S=require('../frontend/assistant');
const evidence=T.pack(pack);
const skilled={...profile,builds:[{id:'B1',name:'OpenDesk',tags:[],process:'',result:''}],sections:[...profile.sections,['section','CORE SKILLS'],['skill','Service: knowledge base, contact centre'],['skill','Analysis: SQL'],['section','CERTIFICATES'],['skill','Training: Controls']]};
const saved={...job,description:job.description+'\nJobs at <img src=x> are fun.'};
const applied={...job,id:'z9',company:'Elm <b>Works</b>',stage:'applied',date:'2026-12-03',title:'Operations Head'};
const twin={...job,id:'t1',company:'Elm',title:'Leiter Operations',url:'https://example.org/t1'};
const wait=()=>new Promise(r=>setImmediate(r));

// One browser page with a fake server.
async function open(ai,replies=[],proof=evidence,limits={},more={}){
 const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/'});
 const w=dom.window,d=w.document,sent=[];
 let state={version:1,profile:skilled,evidence:proof,jobs:[saved,applied,twin],trash:[],revision:0,boards:''};
 w.structuredClone=structuredClone;w.URL.createObjectURL=()=>'blob:test';w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{};w.element=d.querySelector('#component');w.asked=[];w.answer=true;w.confirm=text=>{w.asked.push(text);return w.answer};
 w.server={command:async data=>{
  sent.push(structuredClone(data));
  if(more[data.action])return more[data.action](data);
  if(data.action==='load')return {state:structuredClone(state),ratings:{},ai,limits,paused:more.paused};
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
  click:async(act,id)=>{q('main button[data-act="'+act+'"]'+(id?'[data-id="'+id+'"]':'')).click();for(let i=0;i<6;i++)await wait()},
  type:(id,text)=>{const x=q('#'+id);x.value=text;x.dispatchEvent(new w.Event('input',{bubbles:true}))},
  tick:id=>{const x=q('[data-duplicate="'+id+'"]');x.checked=!x.checked;x.dispatchEvent(new w.Event('input',{bubbles:true}))}};
}
const editor=async page=>{page.q('nav [data-id="saved"]').click();await wait();await page.click('select','a1');await page.click('draft')};
const nothing={reply:'',headline:'',summary:'',highlights:[],skills:[],letter:''};
const highlights=[
 {text:'Fewer repeat contacts: designed a knowledge base for customer service.',sources:['a']},
 {text:'Survey analysis: used SQL and analytics to read customer experience scores.',sources:['b']},
 {text:'Quality on the line: introduced quality assurance and reduced rework in manufacturing.',sources:['c']},
];
const letter='Dear Cedar Hiring Team,\n\nI used SQL and analytics to analyse customer survey scores.\n\nSincerely,\nSample Applicant';
const summary='Process improvement specialist with $5M in documented impact.';

async function withoutKey(){
 const page=await open(false);await editor(page);
 A.equal(page.d.querySelector('#draftChat'),null);page.q('#portfolioChat');
 await page.click('back');await page.click('back');await page.click('checkDuplicates');
 A.match(page.q('#duplicates').textContent,/written rules only/);page.w.close();
}
async function retiredField(){
 const page=await open(true,[]);
 await editor(page);
 A.equal(page.d.querySelectorAll('[data-id="contact"],#contact,[data-act="chatOutreach"]').length,0);
 const draft=D.draft(job,skilled,'',evidence);
 A.ok(!Object.hasOwn(draft,'contact'));
 draft.contact='ARCHIVED_PRIVATE_TEXT';
 const payload=S.request(job,skilled,draft,evidence,[{role:'user',text:'Edit'}],'cv',false);
 A.ok(!JSON.stringify(payload).includes(draft.contact));
 page.w.close();
}
async function localChat(){
 const secret='I led a private Bluebird pilot with 27 reviewers and synthetic data.';
 const knowledge={cv:{head:['Sample Applicant','Current master','City','Site'],intro:summary,
  sections:skilled.sections,bullets:highlights.map(x=>x.text)},studies:[{title:'Bluebird',source:'First',passages:[secret]}]};
 const state={version:1,profile:skilled,evidence,jobs:[saved],trash:[],revision:0,boards:''};
 for(const ai of [false,true]){
  const page=await open(ai,[],evidence,{},{load:()=>({state:structuredClone(state),knowledge,ai,limits:{}})});
  const {w,d,q,click,type,sent}=page;
  await editor(page);const count=sent.length;
  A.equal(q('#tag').value,'Current master');A.equal(d.querySelector('#b3'),null);
  A.equal(d.querySelector('#chatText'),null);A.equal(d.querySelector('[data-id="contact"]'),null);
  type('portfolioPrompt','Unmatchedxyz');await click('localAsk');A.match(q('#portfolioChat').textContent,/No matching/);
  type('portfolioPrompt','Show Bluebird <img src=x>');await click('localAsk');
  A.equal(d.querySelector('#portfolioChat img'),null);A.ok(q('#portfolioChat').textContent.includes(secret));
  await click('localLock','0');A.equal(d.querySelector('[data-act=localUse][data-id="0-0"]'),null);
  await click('localUse','0-1');A.equal(q('#b1').value,secret);A.equal(q('#b0').value,highlights[0].text);
  A.equal(d.querySelector('#draftChat'),null);
  await click('localUndo');A.equal(q('#b1').value,highlights[1].text);
  await click('localLock','0');await click('localLetter','0');A.ok(q('#letter').value.includes(secret));
  A.equal(sent.length,count);await click('saveDraft');
  A.equal(JSON.stringify(sent).includes('Unmatchedxyz'),false);
  const draft=page.board().jobs[0].draft;
  A.equal(draft.tailoring.privateEdit,true);
  A.throws(()=>S.request(job,skilled,draft,evidence,[],'cv',false),/Private excerpts/);
  A.equal(D.pages(job,skilled,draft).cv[0].layout,'portfolio-2027');
  A.throws(()=>S.letterRequest(job,skilled,draft,evidence),/Private excerpts/);
  await click('back');await click('draft');
  A.equal(d.querySelector('#draftChat'),null);
  A.doesNotMatch(q('#portfolioChat').textContent,/Unmatchedxyz/);
  await click('tab','letter');A.ok(q('#letter').value.includes(secret));
  w.close();
 }
}
// The box under the fixed highlights of an imported CV: better examples for this posting, one tap, undo. No AI, nothing is sent.
async function betterHighlights(){
 const line='Designed a customer service knowledge base for the service teams to reduce repeat contacts.', wanted='Knowledge base for service teams';
 const owner={...skilled,sections:[['bullet',line],...skilled.sections]};
 const need=(label,status,proof='')=>({kind:'reading',label,quote:label,status,proof});
 const reading={match:80,fit:75,win:30,recorded:[],checks:[],evidence:[],reading:{at:'2026-12-20 08:10',rules:70,ai:80},requirements:[need(wanted,'met',line),need('Six Sigma','missing')]};
 const bullets=['Survey analysis: Used SQL and analytics to analyse customer experience survey scores.',
  'Quality on the line: Introduced quality assurance on a manufacturing line and reduced rework.','Process work: Led a Lean Six Sigma programme for continuous improvement.'];
 const knowledge={cv:{head:['Sample Applicant','Current master','City','Site'],intro:summary,sections:owner.sections,bullets},studies:[]};
 const start=(ratings,jobs=[saved,applied])=>open(false,[],evidence,{},{load:()=>({state:{version:1,profile:owner,evidence,jobs:structuredClone(jobs),trash:[],revision:0,boards:''},knowledge,ratings,ai:false,limits:{}})});
 const page=await start({a1:reading,z9:reading}), {w,d,q,click,type,sent}=page, text=()=>q('#better').textContent, report=()=>q('#draftReview').textContent;
 await editor(page);const count=sent.length, field=n=>q('#b'+(n-1)).value, place=()=>Number(text().match(/Use instead of highlight (\d)/)[1]);
 const n=place();
 // An untouched draft has no note about edits. The box names the must-have and the highlight that would go.
 A.doesNotMatch(report(),/wording differs/);A.match(report(),new RegExp(wanted+'LetterSix'));
 A.match(text(),/^Better matches for this posting.*No AI, nothing is sent\..*Knowledge base for service teams/);A.equal(field(n),bullets[n-1]);
 await click('localBetter');
 A.match(field(n),/^Knowledge base for service teams: Designed a customer service knowledge base/);A.match(report(),new RegExp(wanted+'Highlight '+n+' · Letter'));
 A.doesNotMatch(report(),/wording differs|unlinked/);A.match(text(),new RegExp('Highlight '+n+' is replaced'));A.equal(d.activeElement.dataset.act,'localUndo');
 d.querySelector('#better [data-act="localUndo"]').click();await wait();
 A.equal(field(n),bullets[n-1]);A.equal(place(),n);
 // A locked highlight stays, the offer moves on.
 await click('localLock',String(n-1));A.notEqual(place(),n);await click('localLock',String(n-1));A.equal(place(),n);
 // An edit made this highlight useful, so the button is out of date: the tap replaces nothing and shows the new choice.
 const broad='Broad work: Used SQL for customer service, customer experience and knowledge management.';
 type('b'+(n-1),broad);await click('localBetter');A.equal(field(n),broad);A.notEqual(place(),n);bullets.forEach((t,i)=>i===n-1||A.equal(field(i+1),t));
 type('b'+(n-1),bullets[n-1]);await click('tab','cv');A.equal(place(),n);
 // The answer was typed in the meantime: the tap replaces nothing and the box goes.
 type('b'+(n-1),'Service content: Designed one customer service knowledge base, so repeat contacts fell.');await click('localBetter');
 A.equal(d.querySelector('#better'),null);A.match(report(),/wording differs/);type('b'+(n-1),bullets[n-1]);await click('tab','cv');
 // Saved: the wording and its source, without the mark for private texts. No request besides the save.
 await click('localBetter');A.equal(sent.length,count);await click('saveDraft');
 const draft=page.board().jobs[0].draft;
 A.deepEqual([draft.bullets[n-1],draft.tailoring.refs[n-1],draft.tailoring.privateEdit],[field(n),'a',undefined]);A.deepEqual(sent.slice(count).map(x=>x.action),['save']);
 // Opened again: no offer and no old message. The PDF needs no question, as nothing was edited by hand.
 await click('back');await click('draft');A.equal(d.querySelector('#better'),null);
 await click('pdf');A.ok(sent.some(x=>x.action==='pdf'));A.deepEqual(w.asked,[]);
 // An application that was sent stays as it is.
 q('nav [data-id="follow"]').click();await wait();await click('select','z9');await click('draft');q('#b0');A.equal(d.querySelector('#better'),null);w.close();
 // Without the AI reading there is no offer.
 const plain=await start({});await editor(plain);A.equal(plain.d.querySelector('#better'),null);A.doesNotMatch(plain.q('#draftReview').textContent,/wording differs/);plain.w.close();
}
function portfolioCoverage(){
 const builds=Array.from({length:9},(_,i)=>({id:'B'+i,name:'Build '+i,process:'I built a small application called Build'+i+' for service teams.'}));
 const cases=Array.from({length:58},(_,i)=>({id:'C'+i,name:'Case '+i,process:'I delivered the improvement programme known as Case'+i+'.'}));
 const details={C57:{screens:[['Result','Reduced turnover through a mentoring programme.']],images:['SECRET'],cover:'SECRET'}};
 const rows=T.portfolio({...profile,cases},builds,details,evidence);
 for(const [group,count] of [['GitHub',9],['Career',58]])A.equal(new Set(rows.filter(r=>r.group===group).map(x=>x.unit)).size,count);
 A.equal(T.suggest(rows,'GitHub Build8',job)[0].name,'Build 8');
 A.equal(T.suggest(rows,'mentoring',job)[0].name,'Case 57');
 A.ok(!JSON.stringify(rows).includes('SECRET'));
 const d=D.draft(job,profile,'',evidence);
 A.throws(()=>S.letterRequest(job,profile,d,evidence),/Fewer than three/);
}
async function chat(){
 const extra=T.pack({format:'career-evidence-v1',projects:[{id:'support',name:'Support',tags:[],
  claim:'Trained customer service specialists to run structured feedback sessions.'}]});
 const page=await open(true,[
  {...nothing,reply:'Done <img src=x>',headline:'Lead · Service · Lean Six Sigma',summary,highlights,letter},
  {reply:'Ready',headline:'Do not apply',summary:'No',highlights,letter:letter.replace('analyse','read')}
 ],[...evidence,...extra]);
 await editor(page);
 const {q,d,click,type,sent,w}=page;
 await click('chatStart');
 const first=sent.find(x=>x.action==='chat');
 A.equal(first.create,true);A.match(first.posting,/Company: Cedar/);A.match(first.evidence,/\[a\] Care: Designed/);
 for(const personal of ['Sample Applicant','City','Site'])A.ok(!first.career.includes(personal));
 A.equal(q('#intro').value,summary);A.equal(q('#b2').value,highlights[2].text);
 A.equal(d.querySelector('#draftChat img'),null);A.equal(page.board().jobs[0].draft,undefined);
 A.match(q('#draftReview').textContent,/3 linked highlights/);
 A.equal(d.querySelectorAll('.chatChange').length,2);
 for(const kind of ['letter','cv']){
  await click('pdf',kind);A.equal(sent.findLast(x=>x.action==='pdf').kind,kind);A.match(q('#notice').textContent,/PDF downloaded/);
 }
 A.deepEqual(w.asked,[]);
 type('intro','Private draft words');await click('tab','letter');
 await click('chatLetter');
 const only=sent.filter(x=>x.letterOnly)[0];A.ok(only);
 A.deepEqual(Object.keys(only).sort(),['action','examples','letterOnly','posting']);
 A.ok(only.examples.length>=3&&only.examples.length<=5);A.ok(!JSON.stringify(only).includes('Private draft words'));
 A.ok(q('#letter').value.includes('read customer'));await click('chatUndo','letter');A.equal(q('#letter').value,letter);
 await click('tab','cv');A.equal(q('#intro').value,'Private draft words');
 w.answer=false;await click('chatUndo','cv');A.equal(q('#intro').value,'Private draft words');
 w.close();
 const invented=[{text:'Reporting: built Power BI reports for twelve teams at Contoso.',sources:['b']},{...highlights[1],sources:['nowhere']},highlights[2]];
 const bad=await open(true,[{...nothing,highlights:invented},{error:'Correction failed'}]);
 await editor(bad);await bad.click('chatStart');
 const notes=bad.q('.chatMessage:last-child').textContent;
 A.match(notes,/Highlight 1 says 12, Power BI/);A.match(notes,/Contoso/);A.match(notes,/Highlight 2 has no source/);
 bad.w.answer=false;await bad.click('pdf','cv');A.match(bad.w.asked[0],/no exact project link/);bad.w.close();
 const short=await open(true,[{...nothing,highlights:highlights.slice(0,1)},{error:'Correction failed'}]);
 await editor(short);const last=short.q('#b2').value;await short.click('chatStart');
 A.equal(short.q('#b2').value,last);A.match(short.q('#draftChat').textContent,/Only 1 of 3/);
 A.equal(short.sent.filter(x=>x.action==='chat').length,2);short.w.close();
}

async function format(){
 const long=highlights.map((h,i)=>({...h,text:h.text.replace(/^[^:]+/,'A label with five words')})), limits={'Highlight label':[4,7],Letter:[5,40]};
 const page=await open(true,[{...nothing,reply:'Ready.',summary,highlights,letter},{...nothing,reply:'Fixed.',highlights:long}],evidence,limits);
 await editor(page);await page.click('chatStart');
 const [first,second]=page.sent.filter(x=>x.action==='chat');
 A.equal(first.create,true);A.equal(second.create,false);
 A.equal(second.messages.at(-1).text,S.fix+'The label of highlight 1 has 3 words. The format asks for 4 to 7.\n- The label of highlight 2 has 2 words. The format asks for 4 to 7.');
 A.equal(page.q('#b0').value,long[0].text);A.equal(page.d.querySelectorAll('.chatMessage').length,2);A.match(page.q('.chatMessage.assistant').textContent,/Ready\./);
 // Undo removes both rounds.
 await page.click('chatUndo','cv');A.notEqual(page.q('#b0').value,highlights[0].text);page.w.close();
}
// An internal project name in the evidence is replaced, in the changed document only. Create stays until it was used.
async function internalNames(){
 const bot=T.pack({format:'career-evidence-v1',projects:[{id:'r',name:'ReturnsBot · pilot in two offices',tags:[],claim:'Built ReturnsBot to sort customer service emails with written rules.'},
  {id:'o',name:'OpenDesk · public project',tags:[],claim:'Built OpenDesk to plan the work of a service team.'}]});
 const named=[{text:'Sorting emails: built ReturnsBot to sort customer service emails with written rules.',sources:['r']},{text:'Planning: built OpenDesk to plan the work of a service team.',sources:['o']},...highlights.slice(2)];
 const clean=[{text:'Sorting emails: built a system to sort customer service emails with written rules.',sources:['r']},...named.slice(1)];
 const page=await open(true,[{...nothing,reply:'Ready.',summary,highlights:named,letter:letter+'\nI built ReturnsBot.'},{...nothing,reply:'Fixed.',highlights:clean,letter}],[...evidence,...bot]);
 await editor(page);
 const {q,d,click,sent}=page, create=()=>!!d.querySelector('[data-act="chatStart"]'), asked=()=>sent.filter(x=>x.action==='chat').length;
 await click('chatAts');A.match(q('.chatLog').textContent,/I changed nothing/);A.equal(asked(),0);A.ok(create());
 await click('chatStart');A.ok(!create());A.equal(asked(),2);
 // Only the internal name is sent back, for each document. OpenDesk is a public project.
 const rest=' says “ReturnsBot”. This is an internal project name. Say what it is or does instead.';
 A.equal(sent.findLast(x=>x.action==='chat').messages.at(-1).text,S.fix+'The CV'+rest+'\n- The cover letter'+rest);
 A.equal(q('#b0').value,clean[0].text);A.doesNotMatch(q('.chatMessage:last-child').textContent,/internal/);
 page.w.close();
}
async function atsMatch(){
 const report=T.pack({format:'career-evidence-v1',projects:[{id:'h',name:'Reports',tags:[],claim:'Built a weekly Power BI report for five service teams.'}]});
 const better=['Service: knowledge base, contact centre','Analysis: SQL, Power BI'];
 const page=await open(true,[{...nothing,summary,highlights,letter},{...nothing,reply:'Added.',skills:better}],[...evidence,...report]);
 await editor(page);
 const {q,d,click,sent}=page, cv=()=>sent.findLast(x=>x.action==='pdf'&&x.kind==='cv').rows, note=()=>d.querySelector('.chatMessage:last-child').textContent;
 await click('chatStart');
 const old=cv(), missing=/Proven but still missing · Power BI \(required\)/;A.match(note(),missing);
 await click('chatAts');
 const ask=sent.findLast(x=>x.action==='chat');
 A.equal(ask.messages.at(-1).text,S.ats);A.equal(ask.create,false);A.match(ask.keywords,/Missing but proven: Power BI \(required\)/);
 const [,before,after]=note().match(/CV keywords (\d+) → (\d+) of/);A.ok(Number(after)>Number(before));
 A.match(note(),/Document readiness \d+ → \d+/);A.match(note(),/New skill line · Analysis: SQL, Power BI/);A.ok(!missing.test(note()));
 // Same rows in the same order. Only one skill line has new words.
 A.deepEqual(cv().map(r=>r.kind),old.map(r=>r.kind));
 A.deepEqual(cv().filter((r,i)=>r.text!==old[i].text).map(r=>r.text),[better[1]]);
 // Without a term to add, the button changes nothing and asks nobody.
 const asked=sent.length, text=q('#intro').value;await click('chatAts');
 A.equal(sent.length,asked);A.equal(q('#intro').value,text);A.match(note(),/already in your CV: (\d+) of \d+\. I changed nothing/);
 const base=D.draft(saved,skilled,'',evidence);
 for(const skills of [[better.join(', ')],[better[0],'Tools: SQL, Power BI'],[better[0],better[1]+', SQL'.repeat(40)]]){
  A.match(S.apply(base,{...nothing,skills})[0],/another structure/);
 }
 page.w.close();
 const overflow=await open(true,[{...nothing,headline:'Too long'},{...nothing,headline:'Still too long'}]);
 await editor(overflow);overflow.w.pdfError='Page 2 overflows near skill.';await overflow.click('chatStart');
 A.match(overflow.q('.chatMessage:last-child').textContent,/Page 2 overflows/);overflow.w.close();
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
async function switchAndLimit(){
 let state='on';
 const words={on:'',off:'AI is switched off.',limit:'The AI limit of 5 US dollars for December is used up.'};
 const status=()=>({state,usd:.0601,limit:5,month:'December',until:'1 January',read:3,waiting:2,paused:words[state]});
 const facts={leading:3,team:48,level:'bachelor',budget:false,languages:[],tools:[],areas:[],certificates:[],choices:{languages:[],tools:[]}};
 const rated=fit=>({a1:{match:80,fit,win:40,recorded:[],checks:[],evidence:[]}});
 const more={ai_status:status,ai_switch:({on})=>{state=on?'on':'off';return {...status(),ratings:rated(on?72:88)}},facts:()=>({facts}),readings:()=>({readings:[{title:'One'}]})};
 const page=await open(true,[],evidence,{},more),{d,q,click,sent}=page,panel=()=>q('#aiPanel').textContent;
 const data=async()=>{q('nav [data-id="backup"]').click();for(let i=0;i<6;i++)await wait()};
 await data();A.match(panel(),/^AI · on.*0\.06 of 5\.00 US dollars used in December.*by itself.*AI reading · 3 postings read, 2 waiting.*half of Fit/);
 // One button. It keeps what is typed next to it.
 page.type('factLeading','4');
 await click('aiSwitch');A.deepEqual({...sent.at(-1)},{action:'ai_switch',on:false});A.match(panel(),/^AI · off.*Fit comes from the written rules alone/);A.equal(q('#factLeading').value,'4');
 A.equal(d.querySelectorAll('#aiPanel [data-act=aiSwitch]').length,1);
 await click('readings');A.equal(sent.at(-1).action,'readings');
 // Without AI, local drafting continues.
 // The scores follow the switch at once.
 q('nav [data-id="saved"]').click();await wait();A.equal(q('[data-id=a1] .fit b').textContent,'88');
 await editor(page);A.equal(d.querySelector('#draftChat'),null);A.match(q('.draftPanel').textContent,/AI is switched off/);
 page.type('intro',summary);await click('saveDraft');A.equal(page.board().jobs[0].draft.intro,summary);
 await data();await click('aiSwitch');A.match(panel(),/^AI · on/);await editor(page);q('#draftChat');page.w.close();
 // At the limit there is nothing to press.
 state='limit';
 const late=await open(false,[],evidence,{},{...more,paused:words.limit});
 await editor(late);A.match(late.q('.draftPanel').textContent,/The AI limit of 5 US dollars/);
 late.q('nav [data-id="backup"]').click();for(let i=0;i<6;i++)await wait();
 A.match(late.q('#aiPanel').textContent,/^AI · paused until 1 January.*used up.*go on with the written rules/);A.equal(late.d.querySelector('[data-act=aiSwitch]'),null);late.w.close();
}
// The drafts are built around the must-haves of the AI reading, and the assistant gets them too.
async function reading(){
 const line='Designed a customer service knowledge base for the service teams to reduce repeat contacts.', need=(label,status,proof='')=>({kind:'reading',label,quote:label,status,proof});
 const list=[need('Knowledge base for service teams','met',line),need('Six Sigma <img src=x>','missing'),need('Travel','unread')];
 const owner={...skilled,sections:[['bullet',line],...skilled.sections]};
 // Before the reading the server sends the must-haves of the written rules. They have no CV line, so the drafts do not use them.
 let jobs=[saved,applied,twin], ratings={a1:{match:80,fit:75,win:30,recorded:[],checks:[],evidence:[],requirements:list},z9:{reading:{at:'2026-12-20 08:10'}}};
 const start=()=>open(true,[{...nothing,reply:'Done.'}],evidence,{},{load:()=>({state:{version:1,profile:owner,evidence,jobs:structuredClone(jobs),trash:[],revision:0,boards:''},ratings,ai:true,limits:{}})});
 // Not read yet: the draft uses the written rules and says what to do later.
 let page=await start();await editor(page);
 A.match(page.q('#draftReview').textContent,/There is no AI reading of this posting yet/);A.ok(!page.q('#draftReview').textContent.includes('Must-haves of this posting'));A.ok(!page.q('#b0').value.startsWith('Knowledge base for'));
 await page.click('saveDraft');const before=page.board().jobs[0].draft;page.w.close();
 // Where the AI reads nothing, as in the demo, there is no such note.
 ratings={};page=await start();await editor(page);A.ok(!page.q('#draftReview').textContent.includes('AI reading'));page.w.close();
 // Read: the draft answers it by name, shows the gap and never writes it into the text.
 ratings={a1:{match:80,fit:75,win:30,recorded:[],checks:[],evidence:[],reading:{at:'2026-12-20 08:10',rules:70,ai:80},requirements:list}};
 page=await start();await editor(page);
 const report=page.q('#draftReview').textContent;
 A.match(report,/Must-haves of this posting · 1 of 2 answered/);A.match(report,/Six Sigma <img src=x>Not in your profile, so not in the text/);A.ok(!page.d.querySelector('#draftReview img'));
 A.match(page.q('#b0').value,/^Knowledge base for service teams: designed/);
 await page.click('tab','letter');A.ok(page.q('#letter').value.includes('You ask for knowledge base for service teams.'));A.ok(!page.q('#letter').value.includes('Sigma'));
 await page.click('chatStart');
 A.equal(page.sent.at(-1).must_haves,'- Knowledge base for service teams: proven by [a]\n- Six Sigma <img src=x>: not proven');A.ok(page.sent.at(-1).evidence.startsWith('[a] '));page.w.close();
 // A draft from before the reading stays as it is. The page says how to use the findings.
 jobs=[{...saved,draft:before},applied,twin];
 page=await start();await editor(page);
 A.match(page.q('#draftReview').textContent,/written before the AI read the posting/);A.equal(page.q('#b0').value,before.bullets[0]);
 await page.click('regenerate');A.match(page.q('#b0').value,/^Knowledge base for service teams:/);page.w.close();
}
function checks(){
 D.personalise(profile);
 // The app's own drafts must not raise a false alarm.
 const draft=D.draft(job,profile,'',evidence);
 A.deepEqual([...S.checks(job,profile,draft,evidence),...S.mentions(job,profile,draft,evidence)],[]);
 const source={claim:'Led a review with warehouse teams. Customers got a decision in two days instead of five.'};
 A.ok(T.linked('Faster decisions: led a warehouse review that cut the wait for customers from 5 days to two.',source));
 A.ok(!T.linked('Global leadership: directed an international restructuring in new regions.',source));
 A.deepEqual(T.missing('Saved 40 percent with SAP in two days.',source.claim),['40%','SAP']);
 // A label gets its capital letter. Names with their own spelling stay.
 const capital=text=>{const d=structuredClone(draft);S.apply(d,{highlights:Array(4).fill({text,sources:['a']}),skills:[]});return d.bullets[0]};
 for(const [from,to] of [['fewer calls: did it.','Fewer calls: did it.'],['a plan: did it.','A plan: did it.'],['übergabe: did it.','Übergabe: did it.'],['cross-team work: did it.','Cross-team work: did it.'],['n8n flows: did it.','n8n flows: did it.'],['iPhone returns: did it.','iPhone returns: did it.'],['SQL: did it.','SQL: did it.']])A.equal(capital(from),to);
 const old=structuredClone(draft);old.tailoring.version=1;
 A.match(S.panel(S.newChat(),old,'cv',{e:String,btn:String}),/older format/);
 A.ok(T.closest(job,profile,draft,evidence).length<=20);
 // One wrong letter in the employer's name, also in the first word of a sentence, and words that only this app uses.
 const says=(company,text)=>S.checks({...job,company},profile,{...draft,letter:draft.letter+'\n\n'+text},evidence).filter(n=>/^The .+ says “/.test(n));
 for(const wrong of ['Birchwoood','Birchwod','Birchwoud'])A.deepEqual(says('Birchwood GmbH',wrong+' needs one owner.'),['The cover letter says “'+wrong+'”. The employer is “Birchwood”.']);
 A.deepEqual(says('Birchwood Services',"Birchwood needs one owner. BIRCHWOOD's team, Birchwoods, Birchweld, birchwod and Service design are fine."),[]);
 A.deepEqual(says('Quality Contact','Contract terms and Quality.'),['The cover letter says “Contract”. The employer is “Contact”.']);
 A.deepEqual(S.misspelled({company:'Quality Contact',title:'',description:''},'Contract terms','a contact centre'),[]); // an ordinary word in the name
 A.deepEqual(S.misspelled({company:'Quality Contact',title:'',description:'Contract work'},'Contract terms',''),[]); // a word of the posting
 A.match(says('Cedar','My evidence does not show SAP.')[0],/says “My evidence”.*Say directly/);A.match(says('Cedar','The evidence doesn’t show SAP.')[0],/says “evidence doesn’t”/);
 // Titles that read like a name. Ordinary titles, short forms and names that the posting or a public project uses are fine.
 const row=(id,name)=>({id,name,tags:[],claim:'Built a tool for customer service team '+id+' with written rules.'});
 const pack2=T.pack({format:'career-evidence-v1',projects:[row('q1','ReturnsBot · pilot'),row('q2','Care in a Box (EU) toolkit'),row('q3','Operating model · rollout'),row('q4','SOP · template'),row('q5','OpenDesk · public')]});
 const inText=(text,kinds=['letter'],allowed='OpenDesk',role=job)=>S.internal(role,profile,{...draft,letter:text},pack2,kinds,allowed).map(x=>x.name);
 A.deepEqual(inText('ReturnsBot and Care in a Box. Operating model, SOP and OpenDesk.'),['ReturnsBot','Care in a Box']);
 A.deepEqual(inText('ReturnsBot',['cv']),[]);
 A.deepEqual(inText('ReturnsBot',['letter'],'',{...job,description:'You know ReturnsBot.'}),[]);
 for(const [kind,field] of [['cv',{tag:'ReturnsBot'}],['cv',{intro:'ReturnsBot'}],['cv',{bullets:['ReturnsBot']}]])A.equal(S.internal(job,profile,{...draft,...field},pack2,[kind],'').length,1);
 A.ok(!S.complete({total:0,possible:[],gaps:[]})&&!S.complete({total:2,possible:['SAP'],gaps:[]})); // without known terms only the model can help
 A.deepEqual(says('Cedar','I have not worked with it. I use evidence.'),[]);
}
(async()=>{checks();portfolioCoverage();await withoutKey();await retiredField();await localChat();await betterHighlights();await chat();await format();await internalNames();await atsMatch();await duplicates();await switchAndLimit();await reading();
 console.log("Assistant passed. No key, the switch, the monthly limit, one card, separate PDFs, corrections, undo, own edits, invented facts, employer's name, internal names, ATS match, errors, duplicates, drafts from the AI reading and better highlights.");
})().catch(err=>{console.error(err);process.exit(1)});
