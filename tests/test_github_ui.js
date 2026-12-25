/* node tests/test_github_ui.js. No network connections, credentials or private board. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),A=require('node:assert/strict');
const {profile}=require('./test_tailoring');
const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/'});
const w=dom.window,d=w.document;
w.structuredClone=structuredClone;
w.element=d.querySelector('#component');
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
const tick=()=>new Promise(r=>setImmediate(r));
function swipe(el,dx,dy=0){
 for(const [type,field,x,y] of [['touchstart','touches',120,90],['touchend','changedTouches',120+dx,90+dy]]){
  const event=new w.Event(type,{bubbles:true});
  event[field]=[{clientX:x,clientY:y}];
  el.dispatchEvent(event);
 }
}
const query=s=>{const el=d.querySelector(s);A.ok(el,'Missing '+s);return el};
const all=s=>[...d.querySelectorAll(s)];
const click=async s=>{query(s).click();await tick()};
const find=async text=>{
 const field=query('#caseSearch');field.value=text;
 field.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();
};
const albums=['spreekorb','fix','canyon','podcast','silver','plus','desk','mapper','worth'];
const legacy=['ecommerce_customersatisfaction_adiadoption','Fix-My-Process','AI-Content-Creator',
 'podcast-repo-final','project4_silvertrust','el-oido-plus','CareerDesk'];
const repos=['AI_email_workbench_customer_service','Fix-My-Process','AI-Content-Creator',
 'Doc_to_Podcast','project4_silvertrust','el-oido-plus','CareerDesk','email-thread-mapper','net-worth-tracker'];
const builds=legacy.map((repo,i)=>({name:i===5?'El Oído':repo,process:'\u0130 checked <code> I\u0307T',id:i===5?'P01':'Ex'+i,
 repo:i===5?'el-oido':repo,group:i<5?'Ironhack':'Other builds',role:'Team <lead>',year:'2026',tags:['Project']}))
 .concat([{id:'other',repo:'',name:'Unrelated job',group:'Other builds',tags:[]}]);
const owner='ayhandemir7-LSSBB';
// Invented career projects. The real texts and pictures live in a private file.
const cases=[{id:'T2',name:'Internal two',year:'2019',process:'Office',result:'',tags:['Kaizen']},
 {id:'T1',name:'Internal <one>',year:'2021',process:'Depot',result:'',tags:['DMAIC']},{id:'T3',name:'Internal three',year:'2022',process:'Lab',result:'',tags:['SPC']}];
const text=(title,extra)=>({title,field:'Logistics',summary:'A short summary',part:'I led the change',source:'Example',accent:'#123456',wash:'#abcdef',screens:[],cover:'Zg==',...extra});
const book={T1:text('Faster <depot>',{from:'Slow',to:'Fast',screens:[['A3 sheet','The page'],['Result','The proof']],
  flow:[['Define','Name the problem','Late parcels'],['Improve','Move the shelf','Less walking',[['Before','Far'],['After','Near']]],['Control','Check weekly','A chart']]}),
 T2:text('Tidy office',{tags:['Sorting'],part:'I counted shelves'})};
const state={version:1,profile:{...profile,github:'https://github.com/'+owner+'/',builds,cases},jobs:[],revision:1,boards:''};
let release,failFirst=true,coverCalls=0,privateFile={},saved;
const requests=[];
w.server={command:async data=>{
 if(data.action==='load')return {state};
 if(data.action==='portfolio_covers'){
  coverCalls++;
  return {images:Object.fromEntries(albums.map(key=>[key,key==='plus'?'Yw==':'YQ==']))};
 }
 if(data.action==='career_projects')return {projects:privateFile};
 if(data.action==='career_images'){requests.push(data.id);return {images:{1:'YQ==',2:'Yg=='}}}
 if(data.action==='save_career_projects'){saved=data.projects;privateFile=data.projects;return {count:Object.keys(saved).length}}
 if(data.action==='facts')return {error:'Not in this test'};
 A.equal(data.action,'portfolio_images');A.ok(albums.includes(data.album),'Only public albums come from the repository');
 requests.push(data.album);
 if(data.album==='plus')return new Promise(resolve=>{release=()=>resolve({images:{1:'YQ==',2:'Yg=='}})});
 if(failFirst){failFirst=false;return {error:'Connection lost'}}
 return {images:{1:'YQ==',2:'Yg==',3:'Yw=='}};
}};
function collapsed(count){
 A.equal(all('.ghExplore').length,count);
 A.equal(all('.ghWindow,.ghStage,.ghFlow,.ghRoute,dialog').length,0);
 A.equal(all('.gh-plus').length,1);
 A.equal(query('.gh-plus h3').textContent,'El Oído Plus');
}
(async()=>{
 w.eval(['tailoring','engine','interactions','github','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await tick();await click('[data-act=go][data-id=stories]');
 const github='[data-act=portfolio][data-id=github]',career='[data-act=portfolio][data-id=career]';
 A.deepEqual(all('#portfolioTabs button').map(b=>b.dataset.id),['github','career'],'Two tabs only');
 collapsed(9);
 A.equal(query(github+' small').textContent,'9');
 A.equal(query('.gh-spreekorb .ghRole').textContent,'Team <lead> · 2026','The role moved here from the former Ironhack tab');
 await find('Miro AI');A.equal(all('.ghCard').length,1);query('.gh-fix');
 for(const term of ['eloidoplus','El Oído','el-oido-plus','el oido plus','Instrument lanes']){
  await find(term);collapsed(1);
 }
 await find('');
 A.equal(query('#cases').lang,'en');
 A.equal(all('.ghGrid .ghCover img').length,9);
 A.ok(query('.gh-plus [data-cover="plus"] img').src.endsWith('Yw=='));
 A.match(query('.gh-plus p').textContent,/Solo or mute instruments/);
 A.deepEqual(all('.ghCard h3').slice(0,3).map(e=>e.textContent),['Net Worth Tracker','Career Desk','Email Thread Mapper']);
 await find('priority matrix');
 A.equal(query('.ghCount').textContent,'1 of 9 projects');
 await click('[data-act=galleryView][data-id=list]');
 query('.ghList .gh-mapper');
 A.equal(all('.ghCover').length,0);A.equal(query('#caseSearch').value,'priority matrix');
 await click('[data-act=galleryView][data-id=grid]');await find('');
 A.deepEqual(requests,[],'Opening the gallery and filtering must not load full albums');
 A.equal(coverCalls,1);
 await click('.gh-plus .ghExplore');
 A.deepEqual(requests,['plus']);
 await click('.ghTour .ghClose');
 await click(career);
 release();await tick();
 A.equal(all('.ghStage,dialog,.ghCover').length,0);
 A.equal(all('.ghUnknown').length,3,'Without the private file the cards show the profile');
 A.ok(query('.ghUnknown').textContent.includes('Kaizen'));
 A.ok(query('#cases .summary button').textContent.includes('Your data'));
 await click(github);
 A.equal(all('a[href$="/el-oido"]').length,0);
 await find('Unrelated job');A.equal(all('.ghCard').length,0);
 await find('');collapsed(9);
 for(const [i,name] of albums.entries()){
  await click('.gh-'+name+' .ghExplore');
  if(!i){query('.ghFlow');await click('.ghStage button')}
  A.equal(query('.ghHead a').href,'https://github.com/'+owner+'/'+repos[i]);
  A.equal(all('.ghShots button').length,name==='plus'?2:3);
  A.ok(all('.ghFlow li').length>=4);
  A.equal(all('.ghWork code').length,0);
  if(name==='plus'){
   A.ok(query('.ghFlow').textContent.includes('Trumpet call'));
   A.ok(query('.ghWork').textContent.includes('shared salsa practice'));
   A.ok(!query('.ghFlow').textContent.includes('Draw'));
   A.match(query('.ghFlow').textContent,/lyric/);
  }else if(name==='desk'){
   A.match(query('.ghScores').textContent,/Match 87Fit 92Win High/);A.match(query('.ghFlow').textContent,/never the name or contact details/);
  }else if(name==='worth'){
   A.equal(query('.ghMedia a').href,'https://ayhandemir7-lssbb.github.io/net-worth-tracker/demo/');A.match(query('.ghFlow').textContent,/95 months/);
  }
  else if(name==='mapper')A.match(query('.ghFork').textContent,/drainage/);
  else A.match(query('.ghWork').textContent,/I checked <code> IT/);
  await click('.ghShots button:last-child');
  A.ok(query('.ghStage img').src.endsWith(name==='plus'?'Yg==':'Yw=='));
  await click('button.ghStage');
  A.equal(query('.ghPan img').alt,query('.ghCaption').textContent);
  await click('.ghSize');query('.ghActual');
  swipe(query('.ghPan'),-80);query('.ghActual');
  await click('.ghPaging button:last-child');
  A.equal(all('.ghActual').length,0);
  A.ok(query('.ghPan img').src.endsWith('YQ=='));
  query('.ghLightbox').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
  A.ok(query('.ghPan img').src.endsWith('Yg=='));
  A.ok(query('.ghStage img').src.endsWith('Yg=='));
  await click('.ghLightbox .ghClose');
  swipe(query('.ghStage'),72,125);
  A.ok(query('.ghStage img').src.endsWith('Yg=='),'Vertical scroll keeps the frame');
  swipe(query('.ghStage'),72);
  A.ok(query('.ghStage img').src.endsWith('YQ=='));
  await click('.ghTour .ghClose');
  collapsed(9);
 }
 A.deepEqual(requests,['plus','spreekorb',...albums.filter(x=>x!=='plus')]);
 state.profile.builds.push({name:'<em>Future</em>',repo:'future',process:'New repo',tags:[]});
 await find('future');
 A.equal(query('.ghUnknown h3').textContent,'<em>Future</em>');
 A.equal(all('.ghExplore,.ghUnknown em').length,0);
 // Career projects read their texts and pictures from the private file.
 await click(career);await click('#cases .summary button');
 A.ok(query('#pictureFile'));
 await click('[data-act=savePictures]');A.match(query('#notice').textContent,/Choose your project pictures/);A.equal(saved,undefined);
 Object.defineProperty(query('#pictureFile'),'files',{value:[{size:900,text:async()=>JSON.stringify({projects:book})}]});
 w.confirm=()=>{throw Error('Choosing a picture file is not an unsaved change')};
 query('#pictureFile').dispatchEvent(new w.Event('input',{bubbles:true}));
 await click('[data-act=savePictures]');await tick();
 A.deepEqual(Object.keys(saved),['T1','T2']);A.match(query('#notice').textContent,/2 career projects/);
 A.equal(query(career).getAttribute('aria-pressed'),'true');
 A.deepEqual(all('#cases h2,#cases h3').map(e=>e.textContent),['Signature projects','Faster <depot>','More projects','Tidy office','Internal three']);
 A.ok(query('.ghFull img').src.endsWith('Zg=='));A.equal(query('.ghCard').style.getPropertyValue('--accent'),'#123456');
 const before=requests.length;
 await click('.ghExplore');
 A.deepEqual(requests.slice(before),['T1']);
 A.equal(all('.ghShots button').length,2);A.equal(all('.ghFlow li').length,3);A.equal(all('.ghHead a').length,0);
 A.match(query('.ghWork').textContent,/^My part.*I led the change.*DMAIC.*Internal name · Internal <one>.*Source · Example/);
 await click('.ghTour .ghClose');
 all('.ghExplore')[1].click();await tick();
 A.equal(all('.ghTour .ghFlow,.ghTour .ghStage').length,0);A.ok(query('.ghTour .ghCover img').src.endsWith('Zg=='));A.match(query('.ghWork').textContent,/^Details.*Sorting/);
 await click('.ghTour .ghClose');
 A.deepEqual(requests.slice(before),['T1'],'A small project needs no second request');
 await click('[data-act=go][data-id=backup]');
 Object.defineProperty(query('#pictureFile'),'files',{value:[{size:900,text:async()=>JSON.stringify({projects:book})}]});
 await click('[data-act=savePictures]');await tick();await click('.ghExplore');
 A.deepEqual(requests.slice(before),['T1','T1'],'A new file replaces the pictures already shown');
 await click('.ghTour .ghClose');
 for(const [term,name] of [['faster','Faster <depot>'],['less walking','Faster <depot>'],['counted shelves','Tidy office'],['sorting','Tidy office'],['internal two','Tidy office'],['spc','Internal three']]){
  await find(term);A.equal(all('.ghCard').length,1);A.equal(query('.ghCard h3').textContent,name);
 }
 await click('[data-act=galleryView][data-id=list]');await find('');A.equal(all('.ghCover').length,0);A.equal(all('.ghCard').length,3);
 await click('[data-act=galleryView][data-id=grid]');await click(github);
 state.profile.builds.push({id:'extra',name:'El Oido Plus',repo:'el-oido-plus',group:'Ironhack'});
 await find('eloido');collapsed(1);
 A.equal(builds[5].repo,'el-oido','Gallery must not mutate evidence or stored imports');
 A.equal(builds[0].repo,legacy[0]);A.ok(builds[0].process.startsWith('\u0130'));
 A.equal(coverCalls,2,'Once at the start and once after the new file');
 const imported={repo:'Email-Thread-Mapper',group:'Other builds',name:'Existing mapper',tags:[]};
 builds.push(imported,{...imported,repo:'email-thread-mapper'});
 await find('mapper');A.equal(all('.gh-mapper').length,1);
 builds.splice(-2);
 state.profile.github='sample-account';await click(github);
 A.equal(all('.gh-mapper,.gh-worth').length,0,'A clone must not inherit the original owner’s new projects');
 console.log('Nine GitHub projects, the private career projects, aliases, gallery/list, cache, search, navigation, zoom and links passed.');
 w.close();
})().catch(err=>{w.close();console.error(err);process.exitCode=1});
