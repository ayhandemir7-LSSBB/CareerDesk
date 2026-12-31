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
const open=()=>w.eval(['tailoring','engine','interactions','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
const choose=(name,value)=>{const field=el(name==='sort'?'#sortBy':'[data-filter='+name+']');field.focus();field.value=value;field.dispatchEvent(new w.Event('input',{bubbles:true}))};
const chosen=name=>el('[data-filter='+name+']').selectedOptions[0].textContent;

// Sort by and Filter by. Every letter is one invented role. The categories come from the titles, only Fig has one set by hand.
async function lists(){
 const roles=Object.fromEntries([
  ['d','Dune','Head of Strategy','offer','2025-03-01','',[60,49,50]],
  ['a','Birch','Process Manager','applied','2025-03-01','',[40,80,30]],
  ['b','Äpfel <img src=x>','Project Manager <b>x</b>','applied','2025-03-10','2099-12-30',[90,64,50]],
  ['c','Cedar','AI Transformation Lead','interview','2025-02-05','2025-03-01',[60,50,10]],
  ['e','Elm','Colleague','applied','',''],
  ['f','Fig','Process Manager','applied','2025-01-20','',[70,65,30],{pillar:'P5'}],
  ['g','Grove','Operations Lead','rejected','2025-03-05','2025-03-12',[50,70,20]],
  ['h','Hazel','Lean Manager','new','','',[50,70,20]],
  ['i','Ivy','Talent Lead','shortlisted','','',[55,70,40]],
  ['k','Kelp','Colleague','new','','']
 ].map(([id,company,title,stage,date,next,points,more])=>[id,{points,job:{id,company,title,stage,date,next,note:'',location:'Berlin',url:'',source:'Manual',description:'We look for a kind person.',fit:'',win:'',...more}}]));
 const ratings=Object.fromEntries(Object.values(roles).filter(x=>x.points).map(({job,points:[match,fit,win]})=>[job.id,{match,fit,win,recorded:[],checks:[]}]));
 w.server={command:async data=>data.action==='load'?{state:{profile,revision:0,jobs:Object.values(roles).map(x=>x.job)},ratings}:
  data.action==='save'?{revision:data.expected+1,ratings}:assert.fail('Unexpected request '+data.action)};
 w.element.innerHTML='<div id="career-desk"></div>';open();await step();
 const shown=()=>[...d.querySelectorAll('.row')].map(x=>x.dataset.id).join(''),line=()=>el('#shown').textContent;
 const options=name=>[...el('[data-filter='+name+']').options].map(x=>x.textContent);

 // Every order. Roles without a value come last, equal values keep the usual order.
 await click('go','active');assert.equal(el('#sortBy').value,'date');assert.equal(shown(),'badcfe');
 for(const [order,ids] of Object.entries({fit:'afbcde',match:'bfdcae',win:'bdafce',company:'bacdef',next:'fcabde',date:'badcfe'})){choose('sort',order);assert.equal(shown(),ids,order)}
 choose('sort','next');assert.match(button('select','a').textContent,/Review due8 Mar 2025$/);assert.match(button('select','b').textContent,/AppliedReview 30 Dec$/);
 assert.match(button('select','d').textContent,/Offer1 Mar 2025$/);
 await click('go','all');assert.equal(shown(),'fcabgdehik'); // the old review date of a closed role does not count
 await click('go','saved');assert.equal(el('#sortBy').value,'fit');assert.equal(shown(),'ihk');
 await click('go','follow');assert.equal(el('#sortBy').value,'next');assert.equal(shown(),'fca');

 // Every filter alone and together. The numbers follow the other filters and the search word.
 await click('go','active');assert.equal(el('#sortBy').value,'next');choose('sort','date');
 assert.deepEqual([...d.querySelectorAll('.tools select')].map(x=>x.labels[0].firstChild.textContent),['Sort by','Filter by category','Filter by stage','Filter by score']);
 assert.deepEqual(options('category'),['All categories (6)','Strategic leadership (1)','Portfolio & delivery (1)','Process excellence (1)','AI & transformation (1)','People & culture (1)','Not classified (1)']);
 assert.deepEqual(options('stage'),['All stages (6)','Applied (4)','Interview (1)','Offer (1)']);
 assert.deepEqual(options('score'),['All scores (6)','Fit 65+ (2)','Fit 50 to 64 (2)','Fit below 50 (1)','No score (1)']);
 assert.equal(line(),'');
 for(const [name,groups] of Object.entries({category:{P1:'d',P2:'b',P3:'a',P4:'c',P5:'f',none:'e'},stage:{applied:'bafe',interview:'c',offer:'d'},score:{high:'af',middle:'bc',low:'d',none:'e'}})){
  for(const [value,ids] of Object.entries(groups)){choose(name,value);assert.equal(shown(),ids,name+' '+value);assert.equal(d.activeElement,el('[data-filter='+name+']'))}
  choose(name,'');assert.equal(shown(),'badcfe');
 }
 choose('stage','applied');assert.equal(line(),'4 of 6 rolesClear filters');assert.deepEqual(options('stage'),['All stages (6)','Applied (4)','Interview (1)','Offer (1)']);
 assert.deepEqual(options('score'),['All scores (4)','Fit 65+ (2)','Fit 50 to 64 (1)','Fit below 50 (0)','No score (1)']);
 choose('score','high');assert.equal(shown(),'af');choose('category','P5');assert.equal(shown(),'f');assert.equal(chosen('stage'),'Applied (1)');
 const search=word=>{el('#search').value=word;el('#search').dispatchEvent(new w.Event('input',{bubbles:true}))};
 search('birch');assert.equal(shown(),'');assert.equal(chosen('category'),'People & culture (0)');assert.equal(line(),'0 of 6 roles');
 assert.equal(el('.empty').textContent,'There is no role like this here, so try fewer filters or another search word.Clear filters');
 await click('clearFilters');assert.equal(shown(),'badcfe');assert.equal(line(),'');assert.equal(el('#search').value,'');assert.equal(chosen('stage'),'All stages (6)');
 assert.equal(d.activeElement,button('select','b'));
 search('lead');assert.equal(line(),'1 of 6 rolesClear filters');search('');

 // Back keeps the filters, another section forgets them and only keeps its order.
 choose('sort','company');choose('stage','applied');choose('score','high');await click('select','f');await click('back');
 assert.equal(shown(),'af');assert.equal(chosen('stage'),'Applied (2)');assert.equal(line(),'2 of 6 rolesClear filters');
 await click('go','saved');assert.equal(shown(),'ihk');assert.deepEqual(options('stage'),['All stages (3)','New (2)','Shortlisted (1)']);
 await click('go','shortlisted');choose('score','high');assert.equal(line(),'1 of 1 roleClear filters');
 await click('go','active');assert.equal(shown(),'bacdef');assert.equal(line(),'');

 // A role that changes its stage or its review date can leave the filter or the whole list. Back still shows it.
 const change=async (id,stage)=>{await click('select',id);el('#stage').value=stage;await click('track');await click('back')};
 choose('category','P3');choose('stage','applied');await change('a','interview');
 assert.equal(shown(),'a');assert.equal(chosen('category'),'Process excellence (1)');assert.deepEqual(options('stage'),['All stages (1)','Applied (0)','Interview (1)','Offer (0)']);
 choose('category','P1');choose('stage','offer');await change('d','withdrawn');assert.equal(shown(),'dg');assert.equal(line(),'');
 await click('go','follow');choose('stage','applied');assert.equal(shown(),'f');await click('select','f');await click('later');
 assert.equal(shown(),'c');assert.equal(chosen('stage'),'All stages (1)');assert.equal(line(),'');
 await click('go','active');await click('go','all');assert.match(button('select','b').textContent,/Äpfel <img src=x>Project Manager <b>x<\/b>/);assert.equal(d.querySelector('.list :is(img,strong *)'),null);
}

// Follow-ups and Applications: one change for several roles, with the rules of the single edit, one save and Undo.
async function several(){
 const role=(id,company,stage,date,next,more)=>({id,company,title:'Process Manager',stage,date,next,note:'',location:'Berlin',url:'',source:'Manual',description:'We look for a kind person.',fit:'',win:'',...more});
 const jobs=[role('a','Birch','applied','2025-03-01','',{note:'Called once.'}),role('b','Cedar','interview','2025-02-05','2025-02-20',{furthest:4}),
  role('c','Dune','shortlisted','','2025-03-02'),role('d','Elm <img src=x>','applied','2025-03-03',''),role('e','Fig','applied','2025-03-04','2099-01-01'),role('f','Grove','rejected','2025-03-05','2025-03-12')];
 let saves=[],refuse='';
 const load=async()=>{
  saves=[];w.server={command:async data=>{
   if(data.action==='load')return {state:{profile,revision:0,jobs:structuredClone(jobs)},ratings:{}};
   assert.equal(data.action,'save');if(refuse)return {error:refuse};
   assert.equal(data.expected,saves.length);saves.push(structuredClone(data.state.jobs));return {revision:data.expected+1,ratings:{}};
  }};
  w.element.innerHTML='<div id="career-desk"></div>';open();await step();await click('go','follow');
 };
 const saved=id=>saves.at(-1).find(j=>j.id===id), first=id=>jobs.find(j=>j.id===id), fire=(node)=>node.dispatchEvent(new w.Event('input',{bubbles:true}));
 const set=(key,value)=>{const node=el('[data-bulk='+key+']');node.value=value;fire(node)}, tick=id=>{const box=el('[data-pick='+id+']');box.checked=!box.checked;fire(box)};
 const boxes=()=>[...d.querySelectorAll('[data-pick]')].map(x=>x.dataset.pick+(x.checked?'':'-')).join(' '), label=()=>button('bulkSave').textContent, gone=act=>assert.equal(d.querySelector('[data-act='+act+']'),null,act);
 const only=(...ids)=>['a','b','c','d'].filter(id=>!ids.includes(id)).forEach(tick), message=()=>el('#notice').textContent;

 // The button is only in Follow-ups and Applications. In Follow-ups every row is a tick box, and all of them are ticked.
 await load();await click('go','saved');gone('bulkStart');await click('go','active');for(const list of ['closed','all']){await click('go',list);gone('bulkStart')}
 await click('go','follow');assert.equal([...d.querySelectorAll('.row')].map(x=>x.dataset.id).join(' '),'b c a d');
 await click('bulkStart');assert.equal(boxes(),'b c a d');assert.equal(label(),'Save for 4 roles');gone('select');gone('more');gone('bulkStart');assert.equal(d.querySelector('.list img'),null);
 // Nothing chosen or nothing ticked: no save, and the page says what is missing.
 await click('bulkSave');assert.match(message(),/Choose a date or a stage, or write a note first/);
 await click('bulkAll');assert.equal(boxes(),'b- c- a- d-');assert.equal(label(),'Save for 0 roles');assert.equal(button('bulkAll').textContent,'Tick all');
 set('next','2099-02-01');await click('bulkSave');assert.match(message(),/Tick at least one role first/);assert.equal(saves.length,0);
 // Only roles in view change. The filter keeps the ticks, and a new drawing keeps the chosen date.
 await click('bulkAll');tick('b');assert.equal(label(),'Save for 3 roles');choose('stage','applied');assert.equal(label(),'Save for 2 roles');choose('stage','offer');
 choose('stage','applied');await click('clearFilters');assert.equal(boxes(),'b- c a d');assert.equal(el('[data-bulk=next]').value,'2099-02-01');
 // A refused save changes nothing and leaves the fields as they are.
 refuse='Your board changed in another tab.';await click('bulkSave');assert.match(message(),/another tab/);assert.equal(label(),'Save for 3 roles');refuse='';
 // One save for all. The other records stay exactly as they were.
 await click('bulkSave');assert.equal(saves.length,1);
 for(const id of ['a','c','d'])assert.equal(saved(id).next,'2099-02-01');for(const id of ['b','e','f'])assert.deepEqual(saved(id),first(id));
 for(const id of ['a','c','d'])assert.deepEqual([saved(id).stage,saved(id).date,saved(id).note,saved(id).logChanges],[first(id).stage,first(id).date,first(id).note,undefined]);
 assert.equal([...d.querySelectorAll('.row')].map(x=>x.dataset.id).join(' '),'b');assert.match(el('.axRange').textContent,/^3 roles changed\.Undo$/);assert.match(message(),/Saved for 3 roles/);
 await click('bulkUndo');assert.equal(saves.length,2);assert.deepEqual(saves[1],jobs);gone('bulkUndo');assert.equal([...d.querySelectorAll('.row')].length,4);
 // Stage and note together. The furthest stage stays, and the log gets a line for each role.
 await click('bulkStart');only('a','b');set('stage','rejected');set('note',' No reply. ');await click('bulkSave');
 assert.deepEqual([saved('a').note,saved('b').note,saved('b').furthest],['Called once.\nNo reply.','No reply.',4]);
 assert.deepEqual([saved('a').logChanges[0].summary,saved('b').logChanges[0].summary],['Applied → Rejected','Interview → Rejected']);assert.deepEqual(saved('d'),first('d'));
 // Undo is there until something else is saved.
 await click('go','saved');await click('go','follow');button('bulkUndo');await click('select','d');await click('later');gone('bulkUndo');
 // The furthest stage only goes up. Leaving the page closes the change without a save.
 await load();await click('bulkStart');only('a','b');set('furthest','3');await click('bulkSave');assert.deepEqual([saved('a').furthest,saved('b').furthest],[3,4]);
 await click('bulkStart');set('stage','offer');await click('go','active');await click('go','follow');gone('bulkSave');assert.equal(saves.length,1);
 await click('bulkStart');assert.equal(el('[data-bulk=stage]').value,'');await click('bulkCancel');gone('bulkSave');
 // The same change in the single edit gives the same record, also the date of a saved role that becomes Applied.
 for(const [id,stage] of [['a','interview'],['b','offer'],['c','applied'],['d','withdrawn'],['c','new']]){
  const facts=()=>{const {next,note,date,furthest,logChanges}=saved(id);return {next,note,date,furthest:furthest||0,logChanges,stage:saved(id).stage}};
  await load();await click('select',id);el('#stage').value=stage;el('#next').value='2099-03-01';await click('track');const single=facts();
  await load();await click('bulkStart');only(id);assert.equal(label(),'Save for 1 role');set('stage',stage);set('next','2099-03-01');await click('bulkSave');assert.deepEqual(facts(),single,id+' '+stage);
 }
 assert.equal(saved('c').stage,'new');
 // Applications: nothing is ticked at first, also not what a filter hid at the start.
 await load();await click('go','active');choose('stage','interview');await click('bulkStart');assert.equal(boxes(),'b-');await click('clearFilters');
 assert.equal(boxes(),'e- d- a- b-');assert.equal(label(),'Save for 0 roles');assert.equal(button('bulkAll').textContent,'Tick all');
 set('next','2099-05-01');await click('bulkSave');assert.match(message(),/Tick at least one role first/);assert.equal(saves.length,0);
 // The ticks stay while the list is searched. Tick all and Untick all mean the rows in view.
 const search=word=>{el('#search').value=word;fire(el('#search'))};
 search('birch');tick('a');search('cedar');assert.equal(boxes(),'b-');assert.equal(label(),'Save for 1 role');assert.equal(button('bulkAll').textContent,'Tick all');await click('bulkAll');assert.equal(label(),'Save for 2 roles');
 assert.equal(button('bulkAll').textContent,'Untick all');await click('bulkAll');assert.equal(label(),'Save for 1 role');tick('b');
 // One save, also for the ticked role that the search hides. The changed roles stay in the list, and Undo works here too.
 await click('bulkSave');assert.equal(saves.length,1);for(const id of ['a','b'])assert.equal(saved(id).next,'2099-05-01');for(const id of ['c','d','e','f'])assert.deepEqual(saved(id),first(id));
 await click('clearFilters');assert.equal([...d.querySelectorAll('.row')].map(x=>x.dataset.id).join(' '),'e d a b');assert.match(el('.axRange').textContent,/^2 roles changed\.Undo$/);
 await click('bulkUndo');assert.deepEqual(saves[1],jobs);gone('bulkUndo');
 // Tick all in the whole list, then a stage that belongs to the Archive.
 await click('bulkStart');await click('bulkAll');assert.equal(label(),'Save for 4 roles');tick('e');set('stage','rejected');await click('bulkSave');
 assert.equal([...d.querySelectorAll('.row')].map(x=>x.dataset.id).join(' '),'e');assert.equal(button('go','closed').querySelector('small').textContent,'4');
 // Nothing is due: no button.
 jobs.splice(0,4);await load();gone('bulkStart');assert.match(el('.empty').textContent,/up to date/);
}

(async()=>{
 open();
 el('.sk-jobs');start();await step();
 assert.equal(button('refresh').previousElementSibling,button('go','backup'));
 const swipe=async (target,x=150,y=10,cancel=false)=>{
  const touch=(type,points)=>target.dispatchEvent(Object.assign(new w.Event(type,{bubbles:true}),{
   touches:points,changedTouches:[{identifier:1,clientX:x,clientY:y}]}));
  touch('touchstart',[{identifier:1,clientX:20,clientY:10}]);
  touch('touchmove',[{identifier:1,clientX:x,clientY:y}]);
  if(cancel)touch('touchcancel',[]);
  touch('touchend',[]);await step();
 };
 await click('go','saved');await click('select','job0');
 const canvas=el('#canvas');
 await swipe(canvas,30,170);await swipe(canvas,60);await swipe(canvas,150,10,true);
 const table=d.createElement('div');table.style.overflowX='auto';canvas.append(table);
 Object.defineProperty(table,'scrollWidth',{value:500});await swipe(table);
 assert.ok(button('back'));
 await click('draft');
 assert.match(button('back').textContent,/Back to role/);
 await swipe(el('#canvas'));
 assert.ok(button('draft'));
 await swipe(el('#canvas'));
 assert.ok(button('select','job0'));
 await click('add');
 const field=el('#canvas input');
 await swipe(field);
 assert.ok(button('back'));
 let prompts=0;w.confirm=()=>{prompts++;return false};
 field.dispatchEvent(new w.Event('input',{bubbles:true}));
 await click('refresh');await swipe(el('#canvas'));
 assert.equal(prompts,2);assert.ok(button('back'));
 w.confirm=()=>true;await swipe(el('#canvas'));
 assert.ok(button('select','job0'));
 await click('go','analysis');await click('anNew');await swipe(el('#canvas'));
 assert.ok(button('anNew'));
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
 choose('stage','interview');
 assert.equal(d.activeElement,el('[data-filter=stage]'));
 assert.equal(chosen('stage'),'Interview (1)');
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
 await lists();await several();
 console.log('Passed switches, sorting, filters with counts, one change for several roles, menu navigation, score previews, progress and retries.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
