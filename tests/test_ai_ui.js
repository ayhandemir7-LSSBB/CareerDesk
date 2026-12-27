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
const nothing={reply:'',headline:'',summary:'',highlights:[],skills:[],letter:'',outreach:''};
const highlights=[
 {text:'Fewer repeat contacts: designed a knowledge base for customer service.',sources:['a']},
 {text:'Survey analysis: used SQL and analytics to read customer experience scores.',sources:['b']},
 {text:'Quality on the line: introduced quality assurance and reduced rework in manufacturing.',sources:['c']},
 {text:'Improvement and control: led a Lean Six Sigma programme and removed a $2M control gap across five offices.',sources:['d','profile-1']}];
const letter='Dear Cedar Hiring Team,\n\nI used SQL and analytics to analyse customer survey scores.\n\nSincerely,\nSample Applicant';
const summary='Process improvement specialist with $5M in documented impact.';

async function withoutKey(){
 const page=await open(false);await editor(page);
 A.equal(page.d.querySelector('#draftChat'),null);A.equal(page.d.querySelector('.source'),null);
 await page.click('back');await page.click('back');await page.click('checkDuplicates');
 A.match(page.q('#duplicates').textContent,/written rules only/);page.w.close();
}
async function chat(){
 const invented=[{text:'Reporting: built Power BI reports for twelve teams at Contoso.',sources:['b']},{...highlights[1],sources:['nowhere']},...highlights.slice(2)];
 const page=await open(true,[
  {...nothing,reply:'Done <img src=x>',headline:'Lead · Service · Lean Six Sigma',summary,highlights,letter},
  {...nothing,reply:'Shorter.',letter:letter.replace('analyse','read')},
  {...nothing,reply:'One.',highlights:highlights.slice(0,1)},{error:'OpenAI took too long.'}, // the correction fails, the reply stays
  {error:'OpenAI took too long.'},
  {...nothing,reply:'Added.',highlights:invented},{...nothing,highlights:invented},
  {...nothing,reply:'Changed.',highlights:invented},{...nothing,highlights},
  {...nothing,reply:'Which project do you mean?'}]);
 await editor(page);
 const {w,q,d,click,type,sent}=page;
 // One card: the tabs, the chat for the open document, then its fields.
 const card=[...q('.draftPanel').children];
 A.equal(card.findIndex(x=>x.id==='draftChat'),card.findIndex(x=>x.classList.contains('tabs'))+1);A.equal(d.querySelectorAll('main section').length,2);
 A.equal(d.querySelectorAll('.source').length,4);
 await click('chatSend');A.match(q('#notice').textContent,/Write a comment/);
 await click('chatStart');
 const last=()=>sent.findLast(x=>x.action==='chat'), request=last();
 A.equal(request.messages[0].text,S.start);A.equal(request.create,true);A.equal(request.open,'CV');
 A.match(request.posting,/Company: Cedar/);A.match(request.evidence,/\[a\] Care: Designed/);A.match(request.fixed,/must contain \$5M/);
 for(const personal of ['Sample Applicant','City','Site'])A.ok(!request.career.includes(personal));
 // Both documents changed, nothing is saved and the reply cannot add markup.
 A.equal(q('#intro').value,summary);A.equal(q('#b3').value,highlights[3].text);
 A.equal(d.querySelector('#draftChat img'),null);A.equal(page.board().jobs[0].draft,undefined);
 A.match(d.querySelectorAll('.source')[3].textContent,/Process \+ Profile highlight 2/);
 A.equal(d.querySelectorAll('.chatMessage li').length,0,q('#draftChat').textContent);
 A.match(q('#draftReview').textContent,/4 linked highlights/);
 // Each document offers its own PDF and downloads without a question.
 const offers=()=>[...d.querySelectorAll('.chatChange')].map(x=>x.querySelector('p').textContent+[...x.querySelectorAll('button')].map(b=>' ['+b.textContent+']').join(''));
 A.deepEqual(offers(),['Your CV is ready. Download it as a PDF? [Download CV PDF] [Undo]','Your cover letter is ready. Download it as a PDF? [Download letter PDF] [Undo]']);
 for(const kind of ['letter','cv']){
  await click('pdf',kind);A.equal(sent.findLast(x=>x.action==='pdf').kind,kind);A.match(q('#notice').textContent,/PDF downloaded/);
  A.equal(page.board().jobs[0].draft.letter,letter);A.equal(offers().length,2);
 }
 A.deepEqual(w.asked,[]);
 // A comment is about the open document. A change to the letter keeps the undo for the CV.
 const mine=letter.replace('scores','results');
 await click('tab','letter');type('chatText','Shorter please');
 w.whileWriting=()=>{q('#letter').value=mine;type('chatText','My next idea')};await click('chatSend');
 A.equal(last().open,'cover letter');A.equal(last().create,false);A.ok(q('#letter').value.includes('read customer'));A.equal(last().messages.length,3);
  A.match(offers().join(),/^Your cover letter[^,]*$/); // only the open document, not the CV again
 A.equal(q('#chatText').value,'My next idea');A.equal(q('.tabs .chosen').textContent,'Cover letter');
 await click('chatUndo','letter');A.equal(q('#letter').value,mine);
 await click('tab','cv');type('intro',summary+' Mine.');
 w.answer=false;await click('chatUndo','cv');A.ok(q('#intro').value.endsWith('Mine.'));w.answer=true;
 // One highlight instead of four must not remove the others. The app asks once for a correction.
 type('chatText','Only one');await click('chatSend');
 A.ok(last().messages.at(-1).text.startsWith(S.fix+'Only 1 of 4'));
 A.equal(q('#b3').value,highlights[3].text);A.match(q('#draftChat').textContent,/Only 1 of 4/);A.match(last().draft,/Mine\./);
 // After an error the comment is still there.
 type('chatText','Try this');await click('chatSend');
 A.match(q('#notice').textContent,/too long/);A.equal(q('#chatText').value,'Try this');
 // Invented facts that survive the correction are named, and the PDF asks first.
 await click('chatSend');
 const notes=[...d.querySelectorAll('.chatMessage:last-child li')].map(x=>x.textContent).join('\n');
 A.match(notes,/Highlight 1 says 12, Power BI/);A.match(notes,/Contoso/);A.match(notes,/Highlight 2 has no source/);
 A.match(offers()[0],/Your CV is changed\. Check the points above first/);
 await new Promise(r=>setTimeout(r,20));A.match(q('#draftReview').textContent,/2 linked highlights/);
 w.asked.length=0;w.answer=false;await click('pdf','cv');A.match(w.asked[0],/no exact project link/);w.answer=true;
 // Undo goes back one reply and keeps the applicant's own edit.
 await click('chatUndo','cv');
 A.ok(q('#intro').value.endsWith('Mine.'));A.equal(q('#b0').value,highlights[0].text);
 // An invention that the second round corrects never reaches the applicant.
 type('chatText','Again');await click('chatSend');
 A.equal(q('#b0').value,highlights[0].text);A.doesNotMatch(d.querySelector('.chatMessage:last-child').textContent,/Contoso|no source/);
 type('chatText','Add my project');await click('chatSend');A.match(d.querySelector('.chatMessage:last-child').textContent,/Which project.*No text changed/);
 await click('tab','letter');await click('saveDraft');A.equal(page.board().jobs[0].draft.letter,mine);
 await click('back');await click('draft');A.equal(d.querySelectorAll('.chatMessage').length,0);w.close();
}
// The word counts come from the format file. A new CV and letter that miss them are corrected once.
async function format(){
 const long=highlights.map((h,i)=>({...h,text:h.text.replace(/^[^:]+/,'A label with five words')})), limits={'Highlight label':[4,7],Letter:[5,40]};
 const page=await open(true,[{...nothing,reply:'Ready.',summary,highlights,letter},{...nothing,reply:'Fixed.',highlights:long}],evidence,limits);
 await editor(page);await page.click('chatStart');
 const [first,second]=page.sent.filter(x=>x.action==='chat');
 A.equal(first.create,true);A.equal(second.create,false);
 A.equal(second.messages.at(-1).text,S.fix+'The label of highlight 1 has 3 words. The format asks for 4 to 7.\n- The label of highlight 2 has 2 words. The format asks for 4 to 7.\n- The label of highlight 4 has 3 words. The format asks for 4 to 7.');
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
 const page=await open(true,[{...nothing,reply:'Ready.',summary,highlights:named,letter:letter+'\nI built ReturnsBot.'},{...nothing,reply:'Fixed.',highlights:clean,letter},
  {...nothing,reply:'Shorter.',letter:letter.replace('analyse','read')},{...nothing,reply:'Named.',summary:summary+' More.',highlights:named}],[...evidence,...bot]);
 await editor(page);
 const {q,d,click,type,sent}=page, create=()=>!!d.querySelector('[data-act="chatStart"]'), asked=()=>sent.filter(x=>x.action==='chat').length;
 await click('chatAts');A.match(q('.chatLog').textContent,/I changed nothing/);A.equal(asked(),0);A.ok(create());
 await click('chatStart');A.ok(!create());A.equal(asked(),2);
 // Only the internal name is sent back, for each document. OpenDesk is a public project.
 const rest=' says “ReturnsBot”. This is an internal project name. Say what it is or does instead.';
 A.equal(sent.findLast(x=>x.action==='chat').messages.at(-1).text,S.fix+'The CV'+rest+'\n- The cover letter'+rest);
 A.equal(q('#b0').value,clean[0].text);A.doesNotMatch(q('.chatMessage:last-child').textContent,/internal/);
 // The applicant types the name into the CV. A change to the letter leaves the CV alone.
 type('b0',named[0].text);await click('tab','letter');type('chatText','Shorter');await click('chatSend');A.equal(asked(),3);
 // The applicant asks for the name. It stays and is only listed.
 await click('tab','cv');type('chatText','Name ReturnsBot in the CV');await click('chatSend');A.equal(asked(),4);A.equal(q('#b0').value,named[0].text);
 A.match(q('.chatMessage:last-child').textContent,/The CV says “ReturnsBot”/);A.match(q('.chatChange').textContent,/Your CV is ready/);page.w.close();
}
// The outreach message uses the same chat. The first name and the recipient never leave the app.
async function outreach(){
 const text='Hi [recipient],\n\nI saw the role at Cedar and used SQL there.\n\nBest,\nSample Applicant';
 const page=await open(true,[{...nothing,reply:'Short.',outreach:text},{...nothing,reply:'Shorter.',outreach:text.replace('there','before')}]);
 await editor(page);await page.click('tab','contact');
 const {q,click,type,sent,w}=page, last=()=>sent.findLast(x=>x.action==='chat');
 A.deepEqual([...page.d.querySelectorAll('#draftChat .actions button')].map(b=>b.textContent),['Send','Write message']);
 await click('chatOutreach');
 A.equal(last().open,'outreach message');A.match(last().draft,/Hi \[recipient\],/);A.ok(last().draft.endsWith('Best,\n[name]'));
 A.ok(q('#contact').value.startsWith('Hi [name],'));
 type('contact',q('#contact').value.replace('[name]','Julia'));type('chatText','Shorter');await click('chatSend');
 A.ok(!JSON.stringify(last()).includes('Julia'));A.ok(q('#contact').value.startsWith('Hi Julia,')&&q('#contact').value.includes('before'));
 let copied='';w.navigator.clipboard={writeText:async t=>{copied=t}};await click('copy','contact');A.equal(copied,q('#contact').value);
 await click('chatUndo','contact');A.ok(q('#contact').value.includes('there'));w.close();
}
// A better ATS match may change words, but never the structure of the CV.
async function atsMatch(){
 const report=T.pack({format:'career-evidence-v1',projects:[{id:'h',name:'Reports',tags:[],claim:'Built a weekly Power BI report for five service teams.'}]});
 const better=['Service: knowledge base, contact centre','Analysis: SQL, Power BI'];
 const page=await open(true,[{...nothing,summary,highlights,letter},{...nothing,reply:'Added.',skills:better},
  ...[[better.join(', ')],[better[0],'Tools: SQL, Power BI'],[better[0],better[1]+', SQL'.repeat(40)]].flatMap(skills=>[{...nothing,skills},{...nothing,skills}]),
  {...nothing,headline:'Too long'},{...nothing,headline:'Still too long'}],[...evidence,...report]);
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
 // One line, another label or a far longer line would change the layout.
 for(let i=0;i<3;i++){q('#chatText').value='Other skills';await click('chatSend');A.match(note(),/another structure/)}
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
 // Without AI the drafts go on. The place of the chat says why it is gone.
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
 A.deepEqual(inText('ReturnsBot',['cv','contact']),[]);
 A.deepEqual(inText('ReturnsBot',['letter'],'',{...job,description:'You know ReturnsBot.'}),[]);
 for(const [kind,field] of [['cv',{tag:'ReturnsBot'}],['cv',{intro:'ReturnsBot'}],['cv',{bullets:['ReturnsBot']}],['contact',{contact:'ReturnsBot'}]])A.equal(S.internal(job,profile,{...draft,...field},pack2,[kind],'').length,1);
 A.ok(!S.complete({total:0,possible:[],gaps:[]})&&!S.complete({total:2,possible:['SAP'],gaps:[]})); // without known terms only the model can help
 A.deepEqual(says('Cedar','I have not worked with it. I use evidence.'),[]);
}
(async()=>{checks();await withoutKey();await chat();await format();await internalNames();await outreach();await atsMatch();await duplicates();await switchAndLimit();await reading();
 console.log("Assistant passed. No key, the switch, the monthly limit, one card, separate PDFs, corrections, undo, own edits, invented facts, employer's name, internal names, outreach, ATS match, errors, duplicates and drafts from the AI reading.");
})().catch(err=>{console.error(err);process.exit(1)});
