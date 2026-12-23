/* node tests/test_interactions.js with jsdom. No live searches, delivery or personal data. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const {profile,job}=require('./test_tailoring');
const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://desk.test/'});
const w=dom.window,d=w.document;
w.structuredClone=structuredClone;
w.element=d.querySelector('#component');
const board={profile,revision:0,jobs:['new','shortlisted','applied','interview'].map((stage,i)=>({
 ...job,stage,id:'job'+i,company:'Company '+i,date:i>1?'2025-08-03':''
}))};
const filters={focus:['Operations'],places:['Berlin area'],titles:[],companies:[],keywords:'',excludeJunior:true};
const info={prefs:{enabled:true,filters,time:'08:00'},mail:{supported:true,connected:true,active:true},
 catalog:{...filters,default:filters,boards:[],feedback:['Wrong location']},running:null};
const scores={match:85,fit:84,win:65,recorded:[],checks:[]};
const archived={...job,stage:'applied',id:'legacy',company:'Archive Lab',description:'Lead AI adoption. '.repeat(15),
 source:'Archived summary',date:'2025-08-03'};
const provisional={...scores,match:52,fit:62,win:0,full:false,provisional:true,basis:'summary'};
board.jobs.push(archived);
const ratings={job2:scores,job3:scores,legacy:provisional};
let start,finishPreview,failPreview=false,scanCount=0,poll;
const timer=w.setTimeout;
w.setTimeout=(fn,ms,...args)=>{
 if(ms===2000){poll=fn;return}
 return timer(fn,ms,...args);
};
w.server={command:async data=>{
 switch(data.action){
  case 'load':return new Promise(resolve=>{start=()=>resolve({state:structuredClone(board),ratings})});
  case 'search_status':return structuredClone(info);
  case 'search_settings':
   info.prefs=structuredClone(data);
   return {prefs:info.prefs};
  case 'search_now':
   scanCount++;
   info.running={kind:'manual',phase:'sources',done:2,total:5};
   return {running:info.running};
  case 'preview_posting':
   if(failPreview)return {error:'Preview failed'};
   if(data.job.source==='Archived summary')return {scores:provisional};
   return new Promise(resolve=>{finishPreview=()=>resolve({scores})});
  case 'fetch':return {error:'Could not read the vacancy.'};
  default:throw Error('Unexpected request '+data.action);
 }
}};
const step=()=>new Promise(resolve=>setImmediate(resolve));
const el=s=>{const node=d.querySelector(s);assert.ok(node,s+' missing. '+d.querySelector('#notice')?.textContent);return node};
const button=(act,id)=>el('[data-act="'+act+'"]'+(id===undefined?'':'[data-id="'+id+'"]'));
const click=async (act,id)=>{button(act,id).click();await step()};
const key=k=>d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
(async()=>{
 w.eval(['tailoring','engine','interactions','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 el('.sk-jobs');start();await step();
 await click('go','active');
 assert.equal(button('select','legacy').querySelector('.win b').textContent,'≈Low');
 await click('more','legacy');
 assert.equal(d.querySelector('[data-act="draft"]'),null);
 await click('reevaluate','legacy');
 assert.equal(el('.roleScores .match b').textContent,'≈52');
 assert.match(el('.scoreBasis').textContent,/saved summary/);
 await click('more','legacy');await click('edit','legacy');await click('preview');
 assert.equal(el('#postingPreview .fit b').textContent,'≈62');
 await click('back');await click('go','analysis');
 assert.match(el('.axScore small').textContent,/2 of 3 included/);
 const evidence=el('#anEvidence');
 evidence.value='all';evidence.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.match(el('.axScore small').textContent,/3 of 3 included/);
 assert.match(el('.axScore b').textContent,/74.0/);
 await click('go','active');
 button('stageFilter','interview').focus();
 await click('stageFilter','interview');
 assert.equal(d.activeElement,button('stageFilter','interview'));
 assert.equal(el('.stageBar [aria-pressed=true]').textContent,'Interview');
 assert.equal(d.querySelectorAll('.jobRow').length,1);
 assert.equal(el('.row').dataset.id,'job3');
 await click('more');
 const trigger=button('more');
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(d.activeElement,button('edit'));
 key('ArrowDown');assert.equal(d.activeElement,button('reevaluate'));
 key('End');assert.equal(d.activeElement,button('trash'));
 key('Escape');assert.equal(d.activeElement,trigger);
 assert.equal(trigger.getAttribute('aria-expanded'),'false');
 assert.equal(d.querySelector('[role=menu]'),null);
 await click('more');el('#search').focus();assert.equal(d.querySelector('[role=menu]'),null);
 await click('more');await click('edit');assert.equal(el('#company').value,'Company 3');
 await click('back');await click('more');await click('reevaluate');
 assert.equal(button('more').getAttribute('aria-busy'),'true');
 finishPreview();await step();
 assert.equal(el('.roleScores .match b').textContent,'85');
 await click('more');await click('reevaluate');el('.sk-scores');
 finishPreview();await step();assert.equal(d.querySelector('.sk-scores'),null);
 await click('go','find');
 el('#scheduleBox').open=true;
 el('#autoEmail').click();
 el('#scanTime').value='07:30';
 el('#hideJunior').click();
 await click('toggleChoice','Operations');
 assert.equal(el('#autoEmail').checked,false);
 assert.equal(el('#scanTime').value,'07:30');
 await click('scheduleSave');
 assert.equal(info.prefs.enabled,true);
 assert.equal(info.prefs.emailEnabled,false);
 assert.equal(info.prefs.filters.excludeJunior,false);
 await click('scan');await click('scan');
 assert.equal(scanCount,1);
 assert.equal(button('scan').textContent,'Checking 2 / 5');
 assert.equal(button('scan').style.getPropertyValue('--portion'),'0.4');
 el('.sk-jobs');
 info.running.phase='duplicates';await poll();
 assert.equal(button('scan').textContent,'Removing duplicates…');
 assert.ok(!button('scan').classList.contains('measured'));
 info.running=null;
 info.report={filters,kind:'manual',checked:11,sources:[],jobs:[],at:'2026-01-03 08:00',duplicates:0};
 await poll();
 assert.equal(d.querySelector('.skeleton'),null);
 assert.ok(!button('scan').disabled);
 assert.ok(el('#notice').textContent.includes('11 jobs checked'));
 await click('add');
 el('#url').value='https://example.test/1';await click('fetch');
 assert.equal(button('fetch').textContent,'Fill from link');
 assert.equal(button('fetch').disabled,false);
 assert.match(el('#notice').textContent,/Could not read/);
 await click('preview');el('.sk-scores');
 const input=el('#description');input.value='New posting';input.dispatchEvent(new w.Event('input',{bubbles:true}));
 finishPreview();await step();
 assert.equal(el('#postingPreview').textContent,'');
 failPreview=true;await click('preview');
 assert.equal(d.querySelector('.sk-scores'),null);
 assert.equal(button('preview').getAttribute('aria-busy'),null);
 assert.match(el('#notice').textContent,/Preview failed/);
 console.log('Passed switches, stage selection, menu navigation, score previews, progress and retries.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
