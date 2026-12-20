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
const albums=['spreekorb','fix','canyon','podcast','silver','oido','desk'];
const repos=['ecommerce_customersatisfaction_adiadoption','Fix-My-Process','AI-Content-Creator',
 'podcast-repo-final','project4_silvertrust','el-oido','CareerDesk'];
const builds=repos.map((repo,i)=>({name:repo,process:'Example <code>',id:'Ex'+i,repo,
 group:i<5?'Ironhack':'Other builds',role:'Team <lead>',year:'2026',tags:['Project']}))
 .concat([{id:'other',repo:'',name:'Unrelated job',group:'Other builds',tags:[]}]);
const state={version:1,profile:{...profile,github:'sample-account',builds},jobs:[],revision:1,boards:''};
let release,failFirst=true;
const requests=[];
w.server={command:async data=>{
 if(data.action==='load')return {state};
 requests.push(data.album);
 if(data.action!=='portfolio_images')throw Error('Unexpected request');
 if(data.album==='covers')return new Promise(resolve=>{release=()=>resolve({images:Object.fromEntries(albums.map(a=>[a,'YQ==']))})});
 if(failFirst){failFirst=false;return {error:'Connection lost'}}
 return {images:{1:'YQ==',2:'Yg==',3:'Yw=='}};
}};
(async()=>{
 w.eval(['tailoring','engine','interactions','github','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await tick();
 A.deepEqual(requests,[]);
 await click('[data-act=go][data-id=stories]');
 A.equal(all('.ghExplore').length,5);
 A.equal(all('.gh-desk,.gh-oido,.case').length,0);
 A.deepEqual(requests,['covers']);
 const tab='[data-act=portfolio][data-id=github]';
 await click(tab);
 A.equal(all('.ghCard').length,7);
 await click('[data-act=portfolio][data-id=side]');
 release();await tick();
 A.equal(all('.ghCard,.ghWindow img').length,0);
 A.equal(all('.case .flip').length,3);
 await click(tab);
 A.equal(all('.ghWindow img').length,7);
 await find('Unrelated job');A.equal(all('.ghCard').length,0);
 await find('Miro AI');A.equal(all('.ghCard').length,1);query('.gh-fix');
 await find('');
 for(const [i,name] of albums.entries()){
  const sel='.gh-'+name;
  A.equal(query(sel+' a').href,'https://github.com/sample-account/'+repos[i]);
  await click(sel+' .ghExplore');
  if(!i){query('.ghFlow');await click('.ghStage button')}
  A.equal(all('.ghShots button').length,3);
  A.ok(all('.ghFlow li').length>=4);
  A.equal(all('.ghWork code').length,0);
  A.ok(query('.ghWork').textContent.includes('<code>'));
  await click('.ghShots button:nth-child(3)');
  A.ok(query('.ghStage img').src.endsWith('Yw=='));
  await click('button.ghStage');
  A.equal(query('.ghPan img').alt,query('.ghCaption').textContent);
  await click('.ghSize');query('.ghActual');
  await click('.ghLightbox .ghClose');await click('.ghTour .ghClose');
  A.equal(all('dialog').length,0);
 }
 await click('.ghCover');await click('.ghClose');
 A.deepEqual(requests,['covers','spreekorb',...albums]);
 state.profile.builds.push({name:'<em>Future</em>',repo:'future',process:'New repo',tags:[]});
 await find('future');
 A.equal(query('.ghUnknown h3').textContent,'<em>Future</em>');
 A.equal(all('.ghCover,.ghUnknown em').length,0);
 await click('[data-act=portfolio][data-id=iron]');
 A.equal(all('.ghWindow img').length,5);
 A.ok(query('#caseSearch').placeholder.includes('Ironhack'));
 A.equal(query('.ghCopy .ghSource').textContent,'Team <lead> · 2026');
 await find('CareerDesk');
 A.equal(all('.ghCard').length,0);
 A.ok(query('#cases').textContent.includes('No matching Ironhack projects'));
 await find('Miro AI');A.equal(all('.ghCard').length,1);query('.gh-fix');
 await find('');
 for(const [i,name] of albums.slice(0,5).entries()){
  await click('.gh-'+name+' .ghCover');
  A.equal(query('.ghHead a').href,'https://github.com/sample-account/'+repos[i]);
  A.equal(all('.ghShots button').length,3);
  A.ok(all('.ghFlow li').length>=4);
  query('.ghWork .tags');
  await click('.ghTour .ghClose');
 }
 A.deepEqual(requests,['covers','spreekorb',...albums],'Ironhack should reuse the loaded gallery');
 state.profile.builds.push({name:'New course project',group:'Ironhack',repo:'',tags:[]});
 await find('New course project');query('.ghUnknown');
 A.equal(all('.ghUnknown a,.ghCover').length,0);
 console.log('Seven GitHub and five Ironhack tours, shared image cache, search, retry and links passed.');
 w.close();
})().catch(err=>{w.close();console.error(err);process.exitCode=1});
