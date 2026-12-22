/* Run with Node 22+ and jsdom installed. Uses an in-memory copy, no actual job submissions or file writes. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/'});
const w=dom.window,d=w.document;
w.structuredClone=structuredClone;
w.confirm=()=>true;
w.URL.createObjectURL=()=>'blob:dummy'; w.URL.revokeObjectURL=()=>{};
let downloaded='';
w.HTMLAnchorElement.prototype.click=function(){downloaded=this.download};
let stored=JSON.parse(fs.readFileSync('private/workspace/desk.json'));
if(fs.existsSync('private/workspace/portfolio.json')) Object.assign(stored.profile,JSON.parse(fs.readFileSync('private/workspace/portfolio.json')));
const defaults={focus:['AI transformation','Process excellence'],titles:[],places:['Berlin area'],companies:[],keywords:'',excludeJunior:true};
let prefs={enabled:true,time:'08:00',filters:defaults},report;
const catalog={default:defaults,boards:['Arbeitnow'],companies:['Wolt','N26'],places:['Berlin area','Germany'],titles:['Lead'],focus:defaults.focus};
const job={company:'Test Studio',title:'Head of Process Excellence',location:'Berlin',url:'https://example.com/1',source:'Greenhouse',description:'Lead customer operations and process improvement across Germany. Own the operating model, AI adoption and change management. Work with senior leaders to test new service standards across multiple markets.'};
w.server={command: async data=>{
 switch(data.action){
 case 'portfolio_images':return {images:{}};
 case 'load':return {state:structuredClone(stored),ratings:{}};
 case 'fetch':return {job};
 case 'preview_posting':return {scores:{match:65,fit:81,win:60,recorded:[],checks:[]}};
 case 'save':assert.equal(data.expected,stored?.revision??-1);stored=structuredClone(data.state);stored.revision=data.expected+1;return {revision:stored.revision};
 case 'search_status':return structuredClone({catalog,prefs,report,mail:{supported:true},running:null});
 case 'search_settings':prefs=structuredClone(data);return {prefs};
 case 'search_now':
  report={kind:'manual',at:'2026-12-17 08:00',filters:structuredClone(data.filters),checks:3,checked:33,duplicates:1,sources:[{name:'Wolt',status:'failed',hits:0,count:0,via:'Greenhouse'},{name:'N26',status:'ok',count:33,hits:1,via:'Greenhouse'}],
  jobs:[{...job,title:'AI Adoption Lead',url:'https://example.com/2',scores:{fit:81,win:60,match:72,recorded:[]},new:true,first:'2026-12-17',tags:['AI transformation']}]};
  return {running:null};
 case 'application_log':
  assert.equal(data.revision,stored.revision);
  assert.ok(data.ids.every(id=>stored.jobs.some(j=>id===j.id&&j.date>=data.start&&j.date<=data.end)));
  w.lastReport=structuredClone(data);
  return {bytes:Buffer.from('test').toString('base64')};
 case 'pdf':assert.ok(data.rows.length>5);return {bytes:Buffer.from('%PDF-').toString('base64')};
 default:throw Error('Unexpected request');
 }
}};
w.element=d.querySelector('#component');
const js=fs.readFileSync('frontend/tailoring.js','utf8')+'\n'+fs.readFileSync('frontend/engine.js','utf8')+'\n'+fs.readFileSync('frontend/interactions.js','utf8')+'\n'+fs.readFileSync('frontend/github.js','utf8')+'\n'+fs.readFileSync('frontend/desk.js','utf8');
const tick=()=>new Promise(r=>setImmediate(r));
const query=s=>{const el=d.querySelector(s);assert.ok(el,'Missing '+s+' '+d.querySelector('#notice')?.textContent);return el};
const click=async (key,id)=>{query('button[data-act="'+key+'"]'+(id?'[data-id="'+id+'"]':'')).click();await tick()};
const field=(id,text)=>{let x=query('#'+id);x.value=text;x.dispatchEvent(new w.Event('input',{bubbles:true}))};
(async()=>{
 w.eval(js);await tick();
 assert.equal(d.querySelectorAll('.task').length,3);assert.ok(query('.focus').textContent.includes('application'));
 await click('resume');assert.ok(query('#intro').value.length>60);await click('back');await click('back');
 await click('go','guide');assert.equal(d.querySelectorAll('.step').length,5);
 await click('go','active');assert.equal(d.querySelectorAll('#rows button.row').length,21);
 field('search',stored.jobs.find(j=>j.stage==='applied'&&j.date==='2026-12-17').title);assert.equal(d.querySelectorAll('#rows button.row').length,1);
 await click('select');assert.ok(query('.roleScores .fit'));field('note','Review <b>safe</b>');await click('track');assert.equal(query('#note').value,'Review <b>safe</b>');
 await click('back');await click('add');field('url','https://job-boards.greenhouse.io/test/jobs/1');await click('fetch');await click('post');
 assert.equal(stored.jobs.length,103);assert.equal(query('#detail h2').textContent,job.title);
 await click('draft');field('intro',query('#intro').value+' Extra.');await click('tab','letter');
 assert.ok(query('#letter').value.includes(job.company));await click('pdf');assert.ok(downloaded.endsWith('.pdf'));
 await click('tab','cv');assert.ok(query('#intro').value.includes('Extra.'));
 await click('saveDraft');await click('back');
 field('stage','applied');await click('track');assert.equal(stored.jobs[0].stage,'applied');assert.ok(stored.jobs[0].date);
 await click('back');await click('add');field('company',job.company);field('role',job.title);await click('post');assert.ok(query('#dup').textContent.includes('Already'));await click('existing');
 await click('go','find');assert(!d.querySelector('#boards'));
 assert.equal(query('button[data-id="AI transformation"]').getAttribute('aria-pressed'),'true');
 await click('toggleChoice','Process excellence');await click('toggleChoice','Lead');
 field('companyChoice','N26');field('words','adoption');field('scanTime','07:15');
 await click('scheduleSave');assert.equal(prefs.time,'07:15');assert.deepEqual([...prefs.filters.companies],['N26']);
 assert.ok(query('a[href*="linkedin.com"]').href.includes('adoption'));
 await click('scan');assert.ok(query('#scanInfo').textContent.includes('Wolt'));
 assert.deepEqual([...report.filters.titles],['Lead']);assert.equal(report.filters.keywords,'adoption');
 await click('newResults');
 assert.equal(query('.listing .match b').textContent,'72');assert.equal(query('.listing .fit b').textContent,'81');assert.equal(query('.listing .win b').textContent,'60');
 field('sortJobs','win');assert.equal(query('#sortJobs').value,'win');
 assert.equal(d.querySelectorAll('button[data-act="keep"]').length,1);await click('keep');assert.equal(stored.jobs.length,104);
 await click('go','stories');
 if(stored.profile.builds){
  assert.equal(d.querySelectorAll('.ghCard .ghExplore').length,6);
  assert.equal(d.querySelectorAll('.ghCard img,.ghCard .ghFlow').length,0);
  assert.equal(d.querySelectorAll('.gh-plus').length,1);
  await click('portfolio','side');assert.equal(d.querySelectorAll('.case').length,5);
  const card=[...d.querySelectorAll('.case')].find(x=>x.querySelector('h3').textContent==='Career Desk');
  assert(card.querySelector('a').href.endsWith('/CareerDesk'));assert(!d.querySelector('a[href*="score-apply-bot"]'));
  card.querySelector('.flip').click();assert.equal(card.querySelector('.caseFront').hidden,true);
  assert(!card.querySelector('.caseBack').hidden);assert(card.querySelector('svg[aria-label]').getAttribute('aria-label').includes('Match'));
  card.querySelector('.flip').click();assert.equal(card.querySelector('.caseBack').hidden,true);
  field('caseSearch','Career Desk');assert(query('#cases').textContent.includes('Career Desk'));
  await click('portfolio','github');assert.equal(d.querySelectorAll('.ghCard').length,8);
 }
 await click('portfolio','career');assert.equal(d.querySelectorAll('.case').length,58);
 field('caseSearch','AuditAI');assert.ok(query('#cases').textContent.includes('AuditAI'));
 await click('go','backup');await click('backup');assert.ok(downloaded.endsWith('.json'));
 await click('go','follow');assert.ok(query('#rows').textContent.includes('Review due'));
 const firstCount=d.querySelectorAll('#rows button.row').length;
 await click('select');await click('later');assert.equal(d.querySelectorAll('#rows button.row').length,firstCount-1);
 await click('go','saved');await click('select');await click('shortlist');assert.equal(query('#stage').value,'shortlisted');
 await click('go','active');await click('go','all');assert.equal(d.querySelectorAll('#rows button.row').length,104);assert.equal(d.querySelectorAll('#rows .scoreStrip').length,104);
 const snapshot=structuredClone(stored);
 // The old board must only supply missing analytical metadata. Reject lookalikes.
 const base=stored.jobs.filter(j=>j.date&&['applied','interview','offer','rejected','withdrawn'].includes(j.stage)&&!j.furthest);
 const oldData=base.slice(0,4).map((j,i)=>({...j,appliedOn:j.date,furthest:[5,2,1,1][i],
  ai:{pillar:'P3 Process Excellence',disciplineFit:'strong'},note:'Never import',fit:100,stage:'offer'}));
 oldData[2].appliedOn='2000-09-11';oldData[3].title+=' different';
 const legacy={size:1000,text:async()=>JSON.stringify({jobs:oldData})};
 await click('go','backup');Object.defineProperty(query('#oldBoard'),'files',{value:[legacy]});
 await click('previewHistory');assert(query('#historyCheck').textContent.includes('2 matching applications'));
 assert.deepEqual(stored,snapshot);
 await click('applyHistory');assert.equal(stored.jobs.find(j=>j.id===base[0].id).furthest,5);
 for(let i=0;i<stored.jobs.length;i++){
  const j=stored.jobs[i], prior=snapshot.jobs[i];
  if(!oldData.slice(0,2).some(k=>k.id===j.id)){assert.deepEqual(j,prior);continue}
  assert.deepEqual(j,{...prior,furthest:j.furthest,pillar:'P3',discipline:'strong'});
 }
 await click('go','backup');Object.defineProperty(query('#oldBoard'),'files',{value:[legacy]});
 await click('previewHistory');assert(query('#historyCheck').textContent.includes('No missing fields'));
 await click('go','analysis');
 assert(!query('#anLog').textContent.includes('Method'));
 const groupButton=query('.axRoles button[data-act=anLabel]');
 const matches=+groupButton.querySelector('b').textContent;
 await click('anLabel',groupButton.dataset.id);
 assert.equal(+query('.anKpi b').textContent,matches);
 await click('anClear');
 const n=stored.jobs.filter(r=>r.date&&['applied','interview','offer','rejected','withdrawn'].includes(r.stage)).length;
 assert.equal(+query('.anKpi b').textContent,n);
 assert.equal([...d.querySelectorAll('.anPlot b')].reduce((v,b)=>v+Number(b.textContent),0),n);
 assert.equal(d.querySelectorAll('.axScore').length,3);assert.equal(d.querySelectorAll('svg.axPlot').length,2);
 const total=()=>[...d.querySelectorAll('.anPlot b')].reduce((v,b)=>v+Number(b.textContent),0);
 for(const k of ['day','week','month']){await click('anGrain',k);assert.equal(total(),n)}
 await click('anMetric','win');assert(query('[data-act=anMetric][data-id=win]').getAttribute('aria-pressed')==='true');
 await click('anReach','5');assert.equal(+query('.anKpi b').textContent,1);
 await click('anClear');await click('anFirm');assert(query('.axRange'));
 await click('anClear');await click('anBand','both');assert.equal(query('#anBand').value,'both');
 await click('anClear');field('anPeriod','custom');field('anFrom','2026-09-01');field('anTo','2026-09-30');
 await click('anGrain','day');assert.equal(d.querySelectorAll('.anBar').length,30);assert.equal(total(),3);
 await click('anGrain','week');assert.equal(d.querySelectorAll('.anBar').length,5);assert.equal(total(),3);
 await click('anGrain','month');assert.equal(d.querySelectorAll('.anBar').length,1);assert.equal(total(),3);
 field('anPeriod','all');await click('anReview');assert.equal(d.querySelectorAll('button.anRow').length,6);
 assert(!d.querySelector('[data-act=anDownload]'));
 await click('anEdit');assert.equal(query('#logDate').value,'');
 if(!query('#logTitle').value)field('logTitle','Example role');field('logDate','2026-07-14');assert(!d.querySelector('#method'));await click('anSave');
 assert.equal(+query('.anKpi b').textContent,n+1);
 field('anPeriod','custom');field('anFrom','2026-08-01');field('anTo','2026-08-31');
 assert.equal(+query('.anKpi b').textContent,17);
 await click('anPreview');await click('anDownload','pdf');assert.equal(w.lastReport.ids.length,17);
 assert.equal(downloaded,'Bewerbungen_2026-08-01_2026-08-31.pdf');
 await click('anDownload','log_pdf');assert.equal(downloaded,'Liste_2026-08-01_2026-08-31.pdf');
 await click('anDownload','csv');assert.equal(downloaded,'Bewerbungen_2026-08-01_2026-08-31.csv');
 await click('anCancel');field('anTo','2026-07-01');assert(query('#anBody').textContent.includes('valid date'));
 field('anTo','2026-08-31');const firstBar=query('.anBar b').textContent;await click('anBar');assert.equal(query('#anLog h3').textContent,'Application log · '+firstBar);
 await click('anClear');await click('anStatus','rejected');assert.equal(query('#anStage').value,'rejected');
 field('anText','google');assert(query('.anJob').textContent.includes('Google'));
 await click('anNew');field('logCompany','Example GmbH');field('logTitle','Lead <b>test</b>');field('logDate','2026-08-06');field('label-pillar','P5');field('label-discipline','adjacent');
 await click('anSave');assert(!('method' in stored.jobs[0]));assert.equal(stored.jobs[0].discipline,'adjacent');assert.equal(stored.jobs[0].pillarSource,'manual');assert.equal(stored.jobs[0].logChanges.length,1);
 field('anText','Example GmbH');assert(!d.querySelector('.anJob b b'));await click('anEdit');
 field('logStage','interview');await click('anSave');assert.equal(stored.jobs[0].logChanges.length,2);assert.equal(stored.jobs[0].furthest,2);
 await click('anEdit');await click('anRole');assert(!d.querySelector('#method'));assert.equal(query('#label-pillar').value,'P5');
 await click('back');assert(query('#anLog'));stored=snapshot;
 console.log('Passed analysis, drill-down, date review, editable classification, filtered PDF and CSV checks.');
 const seed=stored;stored=null;
 w.element.innerHTML='<div id="career-desk"></div>';w.eval(js);await tick();Object.defineProperty(query('#import'),'files',{value:[{size:1024,text:async()=>JSON.stringify(seed)}]});
 await click('import');assert.equal(stored.jobs.length,104);await click('go','active');assert.equal(d.querySelectorAll('#rows button.row').length,22);
 console.log('Passed UI flows for history, search, notes, posting, drafting, export, applied state, duplicates, partial scan failure, saving, backup, follow-ups and reimport.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
