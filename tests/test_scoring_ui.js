/* node tests/test_scoring_ui.js. Invented data only. */
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const Desk=require('../frontend/engine.js'),cases=require('./duplicates.json');
for(const {saved,same,different} of cases){
 const known=fields=>Desk.dedup([{id:'1',...saved}],{...saved,url:'https://board.example/x',...fields});
 for(const fields of same)assert(known(fields),'Should match '+JSON.stringify(fields));
 for(const fields of different)assert(!known(fields),'Should stay separate '+JSON.stringify(fields));
}

const dom=new JSDOM('<div id="component"><div id="career-desk"></div></div>',{runScripts:'outside-only',url:'https://example.test/?view=saved'});
const w=dom.window,d=w.document;
w.structuredClone=structuredClone;w.confirm=()=>true;w.scrollTo=()=>{};w.element=d.querySelector('#component');
const themes=['Operations','Customer experience','AI delivery','Manufacturing','Risk & controls','Business planning'].map(name=>({name}));
const profile={rules:{language:'B1'},head:['Test','','',''],themes,sections:[['section','CORE SKILLS'],['skill','Operations: Lean'],['section','CERTIFICATIONS'],['skill','Quality: Black Belt']]};
const need=(status,label,quote)=>({kind:'x',status,label,quote});
const scores={match:85,fit:55,win:20,recorded:[],checks:[],evidence:[],requirements:[need('met','Lean','Lean needed'),
 need('unclear','8+ years leading people','8 years of leadership'),need('missing','Doctorate','PhD <img src=x>'),need('unread','Not compared','Pricing <img src=x> models')]};
// The same screen with an AI reading.
const read=(status,label,quote,proof='')=>({kind:'reading',status,label,quote,proof});
const mixed={...scores,fit:78,win:42,reading:{at:'2026-12-27 18:05',rules:71,ai:85},requirements:[read('met','SQL','You know SQL <img src=x>','Used SQL <b>daily</b>'),
 read('unclear','5+ years in operations','5+ years in operations','Two years'),read('unclear','Power BI','Power BI'),read('missing','Doctorate <img src=x>','PhD'),read('unread','Teamwork','Team player')]};
const job={id:'a',company:'Sample',title:'Process Lead',location:'Berlin',stage:'new',source:'Manual',date:'',note:'',url:'',description:'Process work. '.repeat(30)};
let state={profile,jobs:[job,{...job,id:'b',company:'Reading'}],trash:[],revision:3},sent,next={fit:80,win:48};
const areas=[{id:'sales',name:'Sales',years:null,shown:false},{id:'process',name:'Process improvement',years:9,shown:true}];
const facts={level:'bachelor',team:60,leading:null,budget:false,languages:['spanish'],tools:['python'],certificates:['KI-Manager (IHK)'],areas,choices:{languages:['french','spanish'],tools:['sql','python']}};
w.server={command:async x=>{
 if(x.action==='load')return {state:structuredClone(state),ratings:{a:scores,b:mixed}};
 if(x.action==='facts')return {facts:structuredClone(facts)};
 if(x.action==='save_facts'){sent=x;return {state:{...structuredClone(state),revision:4},ratings:{a:{...scores,...next}}}}
 if(x.action==='save_skills'){sent=x;state=structuredClone(state);state.profile.sections.splice(1,1,...x.lines.filter(Boolean).map(t=>['skill',t]));return {state:{...structuredClone(state),revision:5},ratings:{a:scores}}}
 throw Error('Unexpected request '+x.action)
}};
const wait=()=>new Promise(r=>setTimeout(r,5));
const el=s=>{const x=d.querySelector(s);assert(x,s+' missing');return x};
const click=async (act,id)=>{el('[data-act="'+act+'"]'+(id?'[data-id="'+id+'"]':'')).click();await wait()};
(async()=>{
 w.eval(['tailoring','engine','interactions','desk'].map(f=>fs.readFileSync('frontend/'+f+'.js','utf8')).join('\n'));
 await wait();await click('go','saved');
 assert.equal(el('.row[data-id="a"] .win b').textContent,'Low');
 await click('select','a');
 const rows=[...d.querySelectorAll('.needs li')].map(x=>x.className);
 assert.deepEqual(rows,['need-missing','need-unclear','need-met','need-unread']);
 assert.match(el('.needs').textContent,/1 must-have the app could not compare.*Pricing/);
 assert.match(el('.need-missing').textContent,/Doctorate.*PhD/);assert(!d.querySelector('.needs img'));
 assert.match(el('.scoreHelp').textContent,/These are rule-based estimates/);assert(!/Read by AI|Proof/.test(el('.needs').textContent));
 await click('back');await click('select','b');
 assert.deepEqual([...d.querySelectorAll('.needs li b')].map(x=>x.textContent),['Not in your profile · Doctorate <img src=x>','Partly in your profile · 5+ years in operations','Please check · Power BI','In your profile · SQL']);
 assert.match(el('.needs').textContent,/Two years.*Then the AI reads the posting again.*1 requirement found.*Used SQL <b>daily<\/b>.*1 more line without points: soft skills and working conditions.*Team player.*Read by AI, line by line, on 27 Dec 2026/);
 assert.match(el('.scoreHelp').textContent,/the written rules give 71 and the AI reading gives 85/);assert(!d.querySelector('.needs img,.needs b b'));
 assert.deepEqual(['match','fit','win'].map(k=>el('.roleScores .'+k).getAttribute('title').split(' · ')[1]),['Rule-based estimate','Written rules and AI reading','Written rules and AI reading']);
 await click('go','backup');
 assert.equal(el('#factTeam').value,'60');assert.equal(el('#fact-process').value,'9');
 el('#factLeading').value='6';el('#fact-sales').value='0';el('[data-tools="sql"]').checked=true;
 await click('saveFacts');
 assert.deepEqual(JSON.parse(JSON.stringify(sent)),{action:'save_facts',expected:3,facts:{leading:6,team:60,level:'bachelor',budget:false,languages:['spanish'],tools:['sql','python'],areas:{sales:0,process:9}}});
 await click('go','saved');assert.equal(el('.row[data-id="a"] .win b').textContent,'High');
 next={fit:70,win:35};await click('go','backup');await click('saveFacts');await click('go','saved');
 assert.equal(el('.row[data-id="a"] .win b').textContent,'Med');assert.match(el('.row[data-id="a"] .win').getAttribute('aria-label'),/^Win Medium/);
 // The skill lines of the CV, without the certificates. What is typed next to them stays.
 await click('go','backup');assert.equal(el('#skillLines').value,'Operations: Lean');el('#factTeam').value='61';
 el('#skillLines').value='Operations: Lean\nData & Tools: SQL <b>and</b> Excel';await click('saveSkills');
 assert.deepEqual(JSON.parse(JSON.stringify(sent)),{action:'save_skills',lines:['Operations: Lean','Data & Tools: SQL <b>and</b> Excel'],expected:4});
 assert.equal(el('#factTeam').value,'61');await click('go','saved');await click('go','backup');
 assert.equal(el('#skillLines').value,'Operations: Lean\nData & Tools: SQL <b>and</b> Excel');assert(!d.querySelector('#cvSkills b'));
 console.log('Scoring UI passed: duplicates, Win levels, must-haves with quotes, lines that were not compared, the AI reading in the same list, safe text, saved facts and skill lines of the CV.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
