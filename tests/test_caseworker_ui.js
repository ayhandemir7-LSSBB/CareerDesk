/* node tests/test_caseworker_ui.js with jsdom. The message for the caseworker. Invented data, no network. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),A=require('node:assert/strict');
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const wait=()=>new Promise(r=>setTimeout(r,5));
const themes=['Operations','Customer experience','AI delivery','Manufacturing','Risk & controls','Business planning'].map(name=>({name}));
let number=0;
const sent=(date,stage,title='Process Manager',company='Elm Works',more={})=>({id:'j'+ ++number,company,title,location:'Berlin',stage,date,source:'Manual',note:'secret note',url:'',description:'',...more});
const board=[
 sent('2025-08-04','rejected','Head of Continuous Improvement','Cedar GmbH',{furthest:3}),sent('2025-08-20','rejected'),
 sent('2025-10-01','applied','AI Transformation Lead','Birch AG'),sent('2025-10-02','applied','Program Manager','Oak SE'),
 sent('2025-10-03','interview','Lean Manager','Fir KG',{furthest:2}),sent('2025-10-04','withdrawn','Kaizen Lead','Fir KG',{furthest:2}),
 sent('2025-10-05','rejected','Barista','Moss Café'),
 sent('','applied','No date yet'),sent('2025-10-01','new','Only saved')];

async function open(jobs,{ai=true,replies=[],caseworker,to='2025-10-31',from='2025-08-01'}={}){
 const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/?view=analysis'});
 const w=dom.window,d=w.document,asked=[],copied=[],questions=[];
 let state={version:1,profile:{rules:{},head:['Sam Taylor','','',''],themes},jobs,trash:[],revision:0,boards:'',...caseworker&&{caseworker}};
 w.structuredClone=structuredClone;w.scrollTo=()=>{};w.element=d.querySelector('#component');w.answer=true;w.confirm=text=>{questions.push(text);return w.answer};
 w.navigator.clipboard={writeText:async text=>{if(w.blocked)throw Error('blocked');copied.push(text)}};
 w.server={command:async x=>{
  asked.push(structuredClone(x));
  if(x.action==='load')return {state:structuredClone(state),ratings:Object.fromEntries(jobs.map(j=>[j.id,{match:91,fit:82,win:73,recorded:[],checks:[]}])),ai,limits:{}};
  if(x.action==='report_paragraph')return replies.shift();
  if(x.action==='save'){if(w.stale)return {error:'Your board changed.'};state=structuredClone(x.state);state.revision++;return {revision:state.revision}}
  throw Error('Unexpected request '+x.action);
 }};
 w.eval(['engine','interactions','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await wait();
 const q=s=>{const el=d.querySelector(s);A.ok(el,s+' missing. '+d.body.textContent.slice(-300));return el};
 const type=(id,text,event='input')=>{q(id).value=text;q(id).dispatchEvent(new w.Event(event,{bubbles:true}))};
 const click=async act=>{q('main button[data-act="'+act+'"]').click();await wait();await wait()};
 if(from){type('#anPeriod','custom');type('#anFrom',from);type('#anTo',to)}
 return {w,d,q,type,click,asked,copied,questions,board:()=>state,text:()=>q('#anMessage').value,halves:()=>q('#anMessage').value.split('\n\n---\n\n')};
}

const german=`Guten Tag,

hier ist eine Zusammenfassung meiner Stellensuche vom 1. August 2025 bis zum 31. Oktober 2025.

BEWERBUNGEN
- Verschickt: 7 Bewerbungen an 6 Arbeitgeber
- Pro Monat: 2 im August, 0 im September, 5 im Oktober
Die meisten Bewerbungen habe ich im Oktober verschickt.

AKTUELLER STAND
- In Bearbeitung: 3 (43 %)
- Absagen: 3 (43 %)
- Von mir zurückgezogen: 1 (14 %)
- Angebote: 0
Bei 2 Bewerbungen warte ich noch auf eine Antwort.
Bei 1 Bewerbung laufen gerade Gespräche.

VORSTELLUNGSGESPRÄCHE
- Erstgespräch: 2
- Gespräch mit der Führungskraft: 1
Eingeladen wurde ich bei 3 Bewerbungen. Jede ist nur einmal gezählt, bei der letzten Stufe, die ich erreicht habe.

TÄTIGKEITSBEREICHE
- Prozessverbesserung (Process Excellence): 4
- Projekt- und Programmmanagement: 1
- KI und digitale Transformation: 1
- Andere Bereiche: 1
Am häufigsten bewerbe ich mich im Bereich Prozessverbesserung (Process Excellence).

Die vollständige Liste meiner Bewerbungen schicke ich Ihnen auf Wunsch gern.

Mit freundlichen Grüßen
Sam Taylor`;
const english=`Hello,

Here is a summary of my job search from 1 August 2025 to 31 October 2025.

APPLICATIONS
- Sent: 7 applications to 6 employers
- Per month: 2 in August, 0 in September, 5 in October
I sent the most applications in October.

CURRENT STATUS
- In progress: 3 (43%)
- Rejections: 3 (43%)
- Withdrawn by me: 1 (14%)
- Offers: 0
I am still waiting for a reply to 2 applications.
Interviews are ongoing for 1 application.

INTERVIEWS
- First conversation: 2
- Hiring manager: 1
I was invited for 3 applications. Each one is counted once, at the last stage I reached.

ROLE AREAS
- Process excellence: 4
- Project and programme management: 1
- AI and digital transformation: 1
- Other areas: 1
Most often I apply for roles in process excellence.

I can send you the full list of my applications on request.

Kind regards
Sam Taylor`;

async function numbers(){
 const page=await open(board);
 // The same period on the dashboard has the same totals.
 A.equal(page.q('.anKpi b').textContent,'7');A.match(page.q('.anKpi small').textContent,/^6 employers/);
 A.deepEqual([...page.d.querySelectorAll('.anSegment b')].map(x=>x.textContent),['2','1','0','3','1']);
 await page.click('anPreview');
 A.deepEqual(page.halves(),[german,english]);
 A.equal(page.q('#anCount').textContent,page.text().length.toLocaleString('en-GB')+' of 5,000 characters');
 for(const secret of ['Elm Works','Fir KG','secret note','91','82','73'])A.ok(!page.text().includes(secret),secret+' must stay out');
 // Two rejections have no known stage. The page says so, the message does not guess.
 A.match(page.q('#anLetter').textContent,/2 closed applications have no furthest stage/);
 A.equal(page.q('#anFull').open,false);A.ok(page.q('#anFull [data-act=anDownload][data-id=pdf]'));
 await page.click('anCancel');
 // Filters narrow the full list, never the message.
 await page.click('anStatus');await page.click('anPreview');
 A.match(page.q('#anFull').textContent,/This report has extra filters/);A.equal(page.halves()[0],german);
 page.w.close();
}
async function otherBoards(){
 const one=await open([sent('2025-08-04','applied','Barista')]);await one.click('anPreview');
 const [de,en]=one.halves();
 A.match(de,/- Verschickt: 1 Bewerbung an 1 Arbeitgeber\n- Pro Monat: 1 im August, 0 im September, 0 im Oktober\nDie meisten Bewerbungen habe ich im August verschickt\./);
 A.match(en,/- Sent: 1 application to 1 employer\n/);A.match(en,/I am still waiting for a reply to 1 application\.\n\nI can send/);
 A.doesNotMatch(de,/GESPRÄCHE|BEREICHE|AUSSERDEM|\{/);A.doesNotMatch(en,/INTERVIEWS|AREAS|ELSE|\{/);one.w.close();
 // A tie has no "most". Two years name the year.
 const tie=await open([sent('2025-12-30','offer'),sent('2026-01-02','rejected','AI Lead')],{from:'2025-12-01',to:'2026-01-31'});await tie.click('anPreview');
 A.match(tie.halves()[0],/- Pro Monat: 1 im Dezember 2025, 1 im Januar 2026\n\nAKTUELLER STAND\n- In Bearbeitung: 0 \(0 %\)\n- Absagen: 1 \(50 %\)\n- Von mir zurückgezogen: 0 \(0 %\)\n- Angebote: 1\n\nVORSTELLUNGSGESPRÄCHE\n- Angebot: 1\nEingeladen wurde ich bei 1 Bewerbung\./);
 A.doesNotMatch(tie.text(),/Die meisten|häufigsten|the most|Most often|warte ich|waiting/);tie.w.close();
 const month=await open([sent('2025-10-03','applied')],{from:'2025-10-01'});await month.click('anPreview');
 A.doesNotMatch(month.text(),/Pro Monat|Per month|Die meisten|the most/);month.w.close();
 // All time ends today.
 const all=await open([sent('2025-10-03','applied')],{from:''});await all.click('anPreview');
 A.ok(all.halves()[1].includes('to '+new Date(today+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})+'.'));all.w.close();
}
async function paragraph(){
 const note='Two job fairs. Next: German course <b>',first={german:'Ich war auf zwei Jobmessen.\n\nAls Nächstes: $& Deutschkurs.',english:'I went to two job fairs.',check:[]};
 const page=await open(board,{replies:[first,{...first,english:'I went to 12 job fairs.',check:['12']},{error:'OpenAI took too long.'}]});
 const {q,type,click,asked,copied,questions,w}=page,last=()=>asked.at(-1),notice=()=>q('#notice').textContent;
 await click('anPreview');await click('anWrite');A.match(notice(),/Write a short note first/);
 type('#anNote',note);await click('anWrite');
 A.deepEqual(last(),{action:'report_paragraph',note}); // nothing but the note
 A.deepEqual(page.halves(),[german.replace('\n\nDie vollständige',()=>'\n\nWAS ICH AUSSERDEM GETAN HABE\n'+first.german+'\n\nDie vollständige'),
  english.replace('\n\nI can send','\n\nWHAT ELSE I DID\nI went to two job fairs.\n\nI can send')]);
 // The note stays while the page is open. Nothing is saved before the message is used.
 await click('anCancel');await click('anPreview');A.equal(q('#anNote').value,note);A.ok(!asked.some(x=>x.action==='save'));
 // A correction by hand goes out and is remembered.
 type('#anMessage',page.text().replace('two job fairs','two large job fairs').replace('Guten Tag,','Guten Tag Frau Muster,'));
 w.answer=false;await click('anWrite');A.match(questions.at(-1),/replaces your own changes/);A.equal(asked.filter(x=>x.action==='report_paragraph').length,1);
 await click('anCopy');A.equal(copied.length,1);A.equal(copied[0],page.text());A.match(copied[0],/^Guten Tag Frau Muster,/);
 A.deepEqual(page.board().caseworker,{note,german:first.german,english:'I went to two large job fairs.'});A.match(notice(),/Message copied/);
 A.equal(page.board().jobs.length,board.length);
 const saves=()=>asked.filter(x=>x.action==='save').length;
 await click('anCopy');A.equal(saves(),1,'An unchanged note is not saved again');
 // A number that the note does not have is named. An error keeps the message.
 w.answer=true;await click('anWrite');A.match(notice(),/Check these numbers, they are not in your note: 12/);
 const before=page.text();await click('anWrite');A.match(notice(),/took too long/);A.equal(page.text(),before);
 // The copy worked, only the note could not be saved.
 w.stale=true;await click('anCopy');A.equal(copied.length,3);A.match(notice(),/Message copied\. Your note was not saved: Your board changed/);
 w.blocked=true;await click('anCopy');A.match(notice(),/copy it by hand/);A.equal(q('#anMessage').selectionEnd,page.text().length);
 // Too long for the form of the agency.
 type('#anMessage','x'.repeat(5003));A.equal(q('#anCount').textContent,'5,003 of 5,000 characters. Shorten it by 3.');A.equal(q('#anCount').className,'check');
 w.close();
 // Next month: new numbers, the remembered paragraph. Removing the part removes it from the memory, not the note.
 const later=await open(board,{caseworker:{note:'Fairs',german:'Messen.',english:'Fairs.'}});await later.click('anPreview');
 A.equal(later.q('#anNote').value,'Fairs');A.match(later.text(),/WAS ICH AUSSERDEM GETAN HABE\nMessen\.\n\nDie vollständige[^]*WHAT ELSE I DID\nFairs\.\n\nI can/);
 later.type('#anMessage',later.text().replace('WHAT ELSE I DID\nFairs.\n\n',''));await later.click('anCopy');
 A.deepEqual(later.board().caseworker,{note:'Fairs',german:'Messen.',english:''});later.w.close();
}
async function withoutKey(){
 const page=await open(board,{ai:false});await page.click('anPreview');
 A.equal(page.d.querySelector('#anNote'),null);A.equal(page.d.querySelector('[data-act=anWrite]'),null);A.equal(page.halves()[0],german);
 await page.click('anCopy');A.equal(page.copied.length,1);A.ok(!page.asked.some(x=>x.action==='save'));page.w.close();
}
(async()=>{
 await numbers();await otherBoards();await paragraph();await withoutKey();
 console.log('Caseworker message passed: both languages, numbers of the dashboard, other boards, paragraph, memory, copy and limit.');
})().catch(err=>{console.error(err);process.exitCode=1});
