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
const query=s=>{const el=d.querySelector(s);A.ok(el,'Missing '+s);return el};
const all=s=>[...d.querySelectorAll(s)];
const click=async s=>{query(s).click();await tick()};
const find=async text=>{
 const field=query('#caseSearch');field.value=text;
 field.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();
};
const albums=['spreekorb','fix','canyon','podcast','silver','plus','desk'];
const repos=['ecommerce_customersatisfaction_adiadoption','Fix-My-Process','AI-Content-Creator',
 'podcast-repo-final','project4_silvertrust','el-oido-plus','CareerDesk'];
const builds=repos.map((repo,i)=>({name:i===5?'El Oído':repo,process:'Example <code>',id:i===5?'P01':'Ex'+i,
 repo:i===5?'el-oido':repo,group:i<5?'Ironhack':'Other builds',role:'Team <lead>',year:'2026',tags:['Project']}))
 .concat([{id:'other',repo:'',name:'Unrelated job',group:'Other builds',tags:[]}]);
const state={version:1,profile:{...profile,github:'sample-account',builds},jobs:[],revision:1,boards:''};
let release,failFirst=true;
const requests=[];
w.server={command:async data=>{
 if(data.action==='load')return {state};
 A.equal(data.action,'portfolio_images');
 requests.push(data.album);
 if(data.album==='plus')return new Promise(resolve=>{release=()=>resolve({images:{1:'YQ==',2:'Yg=='}})});
 if(failFirst){failFirst=false;return {error:'Connection lost'}}
 return {images:{1:'YQ==',2:'Yg==',3:'Yw=='}};
}};
function collapsed(count){
 A.equal(all('.ghExplore').length,count);
 A.equal(all('.ghCard img,.ghWindow,.ghStage,.ghFlow,.ghRoute,dialog').length,0);
 A.equal(all('.gh-plus').length,1);
 A.equal(query('.gh-plus h3').textContent,'El Oído Plus');
}
(async()=>{
 w.eval(['tailoring','engine','interactions','github','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await tick();await click('[data-act=go][data-id=stories]');
 const github='[data-act=portfolio][data-id=github]',iron='[data-act=portfolio][data-id=iron]';
 collapsed(6);
 A.equal(all('.gh-desk,.case').length,0);
 A.equal(query('.ghRole').textContent,'Team <lead> · 2026');
 A.ok(query('#caseSearch').placeholder.includes('Ironhack'));
 await find('CareerDesk');A.equal(all('.ghCard').length,0);
 A.ok(query('#cases').textContent.includes('No matching Ironhack projects'));
 await find('Miro AI');A.equal(all('.ghCard').length,1);query('.gh-fix');
 for(const term of ['eloidoplus','El Oído','el-oido-plus','el oido plus','Instrument lanes']){
  await find(term);collapsed(1);
 }
 await click(github);collapsed(7);
 A.deepEqual(requests,[],'No images should load on the collapsed tabs or while filtering');
 await click('.gh-plus .ghExplore');
 A.deepEqual(requests,['plus']);
 await click('.ghTour .ghClose');
 await click('[data-act=portfolio][data-id=side]');
 release();await tick();
 A.equal(all('.ghCard,.ghStage,dialog').length,0);
 A.equal(all('.case .flip').length,3);
 A.ok(query('.case a[href$="/el-oido-plus"]'));
 A.equal(all('a[href$="/el-oido"]').length,0);
 await click(github);
 await find('Unrelated job');A.equal(all('.ghCard').length,0);
 await find('');collapsed(7);
 for(const [i,name] of albums.entries()){
  await click('.gh-'+name+' .ghExplore');
  if(!i){query('.ghFlow');await click('.ghStage button')}
  A.equal(query('.ghHead a').href,'https://github.com/sample-account/'+repos[i]);
  A.equal(all('.ghShots button').length,name==='plus'?2:3);
  A.ok(all('.ghFlow li').length>=4);
  A.equal(all('.ghWork code').length,0);
  if(name==='plus'){
   A.ok(query('.ghFlow').textContent.includes('Trumpet call'));
   A.ok(query('.ghWork').textContent.includes('shared salsa practice'));
  }else A.ok(query('.ghWork').textContent.includes('<code>'));
  await click('.ghShots button:last-child');
  A.ok(query('.ghStage img').src.endsWith(name==='plus'?'Yg==':'Yw=='));
  await click('button.ghStage');
  A.equal(query('.ghPan img').alt,query('.ghCaption').textContent);
  await click('.ghSize');query('.ghActual');
  await click('.ghLightbox .ghClose');await click('.ghTour .ghClose');
  collapsed(7);
 }
 A.deepEqual(requests,['plus','spreekorb',...albums.filter(x=>x!=='plus')]);
 const requestCount=requests.length;
 state.profile.builds.push({name:'<em>Future</em>',repo:'future',process:'New repo',tags:[]});
 await find('future');
 A.equal(query('.ghUnknown h3').textContent,'<em>Future</em>');
 A.equal(all('.ghExplore,.ghUnknown em').length,0);
 await click(iron);collapsed(6);
 for(const [i,name] of albums.slice(0,6).entries()){
  await click('.gh-'+name+' .ghExplore');
  A.equal(query('.ghHead a').href,'https://github.com/sample-account/'+repos[i]);
  A.equal(all('.ghShots button').length,name==='plus'?2:3);
  query('.ghWork .tags');
  await click('.ghTour .ghClose');
 }
 A.equal(requests.length,requestCount,'Loaded screenshots should be shared between tabs');
 state.profile.builds.push({id:'extra',name:'El Oido Plus',repo:'el-oido-plus',group:'Ironhack'});
 await find('eloido');collapsed(1);
 await click(github);await find('eloido');collapsed(1);
 A.equal(builds[5].repo,'el-oido','Gallery must not mutate evidence or stored imports');
 console.log('Six Ironhack / seven GitHub projects, single Plus replacement, on-demand images, cache, search, zoom and links passed.');
 w.close();
})().catch(err=>{w.close();console.error(err);process.exitCode=1});
