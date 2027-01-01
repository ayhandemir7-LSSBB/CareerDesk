/* node tests/test_demo_ui.js. Opens demo/index.html and tries what a visitor can do. No network. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),A=require('node:assert/strict');
const page=fs.readFileSync('demo/index.html','utf8'),answers=fs.readFileSync('demo/answers.js','utf8');
const script=page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const opened=[];

// One visitor. The clock runs a hundred times faster, so a search does not take six seconds.
async function visit(phone){
 const dom=new JSDOM(page.replace(/<script[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',url:'https://example.test/demo/'});
 const w=dom.window,start=Date.now(),files=[];
 w.structuredClone=structuredClone;w.crypto.randomUUID=()=>'new-'+files.length+'-'+Math.random();w.confirm=()=>true;
 w.matchMedia=()=>({matches:phone});w.setTimeout=(work,time)=>setTimeout(work,time/100);w.Date.now=()=>start+(Date.now()-start)*100;
 w.URL.createObjectURL=blob=>{files.push(blob.type);return 'blob:test'};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.fetch=async path=>{
  opened.push(path);
  const file=fs.readFileSync(path.replace('../',''));
  return {text:async()=>file.toString(),json:async()=>JSON.parse(file),arrayBuffer:async()=>file.buffer.slice(file.byteOffset,file.byteOffset+file.length)};
 };
 w.eval(answers+'\n'+script);
 const wait=ms=>new Promise(done=>setTimeout(done,ms));
 const q=s=>{const el=w.document.querySelector(s);A.ok(el,s+' missing. '+w.document.body.textContent.slice(-300));return el};
 const until=async(test,what)=>{for(let i=0;i<200;i++){if(test())return;await wait(10)}A.fail(what+' did not happen. '+w.document.body.textContent.slice(-400))};
 const click=async s=>{q(s).click();await wait(12);await until(()=>!w.document.querySelector('[aria-busy=true]'),s)};
 return {w,q,until,click,files,refused:()=>{const el=q('#notice.error');el.className='';return el.textContent}};
}

(async()=>{
 const order=[...page.match(/const SCREENS = \[(.*?)\]/)[1].matchAll(/'(\w+)'/g)].map(x=>x[1]+'.js');
 A.deepEqual(order,[...fs.readFileSync('app.py','utf8').match(/for x in \((".*?)\)/)[1].matchAll(/"(.*?)"/g)].map(x=>x[1]),'The demo opens the files of app.py in the same order');

 const {w,q,until,click,files,refused}=await visit(true),go=view=>click('nav [data-id="'+view+'"]'),text=s=>q(s).textContent;
 await until(()=>w.document.querySelector('.shell'),'The app');
 A.match(text('#canvas'),/Friday 18 December.*Good morning, Sam.*Review the role at Cedar Works/);
 A.match(text('#notice'),/Nothing is saved or sent/);

 // The prepared answers reach the drafts, and every finished document has its PDF.
 await click('main [data-act=select]');await click('main [data-act=draft]');await click('[data-act=chatStart]');
 await until(()=>w.document.querySelectorAll('.chatChange').length===2,'Both documents');
 A.deepEqual([...w.document.querySelectorAll('.chatChange b')].map(x=>x.textContent),['Your CV is ready.','Your cover letter is ready.']);
 await click('.chatChange [data-act=pdf][data-id=cv]');await click('.chatChange [data-act=pdf][data-id=letter]');
 await click('[data-act=chatLetter]');
 await until(()=>/The letter is shorter now/.test(text('#draftChat')),'The shorter letter');
 await click('.chatChange [data-act=pdf][data-id=letter]');
 A.deepEqual(files,Array(3).fill('application/pdf'));
 q('#letter').value+=' One more sentence.';await click('.draftActions [data-act=pdf]');A.match(refused(),/only for the unchanged texts/);

 // Search, save, add from the link, find the duplicate and move it.
 await go('find');await until(()=>w.document.querySelector('.listing'),'The daily results');
 A.match(text('#scanInfo'),/19 jobs checked · 17 of 18 sources/);A.equal(w.document.querySelectorAll('.listing').length,6);
 await click('[data-act=keep]');q('[data-act=scan]').click();
 await until(()=>/Search results/.test(text('.reportHeading')),'The search');
 await go('saved');A.match(text('nav [data-id=saved] small'),/6/);
 await click('main [data-act=add]');await click('[data-act=fetch]');A.equal(q('#company').value,'Alder Works');
 await until(()=>/Match/.test(text('#postingPreview')),'The scores');A.match(text('#postingPreview'),/Match72Fit88/);
 await click('[data-act=post]');await go('saved');A.match(text('nav [data-id=saved] small'),/7/);
 await click('[data-act=checkDuplicates]');await click('[data-act=tickDuplicates]');await click('[data-act=trashDuplicates]');
 await go('saved');A.match(text('nav [data-id=saved] small'),/6/);

 // One change for several follow-ups, and Undo.
 await go('follow');const late=text('nav [data-id=follow] small');A.ok(Number(late)>1);await click('[data-act=bulkStart]');
 const day=q('[data-bulk=next]');day.value='2027-01-15';day.dispatchEvent(new w.Event('input',{bubbles:true}));await click('[data-act=bulkSave]');
 A.match(text('nav [data-id=follow] small'),/^0$/);await click('[data-act=bulkUndo]');A.equal(text('nav [data-id=follow] small'),late);

 // The report of the unchanged applications, the portfolio and the messages of the demo.
 await go('analysis');await click('[data-act=anPreview]');
 A.match(q('#anMessage').value,/^Guten Tag,[^]*- Verschickt: 14 Bewerbungen an 14 Arbeitgeber\n[^]*Kind regards\nSam Taylor$/);A.doesNotMatch(q('#anMessage').value,/Jobmessen/);
 await click('[data-act=anWrite]');await until(()=>/zwei Jobmessen[^]*two job fairs/.test(q('#anMessage').value),'The paragraph');
 q('#anNote').value='My own note';q('#anNote').dispatchEvent(new w.Event('input',{bubbles:true}));await click('[data-act=anWrite]');await until(()=>/only for the note that Sam wrote/.test(text('#notice')),'The refusal');q('#notice').className='';
 for(const kind of ['pdf','log_pdf','csv'])await click('[data-act=anDownload][data-id='+kind+']');
 A.equal(files.length,6);
 await go('stories');await until(()=>w.document.querySelectorAll('.ghCover img').length===8,'Eight covers');
 A.doesNotMatch(text('#cases'),/El Oído/);
 await go('backup');A.match(text('#trashPanel'),/Moss Market/);await until(()=>w.document.querySelector('#factLeading'),'The facts');
 await click('[data-act=saveFacts]');A.match(refused(),/cannot calculate new scores/);
 // A visitor can see the app without AI. The drafts and their PDFs go on.
 await until(()=>/^AI · on/.test(text('#aiPanel')),'The AI panel');await click('[data-act=aiSwitch]');A.match(text('#aiPanel'),/^AI · off/);
 await go('saved');await click('main [data-act=select]');
 await click('[data-act=draft]');A.equal(w.document.querySelector('#draftChat'),null);A.match(text('.draftPanel'),/AI is switched off/);
 await go('backup');await until(()=>w.document.querySelector('[data-act=aiSwitch]'),'The switch');await click('[data-act=aiSwitch]');A.match(text('#aiPanel'),/^AI · on/);
 await click('[data-act=logout]');A.match(text('#notice'),/no sign-in/);
 A.ok(opened.every(path=>/^\.\.\/(data\/demo_|frontend\/)/.test(path)),'Only files of this repository');
 w.close();

 // A laptop shows the words and the same page in a phone.
 const laptop=await visit(false);
 A.match(laptop.q('.words h1').textContent,/worth an hour of tailoring/);A.equal(new URL(laptop.q('iframe').src).pathname,'/demo/');
 laptop.w.close();
 console.log('Demo page passed: real screens, prepared answers, PDFs, search, link, duplicates, reports, portfolio and messages.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>process.exit());
