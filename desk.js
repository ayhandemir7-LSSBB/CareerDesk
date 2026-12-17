/* Gradio supplies element and server. All posting text must be escaped. */
(async function start(){
const root=element.querySelector('#career-desk');
const q=(sel)=>root.querySelector(sel);
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const stages={new:'New',shortlisted:'Shortlisted',applied:'Applied',interview:'Interview',offer:'Offer',rejected:'Rejected',withdrawn:'Withdrawn',dismissed:'Dismissed'};
const closed=['rejected','withdrawn','dismissed'];
const title={analysis:'Analysis',today:'Today',active:'Applications',new:'New',shortlisted:'Shortlist',drafts:'Drafts',saved:'Saved roles',follow:'Follow-ups',closed:'Archive',all:'All roles',find:'Find jobs',stories:'Portfolio',guide:'How it works',backup:'Your data'};
const paths={analysis:'M3 3v18h18 M8 16v-5 M13 16V4 M18 16V8',log:'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5',mark:'M3 9l9-5 9 5-9 5z M3 14l9 5 9-5',today:'M3 10l9-7 9 7v10h-7v-7h-4v7H3z',saved:'M6 4h12v17l-6-4-6 4z',guide:'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20 M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2 M12 17v.2',arrow:'M4 12h16l-6-6 M20 12l-6 6',next:'M9 5l7 7-7 7',stories:'M4 5h6v6H4z M14 5h6v6h-6z M4 15h6v5H4z M14 15h6v5h-6z',active:'M4 7h16v13H4z M9 7V4h6v3 M4 12h16 M10 12v2h4v-2',new:'M3 5h18v14H3z M3 13h5l2 3h4l2-3h5',shortlisted:'M6 4h12v17l-6-4-6 4z',follow:'M5 6h14v14H5z M9 3v5 M15 3v5 M5 10h14 M9 15l2 2 4-4',closed:'M3 4h18v5H3z M5 9v11h14V9 M10 13h4',all:'M5 6h14 M5 12h14 M5 18h14',find:'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M15 15l6 6',backup:'M5 5h14v15H5z M9 5v6h6V5 M9 20v-5h6v5',add:'M12 5v14 M5 12h14',back:'M19 12H5l6-6 M5 12l6 6',link:'M4 7h7M4 7v13h13v-7 M14 4h6v6 M20 4l-10 10'};
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const btn=(a,t,c='',id='')=>'<button type="button" class="'+c+'" data-act="'+a+'" data-id="'+e(id)+'">'+t+'</button>';
const input=(id,label,v='',hint='',lines=0,type='text')=>'<label>'+e(label)+(lines?'<textarea id="'+id+'" rows="'+lines+'" placeholder="'+e(hint)+'">'+e(v)+'</textarea>':'<input id="'+id+'" type="'+type+'" value="'+e(v)+'" placeholder="'+e(hint)+'">')+'</label>';
const opts=(obj,which)=>Object.entries(obj).map(([v,t])=>'<option value="'+e(v)+'" '+(which===v?'selected':'')+'>'+e(t)+'</option>').join('');
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const when=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
const older=(j)=>j.stage==='applied'&&j.date&&Math.round((Date.parse(today())-Date.parse(j.date))/86400000)>=7;
const due=j=>!closed.includes(j.stage)&&(j.next?j.next<=today():older(j));
const initial=s=>s.replace(/[^\p{L}\p{N} ]/gu,'').split(/ +/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const profileLink=j=>Desk.safe(j.url)?'<a class="button" href="'+e(Desk.safe(j.url))+'" target="_blank" rel="noopener noreferrer">'+icon('link')+' Employer posting</a>':'';
const val=id=>q('#'+id).value.trim();
let ratings={}, state, view='today',collection='iron',origin='', selected='', term='', filter='', hits=[],busy=false, dirty=false, edit=null, draft=null,mode='',tab='cv';
const active=()=>state.jobs.find(j=>j.id===selected);
async function api(action,values={}){
 const res=await server.command({action,...values});
 if(!res||res.error)throw Error(res?.error||'Connection lost. Reload the page and try again.');
 return res;
}
async function save(next){
 const reply=await api('save',{expected:state?state.revision:-1,state:next});
 ratings=reply.ratings||ratings;state={...next,revision:reply.revision};Desk.personalise(state.profile);dirty=false;
}
async function saveJob(job){
 const previous=state.jobs.find(x=>x.id===job.id);
 const changes=[];
 if(previous?.stage!==job.stage)changes.push((previous?stages[previous.stage]+' → ':'')+stages[job.stage]);
 if((previous?.date||'')!==(job.date||''))changes.push(job.date?'Applied on '+when(job.date):'Application date removed');
 if((previous?.method||'')!==(job.method||''))changes.push('Method updated');
 if(changes.length&&(job.date||previous?.date||submitted(job)||closed.includes(job.stage))){
   job={...job,logChanges:[...(previous?.logChanges||[]),{on:today(),summary:changes.join(' · ')}]};
 }
 const list=state.jobs.some(x=>x.id===job.id)?state.jobs.map(x=>x.id===job.id?job:x):[job,...state.jobs];
 await save({...state,jobs:list});
}
function notice(text,error=false){
 const el=q('#notice');if(!el)return;
 el.hidden=false;el.textContent=text;el.className=error?'error':'';
 clearTimeout(notice.timer);notice.timer=setTimeout(()=>{el.hidden=true},error?10000:4500);
}
function download(data,name,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;
 root.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function group(key){
 return state.jobs.filter(j=>key==='all'||(key==='saved'&&['new','shortlisted'].includes(j.stage))||(key==='drafts'&&['new','shortlisted'].includes(j.stage)&&j.draft)||(key==='active'&&['applied','interview','offer'].includes(j.stage))||(key==='closed'&&closed.includes(j.stage))||(key==='follow'&&due(j))||j.stage===key);
}
function rows(){
 const list=group(view).filter(j=>(!term||Desk.norm([j.company,j.title,j.location,j.note].join(' ')).includes(Desk.norm(term)))&&(!filter||j.stage===filter));
 const score=j=>{const a=scoreData(j);return (Number(a.fit)||0)*101+(Number(a.win)||0)};
 return list.sort((a,b)=>['new','shortlisted','saved','drafts'].includes(view)?score(b)-score(a):view==='follow'?reviewDate(a).localeCompare(reviewDate(b)):b.date.localeCompare(a.date)||a.company.localeCompare(b.company));
}
function intro(){
 root.innerHTML='<section class="setup"><div class="brand"><b>CD</b> Career Desk</div><h1>Open your private board</h1><p>Choose your Career Desk private import or a backup. This adds your career profile and applications to this instance.</p><input type="file" id="import" accept=".json,application/json"><br>'+btn('import','Open workspace','primary')+'</section><div id="notice" hidden></div>';
}
const careerDeskCard={"id": "P02", "name": "Career Desk", "group": "Other builds", "role": "Independent build", "year": "2026", "process": "I built a private workspace for finding jobs, comparing requirements with my project history and preparing applications.", "result": "It checks for duplicate roles, generates CV and cover letter PDFs and tracks follow-ups. I review each application before sending it.", "tags": ["Python", "Gradio", "Job matching", "PDF generation", "Workflow design"], "repo": "CareerDesk"};
const projects=()=>(state.profile.builds||[]).map(x=>x.id==='P02'?careerDeskCard:x);
const work=()=>state.profile.cases||[];
const account=()=>state.profile.github||state.profile.head[3]?.match(/github\.com\/([\w-]+)/i)?.[1];
const gh=(repo='')=>account()?'https://github.com/'+encodeURIComponent(account())+(repo?'/'+encodeURIComponent(repo):''):'';
const ext=(url,text,cls='quiet')=>Desk.safe(url)?'<a class="button '+cls+'" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+text+icon('link')+'</a>':'';
const ready=j=>j.description.trim().length>=180;
const submitted=j=>['applied','interview','offer'].includes(j.stage);
const company=j=>j.company.split(' (')[0];
const days=n=>new Date(Date.parse(today())+86400000*n).toISOString().slice(0,10);
const reviewDate=j=>j.next||(j.stage==='applied'&&j.date?new Date(Date.parse(j.date)+7*86400000).toISOString().slice(0,10):'');
const queue=()=>group('follow').sort((a,b)=>reviewDate(a).localeCompare(reviewDate(b)));
const drafts=()=>group('saved').filter(j=>j.draft&&ready(j));
const count=k=>group(k).length;
const here=k=>k===view||(k==='saved'&&['new','shortlisted','drafts'].includes(view))||(k==='active'&&['closed','all'].includes(view));
const nav=(k,number=false)=>btn('go',icon(k)+'<span>'+title[k]+'</span>'+(number?'<small>'+count(k)+'</small>':''),here(k)?'current':'',k);
const goBack=(label)=>btn('back',icon('back')+label,'quiet');
function frame(){
 root.innerHTML='<div class="shell"><aside><div class="brand"><b>'+icon('mark')+'</b>Career Desk</div>'+
 '<nav aria-label="Workspace">'+nav('today')+nav('find')+nav('saved',true)+nav('active',true)+nav('follow',true)+nav('analysis')+'<hr>'+nav('stories')+'</nav>'+
 '<nav class="extras" aria-label="Settings and help">'+nav('guide')+nav('backup')+btn('logout',icon('back')+'Sign out')+'</nav>'+
 '<div class="who"><b>'+e(initial(state.profile.head[0]))+'</b><div>'+e(state.profile.head[0])+'<small>Berlin · Private workspace</small></div></div></aside>'+
 '<main id="canvas" tabindex="-1" aria-label="Career Desk workspace"></main></div><div id="notice" role="status" hidden></div>';
}
function top(sub,action=true){
 const controls=action===true?btn('add',icon('add')+'Add posting','primary'):action||'';
 return '<header><div><h1>'+title[view]+'</h1><p>'+sub+'</p></div>'+controls+'</header>';
}
const art='<svg class="art" viewBox="0 0 310 198" fill="none" aria-hidden="true">'+
 '<g stroke="#78bca6" opacity=".35"><circle cx="170" cy="106" r="95"/><circle cx="170" cy="106" r="82"/><path d="M20 155C70 170 320 75 295 43C275 15 64 59 20 133" stroke-dasharray="4 5"/></g>'+
 '<g transform="rotate(-13 146 99)"><rect x="89" y="33" width="112" height="137" rx="8" fill="#80cbb2" stroke="#193e3b" stroke-width="2"/><path d="M104 56h73M104 67h49" stroke="#225553" stroke-width="3" stroke-linecap="round"/></g>'+
 '<g transform="rotate(8 170 100)"><rect x="115" y="31" width="108" height="142" rx="8" fill="#0b302e" opacity=".45"/><rect x="112" y="24" width="108" height="142" rx="8" fill="#fffbed" stroke="#123f39" stroke-width="2"/><circle cx="139" cy="49" r="10" fill="#93d9bf"/><path d="M159 45h39 M159 53h25" stroke="#225c55" stroke-width="4" stroke-linecap="round"/><path d="M130 75h72M130 85h72M130 95h51M130 117h72M130 127h54M130 137h62" stroke="#99bcb0" stroke-width="4" stroke-linecap="round"/></g>'+
 '<g transform="rotate(34 213 126)"><path d="M206 50h14v108l-7 19-7-19z" fill="#f3bf72" stroke="#153c35" stroke-width="2"/><path d="M206 63h14M206 157h14M211 171h4M213 64v92" stroke="#8f693e" stroke-width="2"/><path d="M207 52h12v10h-12z" fill="#fa9a7d"/></g>'+
 '<path d="M65 45v22M54 56h22M259 114v16m-8-8h16" stroke="#eac38a" stroke-width="2.5" stroke-linecap="round"/><circle cx="87" cy="30" r="3" fill="#8bd6bf"/></svg>';
function home(){
 const first=queue().find(j=>j.stage==='interview'||j.stage==='offer');
 const held=group('saved').filter(j=>!j.next||due(j));
 const job=first||held.find(j=>j.draft&&ready(j))||held.find(j=>j.stage==='shortlisted')||queue()[0]||held[0];
 const writing=job&&!submitted(job)&&job.draft&&ready(job);
 const following=job&&submitted(job)&&due(job);
 const greeting=Number(new Date().toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Europe/Berlin'}));
 const date=new Date(today()+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
 const heading=!job?'Find your next role':writing?'Finish your '+company(job)+' application':following?'Check in on '+company(job):'Review the role at '+company(job);
 const sub=!job?'Search employer sites and job boards with your saved preferences.':writing?'Check that the role is still open, then review your CV and cover letter.':following?'Check your inbox for an update. Record the outcome or set another review date.':ready(job)?'Check the requirements and decide whether to prepare an application.':'Add the job description to check the requirements against your experience.';
 const call=!job?btn('go','Find jobs '+icon('arrow'),'primary','find'):writing?btn('resume','Open drafts '+icon('arrow'),'primary',job.id):btn('select',following?'Review follow-up '+icon('arrow'):'View role '+icon('arrow'),'primary',job.id);
 const task=(id,k,heading,info)=>btn('go','<span class="tile '+k+'">'+icon(k)+'</span><span class="description"><strong>'+heading+'</strong><span>'+e(info)+'</span></span>'+icon('next'),'task',id);
 const follow=queue(),saved=group('saved'),sent=group('active');
 const few=list=>list.slice(0,2).map(company).join(', ')+(list.length>2?' and '+(list.length-2)+' more':'');
 q('#canvas').innerHTML='<div class="home"><header><div><div class="date">'+e(date)+'</div><h1>Good '+(greeting<12?'morning':greeting<18?'afternoon':'evening')+', '+e(state.profile.head[0].split(' ')[0])+'</h1></div>'+btn('add',icon('add')+'Add posting','outline')+'</header>'+
 '<section class="focus"><div class="story"><div class="eyebrow"><i></i>Suggested next step</div><h2>'+e(heading)+'</h2>'+(job?'<div class="jobtitle">'+e(job.title)+'</div>'+scoreStrip(job,true):'')+'<p>'+e(sub)+'</p><div class="actions">'+call+(writing?btn('select','View role','quiet',job.id):'')+'</div></div>'+art+'</section>'+
 '<div class="between label"><h3>Your queue</h3>'+btn('go','View all roles '+icon('arrow'),'quiet','all')+'</div><section class="queue">'+
 task('follow','follow',follow.length===0?'No follow-ups due':follow.length+' follow-up'+(follow.length===1?'':'s')+' due',few(follow)||'Scheduled reviews will appear here.')+
 task('saved','saved',saved.length+' saved role'+(saved.length===1?'':'s'),few(saved)||'Save roles from your search or add a posting.')+
 task('active','active',sent.length+' active application'+(sent.length===1?'':'s'),count('interview')?count('interview')+' in interviews':'Update a stage, record a reply or set a review date.')+'</section><div class="findStrip">'+btn('go',icon('find')+' Find jobs & daily results '+icon('arrow'),'quiet','find')+'</div></div>';
}
function guide(){
 const step=(n,label,desc,action)=>'<div class="step"><b>'+n+'</b><div><h3>'+label+'</h3><p>'+desc+'</p>'+action+'</div></div>';
 q('#canvas').innerHTML=top('Start wherever you are in your job search.',false)+'<section class="guide">'+
 step(1,'Bring in a job','Use Add posting for a link or copied job text. Use Find jobs to search employer feeds and job boards. Choose a focus or start with your profile. Save your preferred filters under Daily search.',btn('add','Add posting','quiet')+btn('go','Find jobs','quiet','find'))+
 step(2,'Decide whether to apply','Choose a saved role. Check the original requirements and any language or location gaps. Shortlist a good fit or dismiss it. The match is a keyword guide.',btn('go','See saved roles','quiet','saved'))+
 step(3,'Prepare your documents','Open the role and choose Prepare application. Review your evidence, edit the CV and letter, then download each PDF. You can also copy a message for outreach.',btn('go','Find a saved draft','quiet','drafts')+btn('go','Explore projects','quiet','stories'))+
 step(4,'Record what happened','Apply on the employer’s site yourself. Set the role to Applied and save the date. Record replies or interviews in Applications. Only your private job summary can be emailed. Employers are never contacted.',btn('go','Track applications','quiet','active')+btn('go','Review your application log','quiet','analysis'))+
 step(5,'Check back','Follow-ups lists applications after seven days or on the date you choose. Check your inbox, then update the stage or schedule another review.',btn('go','See follow-ups','quiet','follow'))+'</section>';
}
function render(){
 frame();
 if(mode==='form')form();
 else if(mode==='draft')materials();
 else if(mode==='role')role();
 else if(view==='today')home();
 else if(view==='analysis')analysis.screen();
 else if(view==='guide')guide();
 else if(view==='find')finder();
 else if(view==='backup')backups();
 else if(view==='stories')portfolio();
 else tracker();
 q('#canvas').focus({preventScroll:true});
 if(window.scrollY>100)root.scrollIntoView?.({block:'start'});
}
function tracker(){
 const hints={active:'Select an application to update its stage or plan a follow-up.',saved:'Open a role to check the fit, shortlist it or prepare documents.',follow:'Check your inbox for a reply before following up. Open a row to update the status or move the review date.'};
 const choices=Object.fromEntries(Object.entries(stages).filter(([k])=>group(view).some(j=>j.stage===k)));
 const tabs=here('saved')?['saved','new','shortlisted','drafts']:here('active')?['active','closed','all']:[];
 const parent=here('saved')?'saved':here('active')?'active':'follow';
 const toggle=tabs.length?'<div class="tabs">'+tabs.map(k=>btn('go',title[k]+' <small>'+count(k)+'</small>',view===k?'chosen':'',k)).join('')+'</div>':'';
 q('#canvas').innerHTML='<header><div><h1>'+title[parent]+'</h1><p>'+hints[parent]+'</p></div>'+btn('add',icon('add')+'Add posting','outline')+'</header>'+toggle+
 '<div class="trackerKey">Scores out of 100 · Open a role to see which scores came from your original board.</div><section class="list"><div class="tools"><input type="search" id="search" aria-label="Search jobs" placeholder="Search company, job title or notes" value="'+e(term)+'">'+(Object.keys(choices).length>1?'<select id="filter" aria-label="Stage"><option value="">All stages</option>'+opts(choices,filter)+'</select>':'')+'</div><div id="rows"></div></section>';
 drawList();
}
function scoreData(j){
 return ratings[j.id]||j.scores||{match:null,fit:j.fit||null,win:j.win||null,recorded:[],checks:[],evidence:[]};
}
function scoreStrip(j,compact=false){
 const s=scoreData(j);
 return '<span class="scoreStrip'+(compact?' compact':'')+'">'+['match','fit','win'].map(k=>{
   const name=k[0].toUpperCase()+k.slice(1),value=s[k],empty=value===null||value===undefined||value==='';
   const note=empty?'More posting detail needed':(s.recorded?.includes(name)?'Recorded on your original board':'Rule-based estimate');
   return '<span class="rating '+k+(empty?' blank':'')+'" title="'+name+' · '+note+'" aria-label="'+name+' '+(empty?'unavailable':e(value)+' out of 100')+' · '+note+'"><span>'+name+'</span><b>'+(empty?'–':e(value))+'</b></span>'
 }).join('')+'</span>';
}
function scoreHelp(j){
 const s=j?scoreData(j):null;
 const source=s?.recorded?.length?'Original board scores · '+e(s.recorded.join(' and '))+'. Other numbers are estimates.':'These are rule-based estimates.';
 const explain=s?.evidence?.length?'<p><b>Skill signals</b> · '+e(s.evidence.join(' · '))+'</p>':'';
 const checks=s?.checks?.length?'<p class="check">'+e(s.checks.join(' · '))+'</p>':'';
 return '<details class="scoreHelp"><summary>How to read the scores</summary><p>All scores are out of 100. A dash means more posting detail is needed. '+source+'</p><p><b>Match</b> measures overlap with your skills. <b>Fit</b> weighs the role, seniority and location. <b>Win</b> estimates your competitive standing for the shortlist. It is not a hiring probability.</p><p>A Fit of 65 or more signals strong alignment. A Win of 55 or more suggests you could be in contention. A hard requirement can cap estimated Win at 25.</p>'+explain+checks+'</details>';
}
function avatar(j){return '<b class="avatar shade'+(j.company.charCodeAt(0)%4)+'">'+e(initial(company(j))||'?')+'</b>'}
function drawList(){
 const list=rows();
 q('#rows').innerHTML=list.map(j=>{
   const dueLabel=due(j)?'Review due':j.draft&&!submitted(j)&&!closed.includes(j.stage)?'Draft saved':'';
   const date=view==='follow'?reviewDate(j):j.date;
   return btn('select',avatar(j)+'<span class="description"><strong>'+e(j.company)+'</strong><span>'+e(j.title)+'</span></span>'+scoreStrip(j,true)+'<span class="status"><span class="badge '+(due(j)?'warn':'')+'">'+e(dueLabel||stages[j.stage])+'</span><small>'+e(date?when(date):dueLabel?stages[j.stage]:'')+'</small></span>'+icon('next'),'row',j.id);
 }).join('')||'<div class="empty"><h3>'+(term||filter?'No matches':view==='follow'?'You’re up to date':view==='drafts'?'No saved drafts yet':view==='shortlisted'?'No shortlisted roles yet':'No roles here yet')+'</h3><p>'+(term||filter?'Try a different search or stage.':view==='follow'?'Scheduled reviews will appear here.':view==='drafts'?'Open a saved role and choose Prepare application.':view==='shortlisted'?'Open a saved role and choose Shortlist.':'Scan your employer boards or add a posting.')+'</p>'+btn('go',here('saved')&&view!=='saved'?'View saved roles':'Find jobs','outline',here('saved')&&view!=='saved'?'saved':'find')+'</div>';
}
const diagrams={
 P02:['#0f5147','#aee8ce','Posting','Match','PDF draft','Review'],
 P01:['#453578','#dbccff','Audio','Beat grid','Song map','Practice'],
 IH04:['#164569','#afdeff','Email','Triage','Draft','Approval'],
 IH03:['#4c3881','#d7c8ff','Request','Search','Rerank','Review'],
 IH02:['#743322','#ffcf9c','Brief','Sources','Draft','Preview'],
 IH01:['#154750','#c7edbf','PDF','Text','Speech','Audio'],
 IH05:['#403f69','#c9deff','Client','Interview','Needs','Advice'],
 SIDE01:['#603451','#ffc9db','GitHub','Summary','Map','n8n file'],
 SIDE02:['#244637','#c5f1ae','Lead','Search','Rerank','Draft']
};
function diagram(c){
 const [ink,light,...steps]=diagrams[c.id]||['#254e57','#c1eceb','Scope','Process','Impact','Skills'];
 const nodes=steps.map((label,i)=>{
   const x=18+158*(i%2),y=18+78*Math.floor(i/2);
   return '<g transform="translate('+x+' '+y+')"><rect width="124" height="48" rx="10" fill="'+(i===3?light:'#fff')+'"/><text x="12" y="29" font-size="12" fill="'+ink+'" opacity=".65">0'+(i+1)+'</text><text x="35" y="29" font-size="14" font-weight="650" fill="'+ink+'">'+e(label)+'</text></g>';
 }).join('');
 const caption=diagrams[c.id]?'Workflow overview':'Interview outline';
 return '<div class="diagram" style="--diagram:'+ink+';--wash:'+light+'"><div>'+caption+'</div><svg viewBox="0 0 318 162" role="img" aria-label="'+e(steps.join(' then '))+'"><g fill="none" stroke="'+light+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M142 42h32m-7-6 7 6-7 6M238 66v7q0 8-8 8H88q-8 0-8 8v5m-6-6 6 6 6-6M142 120h32m-7-6 7 6-7 6"/></g>'+nodes+'</svg></div>';
}
function visualBack(c){
 const tags=(c.tags||[]).slice(0,5);
 return '<div class="caseBack" hidden>'+diagram(c)+'<h4>'+(diagrams[c.id]?'What I built':'Project evidence')+'</h4><p>'+e(c.process)+'</p>'+(c.result?'<p>'+e(c.result)+'</p>':'')+'<div class="tags">'+tags.map(t=>'<span>'+e(t)+'</span>').join('')+'</div></div>';
}
function caseItem(c){
 const tags=c.matched||c.tags;
 return '<article class="case"><div class="eyebrow">'+e(c.role||c.id)+' &nbsp;·&nbsp; '+e(c.year)+'</div><h3>'+e(c.name)+'</h3><div class="caseFront"><p>'+e(c.process)+'</p>'+
 (c.result?'<p class="result">'+e(c.result)+'</p>':'')+
 '<div class="tags">'+tags.slice(0,4).map(t=>'<span>'+e(t)+'</span>').join('')+'</div>'+
 (tags.length>4?'<details><summary>More skills</summary><p>'+e(tags.slice(4).join(' · '))+'</p></details>':'')+
 (c.repo?ext(gh(c.repo),'View repository'):'')+'</div>'+visualBack(c)+
 '<button type="button" class="flip" data-act="flip" aria-expanded="false">'+icon('stories')+'<span>View visual</span></button></article>';
}
function portfolio(){
 if(!projects().length)collection='career';
 const groups=projects().length?{iron:'Ironhack',side:'Other builds',career:'Career projects',github:'GitHub'}:{career:'Career projects'};
 const info={iron:'Bootcamp projects and your contribution to each one.',side:'Personal projects and independent builds.',career:'Use these examples for interview stories and application evidence.',github:'A selection from your profile. Some repositories may require sign-in.'};
 q('#canvas').innerHTML=top('Choose a project to support your next application.',account()?ext(gh(),'GitHub profile','outline'):false)+
 '<div class="tabs" id="portfolioTabs">'+Object.entries(groups).map(([id,t])=>btn('portfolio',t+' <small>'+projectSet(id).length+'</small>',collection===id?'chosen':'',id)).join('')+'</div>'+
 '<div class="between searchBand"><p>'+info[collection]+'</p><input type="search" id="caseSearch" placeholder="Search all projects or skills" aria-label="Search all projects"></div><div class="cases" id="cases"></div>';
 searchCases('');
}
function projectSet(key){
 if(key==='career')return work();
 if(key==='github')return projects().filter(x=>x.repo);
 return projects().filter(x=>x.group===(key==='iron'?'Ironhack':'Other builds'));
}
function searchCases(text){
 const key=Desk.norm(text);
 const list=key?[...projects(),...work()].filter(c=>Desk.norm([c.id,c.name,c.process,c.year,c.group,c.role,c.repo,c.result,...c.tags].join(' ')).includes(key)):projectSet(collection);
 q('#cases').innerHTML=(key?'<p class="summary">'+list.length+' results across all projects</p>':'')+list.map(caseItem).join('')||'<p class="summary">Nothing here yet. Try Career projects.</p>';
}
function role(){
 const j=active(), ahead=submitted(j), done=closed.includes(j.stage);
 const titleText=done?'Archived role':due(j)&&ahead?'Check for a reply':ahead?'Track your next step':!ready(j)?'Complete the posting':j.draft?'Continue your draft':'Check the match';
 const note=done?'Update the stage below if you want to reopen this role.':due(j)&&ahead?'Check your inbox, then record the outcome below. If you’re still waiting, move the review date.':ahead?(reviewDate(j)?'Next review on '+when(reviewDate(j))+'. Record a reply or reschedule below.':'Choose your next review date or update the stage below.'):!ready(j)?'Paste the full description to check requirements and prepare documents.':j.draft?'Verify the role is open, then review and download your documents.':'Read the original requirements and check the suggested evidence before drafting.';
 const write=ready(j)?btn('draft',j.draft?'Open drafts':'Prepare application','primary'):btn('edit','Add description','primary');
 const stageActions=done?'':ahead?(due(j)?btn('later','Review in 7 days','outline'):''):write+(j.stage==='new'?btn('shortlist','Shortlist','outline'):'');
 const career='<details class="fold" '+(!ahead&&!done&&ready(j)&&!j.draft?'open':'')+'><summary>Match &amp; project evidence</summary>'+match(j)+'</details>';
 const tracking='<details class="fold" '+(ahead||done?'open':'')+'><summary>'+(done?'Update status':ahead?'Status &amp; notes':'Record application or change stage')+'</summary><div class="fields"><label>Stage<select id="stage">'+opts(stages,j.stage)+'</select></label>'+input('date','Applied on',j.date,'',0,'date')+analysis.details(j)+input('next','Next review',j.next,'',0,'date')+'</div>'+input('note','Notes',j.note,'Contact, next action or interview notes',3)+'<p class="hint">Only choose Applied after submitting on the employer’s website.</p>'+btn('track','Save tracking','primary')+'</details>';
 q('#canvas').innerHTML='<div class="editor" id="detail">'+goBack('Back to '+title[view])+
 '<div class="between roleHeading"><div class="company">'+avatar(j)+'<strong>'+e(j.company)+'</strong><span class="badge">'+stages[j.stage]+'</span></div>'+btn('edit','Edit posting','quiet')+'</div><h2>'+e(j.title)+'</h2><p>'+e(j.location||'Location unconfirmed')+' · '+e(j.source)+(j.date?' · Applied '+when(j.date):'')+'</p>'+
 '<div class="roleScores">'+scoreStrip(j)+scoreHelp(j)+'</div><section class="next"><h3>'+titleText+'</h3><p>'+note+'</p><div class="actions">'+stageActions+profileLink(j)+'</div></section>'+
 (ahead||done?tracking+career:career+tracking)+
 (j.description?'<details class="fold"><summary>'+e(j.source==='Archived summary'?'Saved summary':'Job description')+'</summary><p class="posting">'+e(j.description)+'</p></details>':'')+
 ((ahead||done)&&ready(j)?'<details class="fold"><summary>Application materials</summary>'+write+'</details>':'')+'</div>';
}
function match(j){
 const a=Desk.assess(j),full=ready(j);
 const label=full?(submitted(j)||closed.includes(j.stage)?'Keyword review':a.verdict):'Title only';
 const related=j.id?Desk.stories(j,state.profile):[];
 const evidence=a.evidence.slice(0,3).map(t=>'<div class="evidence"><strong>'+e(t.name)+'</strong><span>'+e(t.terms.slice(0,4).join(' · '))+'</span></div>').join('');
 return '<div class="section"><div class="between"><h3>Role match</h3><span class="badge '+(a.issues.length?'warn':'')+'">'+label+'</span></div>'+(!full?'<p>Add the full posting to check requirements and prepare documents.</p>':'')+evidence+
 [...a.issues,...a.checks.filter(t=>!t.startsWith('Add the full'))].map(t=>'<p class="check">'+e(t)+'</p>').join('')+
 (full?'<details><summary>Evidence to use</summary>'+a.evidence.slice(0,2).map(t=>'<p>'+e(t.fact)+'</p>').join('')+'<p>Keyword-based review. Check the original requirements and confirm the role is open.</p></details>':'')+
 (related.length?'<details><summary>Relevant portfolio projects · '+related.length+'</summary>'+related.map(caseItem).join('')+'</details>':'')+
 (j.fit||j.win?'<p class="muted">Original board scores &nbsp; '+(j.fit?'Fit '+e(j.fit):'')+(j.win?' &nbsp; Win '+e(j.win):'')+'</p>':'')+'</div>';
}
function form(){
 q('#canvas').innerHTML='<div class="editor">'+goBack(origin==='role'?'Back to role':'Back to '+title[view])+'<h1>'+(edit.id?'Edit posting':'Add posting')+'</h1><p>Paste a Greenhouse, Lever, Ashby or SmartRecruiters link and choose Fill from link. For other sites, paste the title and description.</p><section>'+
 '<div class="inline">'+input('url','Employer link',edit.url,'https://…')+btn('fetch','Fill from link')+'</div><div class="fields">'+input('company','Company',edit.company)+input('location','Location',edit.location,'Berlin or remote')+'</div>'+input('role','Job title',edit.title)+input('description','Job description',edit.description,'Paste the full role, responsibilities and requirements here.',11)+
 '<div class="actions">'+btn('post','Save & review','primary')+btn('back','Cancel')+'</div><div id="dup"></div></section></div>';
}
let finderState, searchFilters, searchKind='daily', onlyNew=false, maxResults=12, sortMode='fit', pollTimer, filterOpen=false, scheduleOpen=false;
const copyFilters=x=>JSON.parse(JSON.stringify(x));
const chips=(field,items,chosen)=>'<div class="pills">'+items.map(x=>'<button type="button" class="pill" data-act="toggleChoice" data-field="'+field+'" data-id="'+e(x)+'" aria-pressed="'+chosen.includes(x)+'">'+e(x)+'</button>').join('')+'</div>';
const finderActive=()=>view==='find'&&!mode&&!!q('#canvas');
function boardLinks(){
 const f=searchFilters;
 const terms={'Process excellence':'process excellence','AI transformation':'AI transformation','Strategy & operations':'strategy operations','Customer experience':'customer experience','Transformation & change':'transformation','Program management':'program manager','Quality & risk':'quality manager'};
 const values=f.keywords.split(',').map(s=>s.trim()).filter(Boolean);
 const picks=values.length?values:f.focus.map(s=>terms[s]||s);
 const choices=picks.length?picks:['operations'];
 const options=choices.map(x=>'<option>'+e(x)+'</option>').join('');
 return '<div class="webrow"><div><strong>Search other sites</strong><small>These open separately. Their listings are outside the automatic scan.</small></div><select aria-label="Keyword for external sites" id="webterm">'+options+'</select></div><div class="outside" id="outside"></div>';
}
function externalLinks(){
 if(!q('#outside'))return;
 const f=searchFilters, city=f.places.includes('Berlin area')?'Berlin':'Germany';
 const position=[val('webterm'),f.titles.length===1?f.titles[0]:'',f.companies.length===1?f.companies[0]:'', f.places.length===1&&f.places[0]==='Remote in Europe'?'remote':''].filter(Boolean).join(' ');
 const enc=encodeURIComponent,term=enc(position),area=enc(city),path=enc(position.toLowerCase().replace(/\s+/g,'-'));
 const links={'LinkedIn':'https://www.linkedin.com/jobs/search/?keywords='+term+'&location='+area+(city==='Berlin'?'%2C%20Germany':'')+'&f_TPR=r604800',
 'Stepstone':'https://www.stepstone.de/jobs/'+path+'/in-'+(city==='Berlin'?'berlin':'deutschland'),
 'Glassdoor':'https://www.glassdoor.de/Job/jobs.htm?sc.keyword='+term+'&locT='+(city==='Berlin'?'C&locId=2622109':'N&locId=96'),
 'Indeed':'https://de.indeed.com/jobs?q='+term+'&l='+area+'&fromage=7',
 'Agentur für Arbeit':'https://www.arbeitsagentur.de/jobsuche/suche?angebotsart=1&was='+term+'&wo='+area,
 'Berlin Startup Jobs':'https://berlinstartupjobs.com/?s='+term,
 'Company sites':'https://www.google.com/search?q='+enc('"'+position+'" '+city+' (inurl:careers OR inurl:jobs) -site:linkedin.com -site:glassdoor.com -site:stepstone.de')};
 q('#outside').innerHTML=Object.entries(links).map(([label,url])=>ext(url,label)).join('');
}
function emailControls(){
 const m=finderState.mail;
 if(!m.supported)return '<p>Connect email from the hosted Career Desk. This local copy only runs while it is open.</p>';
 return '<div class="mailPanel"><strong>Daily email</strong><p>'+(m.connected?'Connected to Google. '+(m.delivered?'Last sent on '+when(m.delivered)+'.':'Delivery is pending.'):'Google sends the summary to your own address. Career Desk has no inbox access.')+'</p>'+
 (m.connected?'':('<details id="connectSteps" '+(m.active?'open':'')+'><summary>Connect Google</summary><p>Copy your private setup script. Open a new Google Apps Script project, replace the sample with the script, save it and run <b>install</b> once. Approve sending to yourself, connecting to this app and scheduling the delivery check. Keep the script private.</p><div class="actions">'+btn('copyMail',m.active?'Copy replacement script':'Copy private script','outline')+ext('https://script.google.com/home/projects/create','New Google script')+btn('checkMail','Check connection','quiet')+'</div><p role="status" id="mailHint"></p></details>'))+
 (m.connected&&m.delivered===today()&&finderState.prefs.enabled?'<div class="actions">'+(m.copySent===today()?'<p>Scored copy sent today.</p>':m.copyRequested===today()?'<p>Scored copy queued for the next email check.</p>':btn('copyDigest','Email today’s scored results again','outline'))+'</div>':'')+
 (m.active?btn('stopMail','Disconnect email','quiet'):'')+'</div>';
}
function schedulePanel(){
 const p=finderState.prefs,m=finderState.mail;
 const title=p.enabled?'Daily at '+p.time+' · Berlin time':'Daily search is off';
 return '<details id="scheduleBox" class="scheduleBox" '+(scheduleOpen?'open':'')+'><summary>'+e(title)+'<span>'+(p.enabled?(m.connected?'Email on':'Email setup'):'Settings')+'</span></summary>'+
 '<div class="scheduleBody"><div class="fields"><label>Daily search<select id="autoScan">'+opts({yes:'On',no:'Off'},p.enabled?'yes':'no')+'</select></label>'+input('scanTime','Berlin time',p.time,'',0,'time')+'</div>'+
 '<p>Daily searches use the filters you save here. Searching now leaves that schedule unchanged. New roles are compared with earlier daily results.</p>'+
 '<div class="actions">'+btn('scheduleSave','Save current filters & time','primary')+btn('restoreDaily','Use saved filters','quiet')+'</div>'+emailControls()+'</div></details>';
}
function rememberFilters(){
 if(!searchFilters||!q('#words'))return;
 searchFilters.keywords=val('words');
 searchFilters.excludeJunior=q('#hideJunior').checked;
}
function drawSearch(){
 if(!finderActive())return;
 const info=finderState, f=searchFilters, c=info.catalog, n=f.companies.length,showOther=q('.otherBox')?.open;
 const companyChoices=c.companies.filter(x=>!f.companies.includes(x));
 const names=companyChoices.map(x=>'<option value="'+e(x)+'">'+e(x)+'</option>').join('');
 const custom=f.companies.length+f.titles.length+Number(!!f.keywords);
 const panel='<section id="filters"><div class="between"><strong>What kind of work?</strong>'+btn('resetSearch','Reset to my profile','quiet')+'</div>'+
 chips('focus',c.focus,f.focus)+'<div class="hintline">'+(f.focus.length?'Matches any selected area. '+btn('clearAreas','Clear areas','quiet'):'All areas included. Choose one to narrow the results.')+'</div>'+
 '<div class="scopeRow"><strong>Where?</strong>'+chips('places',c.places,f.places)+'</div>'+
 '<details class="narrow" '+(filterOpen?'open':'')+'><summary>Titles, companies & keywords'+(custom?' · '+custom+' active':'')+'</summary>'+
 '<strong>Job titles</strong>'+chips('titles',c.titles,f.titles)+'<div class="hintline">Leave titles off to include all titles. The three improvement labels also check available descriptions for relevant roles.</div>'+
 '<div class="fields"><label>Company<select id="companyChoice"><option value="">'+(n?'Add another company':'All companies')+'</option>'+names+'</select></label>'+
 input('words','Title or company contains',f.keywords,'e.g. automation, lean, Google')+'</div>'+chips('companies',f.companies,f.companies)+
 '<p>Use commas for alternatives. Clear the role areas for a keyword-only search.</p><label class="tick"><input type="checkbox" id="hideJunior" '+(f.excludeJunior?'checked':'')+'>Hide internships, student and junior roles</label></details>'+
 '<div class="searchActions">'+btn('scan',icon('find')+(info.running?' Searching…':' Search now'),'primary')+
 '<span>'+(n||c.companies.length)+' employer'+(n===1?'':'s')+' + '+c.boards.length+' job boards</span></div>'+schedulePanel()+'</section>';
 q('#canvas').innerHTML='<div class="jobSearch">'+top('Start with your profile or select the areas you want to explore.',btn('add',icon('add')+'Add posting','outline'))+panel+
 '<details class="otherBox"><summary>Also search LinkedIn, Stepstone, Glassdoor &amp; more</summary><div class="otherSites">'+boardLinks()+'</div></details><div id="progress" role="status"></div><div id="report"></div></div>';
 q('#words').maxLength=180;if(showOther)q('.otherBox').open=true;
 externalLinks(); progress(); drawReport();
}
function progress(){
 const area=q('#progress');if(!area)return;
 const r=finderState.running;
 q('[data-act="scan"]').disabled=!!r;
 area.innerHTML=r?'<div class="progress"><strong>Checking '+(r.kind==='daily'?'your daily search':'job sources')+' · '+r.done+' of '+(r.total||'…')+'</strong><progress value="'+r.done+'" max="'+(r.total||1)+'"></progress>You can keep working while this runs.</div>':finderState.error?'<p class="check">'+e(finderState.error)+'</p>':'';
}
function drawReport(){
 const box=q('#report');if(!box)return;
 const info=finderState, r=info.report;
 if(!r){
   box.innerHTML=info.running?'':'<div class="starter"><h3>Ready to search</h3><p>Choose Search now to check employer sites, Arbeitnow, Berlin Startup Jobs and Remotive. Save the roles worth pursuing.</p></div>';return;
 }
 const skipped=r.sources.filter(s=>['failed','partial'].includes(s.status));
 const available=hits.filter(j=>!Desk.dedup(state.jobs,j)),newCount=available.filter(j=>j.new).length;
 const shown=onlyNew?available.filter(j=>j.new):available.slice();
 if(['match','fit','win'].includes(sortMode))shown.sort((a,b)=>(scoreData(b)[sortMode]??-1)-(scoreData(a)[sortMode]??-1));
 if(sortMode==='recent') shown.sort((a,b)=>(b.published||'').localeCompare(a.published||''));
 const stamp=when(r.at.slice(0,10))+' · '+r.at.slice(11);
 const source=(s)=>'<div><span>'+e(s.name)+(s.via==='Job board'?'':' · '+e(s.via))+'</span><span>'+({failed:'Unavailable',partial:'Partial · ',cached:'Cached · ',ok:''}[s.status]||'')+(s.status==='failed'?'':s.hits+' / '+s.count)+'</span></div>';
 const list=shown.slice(0,maxResults).map(j=>{
   const a=Desk.assess(j);
   const posted=j.published?'Posted '+when(j.published):j.updated?'Updated '+when(j.updated):'First seen '+when(j.first);
   const warning=a.issues[0]||j.scores?.checks?.[0]||a.checks.find(x=>x.startsWith('Check whether'));
   return '<article class="listing"><div class="company">'+avatar(j)+'<strong>'+e(j.company)+'</strong>'+(j.new?'<span class="fresh">New</span>':'')+'</div>'+
   '<h3>'+e(j.title)+'</h3><p>'+e(j.location)+' · '+e(j.source)+' · '+e(posted)+'</p>'+scoreStrip(j)+
   '<div class="reasons">'+j.tags.map(t=>'<span>'+e(t)+'</span>').join('')+'</div>'+
   (warning?'<p class="check">'+e(warning)+'</p>':'')+
   '<div class="actions">'+btn('keep',icon('saved')+'Save role','outline',hits.indexOf(j))+ext(j.url,'Open posting')+'</div>'+
   '<details><summary>Why it matches</summary>'+match(j)+'</details>'+
   (j.description?'<details><summary>Read job description</summary><p class="posting">'+e(j.description)+'</p></details>':'<small>Open the posting to check the full requirements.</small>')+'</article>';
 }).join('');
 const changed=['focus','titles','places','companies','keywords','excludeJunior'].some(k=>JSON.stringify(searchFilters[k])!==JSON.stringify(r.filters[k]));
 const using=[...r.filters.places,...r.filters.focus,...r.filters.titles,...r.filters.companies,r.filters.keywords].filter(Boolean).join(' · ');
 box.innerHTML='<div class="between reportHeading"><h2>'+(r.kind==='daily'?'Daily results':'Search results')+'</h2>'+
 (info.manualAvailable&&info.dailyAvailable?btn('switchReport',r.kind==='daily'?'View manual search':'View daily results','quiet',r.kind==='daily'?'manual':'daily'):'')+'</div>'+
 '<div id="scanInfo"><span>'+stamp+' · '+Number(r.checked).toLocaleString('en-GB')+' jobs checked · '+(r.sources.length-skipped.length)+' of '+r.sources.length+' sources complete</span>'+
 '<details><summary>Search details'+(skipped.length?' · '+skipped.length+' incomplete':'')+'</summary><p>'+e(using)+'</p><p>'+r.duplicates+' saved or duplicate listings removed. Counts show matches before deduplication / jobs checked.</p><div class="sourceList">'+[...skipped,...r.sources.filter(s=>!skipped.includes(s))].map(source).join('')+'</div></details></div>'+
 (changed?'<p class="check">These results use different filters. Choose Search now to apply your changes.</p>':'')+
 '<div class="between resultBar"><div class="pills">'+btn('allResults','All '+available.length,onlyNew?'pill':'pill chosen')+btn('newResults','New '+newCount,onlyNew?'pill chosen':'pill')+'</div>'+
 '<select aria-label="Sort results" id="sortJobs">'+opts({fit:'Highest Fit',win:'Highest Win',match:'Highest Match',recent:'Newest posting'},sortMode)+'</select></div>'+
 scoreHelp(null)+(!r.baseline?'<p class="firstSearch">First search. New means first seen here, regardless of posting date.</p>':'')+
 (list||'<div class="starter"><h3>'+(!r.checked?'No listings could be checked':onlyNew?'No new roles this time':'No unsaved matches')+'</h3><p>'+(!r.checked?'Check the sources above and try again later.':onlyNew?'Choose All to review previous matches.':'Try more locations, clear title filters or search the sites below.')+'</p></div>')+
 (shown.length>maxResults?btn('moreResults','Show more roles','outline'):'');
}
function trackSearch(){
 clearTimeout(pollTimer);
 if(!finderState?.running||!finderActive())return;
 pollTimer=setTimeout(async()=>{
   if(!finderActive())return;
   try{
    const reply=await api('search_status',{full:false});
    if(!finderActive())return;
    if(reply.running){Object.assign(finderState,reply);progress();trackSearch()}
    else {rememberFilters();await finder(true)}
   }catch(err){notice('Search continues in the background. Reopen Find jobs to refresh.',true)}
 },2000);
}
async function finder(keep=false){
 clearTimeout(pollTimer);
 if(!keep)q('#canvas').innerHTML='<p role="status">Opening your job search…</p>';
 try{
   const info=await api('search_status',{kind:searchKind});
   if(!finderActive())return;
   finderState=info;
   hits=info.report?.jobs||[];
   if(!searchFilters)searchFilters=copyFilters(info.prefs.filters);
   if(!keep&&info.running)searchKind=info.running.kind;
   if(keep){filterOpen=!!q('.narrow')?.open;scheduleOpen=!!q('#scheduleBox')?.open}
   drawSearch();trackSearch();
 }catch(err){if(finderActive())q('#canvas').innerHTML='<p>'+e(err.message)+'</p>'+btn('go','Try again','primary','find')}
}
async function searchAction(a,id){
 rememberFilters();
 filterOpen=q('.narrow')?.open;scheduleOpen=q('#scheduleBox')?.open;
 if(a==='clearAreas'){searchFilters.focus=[];return drawSearch()}
 if(a==='resetSearch'||a==='restoreDaily'){
   searchFilters=copyFilters(a==='resetSearch'?finderState.catalog.default:finderState.prefs.filters);
   filterOpen=false;return drawSearch();
 }
 if(a==='scan'){
   await api('search_now',{filters:searchFilters});searchKind='manual';onlyNew=false;maxResults=12;
   scheduleOpen=false;filterOpen=false;return finder();
 }
 if(a==='switchReport'){searchKind=id;onlyNew=false;maxResults=12;return finder()}
 if(a==='moreResults'){maxResults+=12;return drawReport()}
 if(a==='allResults'||a==='newResults'){onlyNew=a==='newResults';maxResults=12;return drawReport()}
 if(a==='scheduleSave'){
   const reply=await api('search_settings',{filters:searchFilters,enabled:val('autoScan')==='yes',time:val('scanTime')});
   Object.assign(finderState,reply);drawSearch();return notice(reply.prefs.enabled?'Daily search saved for '+reply.prefs.time+' Berlin time.':'Daily search paused.');
 }
 if(a==='copyMail'){
   if(finderState.mail.active&&!confirm('Replace the private connection? The previous script will stop working.'))return;
   const content=api('connect_mail').then(r=>r.script);
   try{
    if(window.ClipboardItem&&navigator.clipboard.write)await navigator.clipboard.write([new ClipboardItem({'text/plain':content.then(s=>new Blob([s],{type:'text/plain'}))})]);
    else await navigator.clipboard.writeText(await content);
   }catch(err){await content;return notice('Allow clipboard access for this site and try again.',true)}
   finderState.mail.active=true;
   q('#mailHint').textContent='Copied. Paste only into your own private Google script. Run install once, then check the connection.';return;
 }
 if(a==='copyDigest'){await api('copy_digest');return finder(true)}
 if(a==='checkMail')return finder(true);
 if(a==='stopMail'&&confirm('Stop email delivery? Your daily results will remain here.')){
   await api('stop_mail');return finder(true);
 }
 if(a==='keep'){
   const j={...newJob(),...hits[Number(id)],id:crypto.randomUUID()};delete j.scores;
   if(Desk.dedup(state.jobs,j)){drawReport();return notice('This role is already on your board.')}
   await saveJob(j);drawReport();return notice('Saved. Open Saved roles to review the job.');
 }
}

function backups(){
 q('#canvas').innerHTML=top('Keep a personal copy of your workspace.',false)+'<section><h2>'+state.jobs.length+' records</h2><p>Download your career profile, job history, notes and saved drafts in one private JSON file. Use it to initialise an empty installation.</p>'+btn('backup','Download backup','primary')+'</section><section><h3>Privacy</h3><p>Searches request public job listings. Daily searches and delivery settings stay on this installation, separate from your backup. Google can deliver the daily summary without reading your inbox. Drafts are prepared from your profile using local rules. Nothing is submitted to employers.</p><p>Keep your backup private and out of GitHub.</p></section>';
}
function capture(){
 if(tab==='cv'){draft.tag=val('tag');draft.intro=val('intro');draft.bullets=draft.bullets.map((_,i)=>val('b'+i))}
 else draft[tab]=val(tab);
}
function materials(){
 const j=active();
 const focus=Object.fromEntries(Desk.themes.map(t=>[t.name,t.name]));
 const tabs={cv:'CV',letter:'Cover letter',contact:'Outreach'};
 q('#canvas').innerHTML='<div class="editor">'+goBack('Back to role')+'<h1>Application drafts</h1><p>'+e(j.company)+' · '+e(j.title)+'</p><section class="draftPanel"><details class="regenerate"><summary>Change evidence focus · ' +e(draft.focus)+'</summary><p>Rebuilding replaces all three drafts. Save any edits you want to keep first.</p><div class="inline"><label>Evidence focus<select id="focus">'+opts(focus,draft.focus)+'</select></label>'+btn('regenerate','Rebuild drafts')+'</div></details><div class="tabs">'+Object.entries(tabs).map(([id,t])=>btn('tab',t,id===tab?'chosen':'',id)).join('')+'</div>'+
 (tab==='cv'?input('tag','Headline',draft.tag)+input('intro','Executive summary',draft.intro,'',4)+draft.bullets.map((t,i)=>input('b'+i,'Highlight '+(i+1),t,'',3)).join('')+'<details><summary>Review remaining CV sections</summary>'+Desk.pages(j,state.profile,draft).cv.slice(10).map(r=>r.kind==='page'?'<hr>':'<p class="'+(r.kind==='section'?'eyebrow':'')+'">'+e(r.text)+'</p>').join('')+'</details>':input(tab,tabs[tab],draft[tab],'',tab==='letter'?18:10))+
 '<p>'+(tab==='contact'?'Personalise the message before sending it yourself.':'Check the facts before downloading. After you apply, return to the role and set its stage to Applied.')+'</p><div class="actions draftActions">'+btn('saveDraft','Save drafts','outline')+(tab==='contact'?btn('copy','Copy message','primary'):btn('pdf','Download '+(tab==='cv'?'CV':'letter')+' PDF','primary'))+'</div></section><details><summary>Original posting</summary><p class="posting">'+e(j.description)+'</p></details></div>';
}
function openJob(j){
 view=closed.includes(j.stage)?'closed':['new','shortlisted'].includes(j.stage)?'saved':'active';
 selected=j.id;mode='role';filter='';term='';dirty=false;render();
}
function newJob(){return {id:'',company:'',title:'',location:'',description:'',url:'',date:'',stage:'new',source:'Manual',note:'',fit:'',win:''}}
function allow(){return !dirty||confirm('Leave without saving these changes?')}
// Application reporting is a view over the tracker. Nothing is counted from
// discovery results, drafts, saved roles, reminders or estimated scores.
const analysis = (()=>{
 const outcomes={applied:'Applied',interview:'Interview',offer:'Offer',rejected:'Rejected',withdrawn:'Withdrawn'};
 const methods={'':'Not recorded',online:'Online',email:'Email',post:'Post',person:'In person',phone:'Phone',other:'Other'};
 const groups={'':'All statuses',open:'Open applications',...outcomes,closed:'Closed applications'};
 const periods={all:'All time',month:'This month',previous:'Last month',recent:'Last 90 days',custom:'Custom dates'};
 const initial=()=>({period:'all',from:'',to:'',stage:'',text:'',part:null,limit:12,review:false});
 let f=initial(),editing=null,preview=false;
 const dateOK=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s&&s<=today();
 const reportable=j=>dateOK(j.date)&&j.company.trim()&&j.title.trim();
 const match=j=>Desk.norm(j.company+' '+j.title+' '+j.location).includes(Desk.norm(f.text));
 const applicable=()=>state.jobs.filter(j=>Object.hasOwn(outcomes,j.stage));
 const details=(j)=>'<label>Application method<select id="method">'+opts(methods,j.method||'')+'</select></label>';
 const day=n=>new Date(n).toISOString().slice(0,10);
 const time=s=>Date.parse(s+'T00:00:00Z'),unit=86400000;
 const short=s=>new Date(time(s)).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
 const monthStart=(s,n)=>{const t=new Date(time(s));t.setUTCDate(1);t.setUTCMonth(t.getUTCMonth()+n);return day(t)};
 const inside=(j,r)=>j.date>=r.start&&j.date<=r.end;
 function bounds(rows){
  const t=today(),first=t.slice(0,8)+'01';
  if(f.period==='month')return {start:first,end:t};
  if(f.period==='previous')return {start:monthStart(t,-1),end:day(time(first)-unit)};
  if(f.period==='recent')return {start:days(-89),end:t};
  if(f.period==='custom')return {start:f.from,end:f.to};
  return {start:rows.map(j=>j.date).sort()[0]||first,end:t};
 }
 function model(){
  const all=applicable(),valid=all.filter(reportable),missing=all.filter(j=>!reportable(j));
  const period=bounds(valid);
  const invalid=!dateOK(period.start)||!dateOK(period.end)||period.start>period.end;
  const dated=invalid?[]:valid.filter(j=>inside(j,period));
  const base=(f.review?missing:dated).filter(match);
  const filtered=base.filter(j=>!f.stage||(f.stage==='open'?submitted(j):f.stage==='closed'?closed.includes(j.stage):j.stage===f.stage));
  const range=f.part||period;
  const rows=filtered.filter(j=>f.review||inside(j,range)).sort((a,b)=>b.date.localeCompare(a.date)||a.company.localeCompare(b.company));
  return {period,range,invalid,missing,base,filtered,rows};
 }
 const labelRange=r=>when(r.start)+' – '+when(r.end);
 function buckets(period,rows){
  const {start,end}=period,span=1+(time(end)-time(start))/unit;
  const kind=span<=10?'Day':span<=92?'Week':span<=365?'Month':span<=1095?'Quarter':'Year';
  let cursor=start,result=[];
  while(cursor<=end){
   const t=new Date(time(cursor)),year=t.getUTCFullYear(),m=t.getUTCMonth();
   let stop,caption;
   if(kind==='Day'||kind==='Week'){
    const left=kind==='Day'?0:(7-t.getUTCDay())%7;
    stop=day(time(cursor)+unit*left);caption=short(cursor);
   }else{
    const months=kind==='Month'?1:kind==='Quarter'?3:12;
    stop=day(Date.UTC(year,m+months-m%months,0));
    caption=kind==='Month'?t.toLocaleString('en-GB',{month:'short',timeZone:'UTC'}):kind==='Quarter'?'Q'+(1+Math.floor(m/3))+' '+String(year).slice(-2):String(year);
   }
   const part={start:cursor,end:stop>end?end:stop};
   result.push({...part,caption,count:rows.filter(j=>inside(j,part)).length});
   cursor=day(time(part.end)+unit);
  }
  return {kind,result};
 }
 function charts(m){
  const {kind,result}=buckets(m.period,m.filtered);
  const max=Math.max(1,...result.map(b=>b.count));
  const bars=result.map(b=>{
   const name=labelRange(b)+' · '+b.count+' applications';
   return '<button type="button" class="anBar" data-act="anBar" data-id="'+b.start+'|'+b.end+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(f.part?.start===b.start)+'"><span class="anPlot"><b>'+b.count+'</b><i style="height:'+Math.max(1,Math.round(92*b.count/max))+'px"></i></span><small>'+b.caption+'</small></button>';
  }).join('');
  const totals=m.base.filter(j=>!f.part||inside(j,f.part));
  const n=totals.length,open=totals.filter(submitted).length,companies=new Set(totals.map(j=>j.company.trim().toLowerCase())).size;
  const stats=[['','Submitted',n,'Dated applications'],['open','Open',open,'Applied, interview or offer'],['closed','Closed',n-open,'Rejected or withdrawn']];
  const kpis=stats.map(([k,label,value,hint])=>'<button type="button" class="anKpi" data-act="anStatus" data-id="'+k+'" aria-pressed="'+(k===f.stage)+'"><span>'+label+'</span><b>'+value+'</b><small>'+hint+'</small></button>').join('');
  const mix=Object.entries(outcomes).map(([k,label])=>{
   const count=totals.filter(j=>j.stage===k).length;
   return '<button type="button" class="anSegment an-'+k+'" data-act="anStatus" data-id="'+k+'" aria-pressed="'+(k===f.stage)+'"><span>'+label+'</span><i><em style="width:'+(n?count*100/n:0)+'%"></em></i><b>'+count+'</b></button>';
  }).join('');
  return '<div class="anStats">'+kpis+'<div class="anKpi"><span>Employers</span><b>'+companies+'</b><small>Distinct company names</small></div></div>'+
   '<div class="anCharts"><section><div class="between"><h3>Applications over time</h3><small>By '+kind.toLowerCase()+'</small></div><div class="anScroll"><div class="anTrend" style="min-width:'+result.length*44+'px">'+bars+'</div></div><p>Choose a bar to see its applications.</p></section>'+
   '<section><h3>Current status</h3><div class="anMix">'+mix+'</div></section></div>';
 }
 function row(j){
  return '<button type="button" class="anRow" data-act="anEdit" data-id="'+e(j.id)+'"><span class="anWhen">'+(dateOK(j.date)?when(j.date):'Check date')+'</span><span class="anJob"><b>'+e(j.company)+'</b><small>'+e(j.title)+'</small></span><span class="anMethod">'+e(methods[j.method||''])+'</span><span class="anTag an-'+j.stage+'">'+outcomes[j.stage]+'</span>'+icon('next')+'</button>';
 }
 function draw(){
  const m=model();
  const topButton=q('.anControls button[data-act="anPreview"]');
  if(topButton)topButton.hidden=!!(m.invalid||f.review||!m.rows.length);
  const noticeText=m.missing.length+' application'+(m.missing.length===1?' needs':'s need')+' review';
  const warning=m.missing.length?'<div class="anReview"><span><b>'+noticeText+'</b> · Excluded from reports until the date, employer and role are complete.</span>'+btn('anReview',f.review?'Back to report':'Review records','quiet')+'</div>':'';
  if(m.invalid&&!f.review){q('#anBody').innerHTML='<p role="alert">Choose a valid date range ending today or earlier.</p>';return}
  const action=m.rows.length&&!f.review?btn('anPreview',icon('log')+'Review export · '+m.rows.length,'primary'):'';
  const extra=f.part?btn('anBar','Clear '+labelRange(f.part)+' ×','quiet'):'';
  const n=m.rows.length;
  const rows=n?'<div class="anRow anColumns"><span>Applied on</span><span>Employer &amp; role</span><span>Method</span><span>Status</span></div>'+m.rows.slice(0,f.limit).map(row).join(''):'<div class="anBlank"><h3>No matching applications</h3><p>Try a different period or clear the filters.</p>'+btn('anReset','Show all applications')+'</div>';
  q('#anBody').innerHTML=warning+(f.review?'':charts(m))+
   '<section id="anLog"><div class="between anHead"><div><h3>'+(f.review?'Records to review':'Application log')+' · '+n+'</h3><p>'+(f.review?'All periods · Open a record to check it.':labelRange(m.range)+' · '+e(groups[f.stage]))+'</p></div>'+action+'</div>'+
   '<div class="anOptions"><select id="anStage" aria-label="Filter application status">'+opts(groups,f.stage)+'</select>'+extra+
   (f.stage||f.text||f.part?btn('anClear','Clear filters','quiet'):'')+'</div>'+rows+
   (n>f.limit?'<div class="anMore">'+btn('anMore','Show more · '+(n-f.limit)+' left')+'</div>':'')+'</section>'+
   '<p class="anFoot">Only applications recorded in Career Desk are included. Status reflects the latest update, even for an earlier reporting period. Saved roles and dismissed jobs are excluded.</p>';
 }
 function screen(){
  if(f.review&&!applicable().some(j=>!reportable(j)))f=initial();
  if(editing)return editor();
  if(preview)return review();
  const m=model();
  const action='<div class="anControls">'+btn('anNew',icon('add')+'Log application','outline')+(!f.review?btn('anPreview',icon('log')+'Export log','primary','top'):'')+'</div>';
  q('#canvas').innerHTML='<div class="analysis">'+top('Track applications and prepare your log for the Agentur für Arbeit.',action)+
   '<div class="anFilters">'+(f.review?'':'<select aria-label="Report period" id="anPeriod">'+opts(periods,f.period)+'</select>')+
   (f.period==='custom'&&!f.review?'<div class="anDates"><label>From<input type="date" id="anFrom" max="'+today()+'" value="'+e(f.from)+'"></label><label>To<input type="date" id="anTo" max="'+today()+'" value="'+e(f.to)+'"></label></div>':f.review?'':'<small>'+labelRange(m.period)+'</small>')+
   '<input id="anText" type="search" aria-label="Search applications" placeholder="Employer, role or location" value="'+e(f.text)+'"></div><div id="anBody"></div></div>';
  draw();
 }
 function editor(){
  const j=editing;
  const past=(j.logChanges||[]).slice().reverse().map(x=>'<div class="anPast"><small>'+when(x.on)+'</small><span>'+e(x.summary)+'</span></div>').join('');
  q('#canvas').innerHTML='<div class="analysis editor">'+btn('anCancel',icon('back')+'Back to analysis','quiet')+
   '<h1>'+(j.id?'Review application':'Log application')+'</h1><p>Use the actual submission date. Choose “Not recorded” if the method is unclear.</p><section>'+
   '<div class="fields">'+input('logCompany','Employer',j.company)+input('logTitle','Job title',j.title)+'</div><div class="fields">'+input('logDate','Applied on',dateOK(j.date)?j.date:'','',0,'date')+
   details(j)+'<label>Current status<select id="logStage">'+opts(outcomes,j.stage)+'</select></label></div>'+
   input('logLocation','Location (optional)',j.location)+
   '<div class="actions">'+btn('anSave','Save application','primary')+btn('anCancel','Cancel')+(j.id?btn('anRole','Open full role '+icon('arrow'),'quiet',j.id):'')+'</div><div id="logDup"></div></section>'+
   (past?'<section><h3>Tracking changes</h3>'+past+'</section>':'')+'</div>';
  q('#logDate').max=today();
 }
 function review(){
  const m=model(),unknown=m.rows.filter(j=>!j.method).length;
  if(m.invalid||f.review||!m.rows.length){preview=false;return screen()}
  q('#canvas').innerHTML='<div class="analysis">'+btn('anCancel',icon('back')+'Back to analysis','quiet')+
   '<h1>Review your application log</h1><p>'+e(state.profile.head[0])+' · '+labelRange(m.range)+' · '+m.rows.length+' applications</p>'+
   '<section class="anExport"><h3>Nachweis der Bewerbungen / Application log</h3><p>German and English · '+e(groups[f.stage])+(f.text?' · Search “'+e(f.text)+'”':'')+'</p>'+
   '<p>The PDF leaves a line for your customer number. Private notes, links and scores stay out of both files. Nothing is sent.</p>'+
   (unknown?'<p>'+unknown+' without a method will show “Keine Angabe / Not recorded”.</p>':'')+
   (m.missing.length?'<p>'+m.missing.length+' incomplete records excluded across all dates.</p>':'')+
   '<div class="actions">'+btn('anDownload',icon('log')+'Download PDF','primary','pdf')+btn('anDownload','Download CSV','','csv')+'</div></section>'+
   '<section id="anLog"><div class="anHead"><h3>Included records</h3><p>Check the employer, title and status before sharing. Select a row to correct it.</p></div>'+
   [...m.rows].sort((a,b)=>a.date.localeCompare(b.date)||a.company.localeCompare(b.company)).map(row).join('')+'</section></div>';
 }
 function inputChange(target){
  if(!target.closest('.analysis')||editing)return false;
  const id=target.id;
  f.limit=12;
  if(id==='anText'){f.text=target.value.trim();draw()}
  if(id==='anStage'){f.stage=target.value;draw();q('#anStage')?.focus({preventScroll:true})}
  if(id==='anPeriod'){
   const prev=model().period;f.period=target.value;f.part=null;
   if(f.period==='custom'){f.from=prev.start;f.to=prev.end}
   screen();q('#anPeriod')?.focus({preventScroll:true});
  }
  if(id==='anFrom'||id==='anTo'){f[id==='anFrom'?'from':'to']=target.value;f.part=null;draw()}
  return true;
 }
 function leave(){editing=null;preview=false}
 async function handle(a,id){
  if(a==='anDownload'){
   const m=model();
   if(!preview||f.review||!m.rows.length||m.invalid)return;
   const reply=await api('application_log',{format:id,revision:state.revision,ids:m.rows.map(j=>j.id),...m.range});
   download(Uint8Array.from(atob(reply.bytes),c=>c.charCodeAt(0)),'Bewerbungen_'+m.range.start+'_'+m.range.end+'.'+id,id==='pdf'?'application/pdf':'text/csv;charset=utf-8');
   return notice('Downloaded '+m.rows.length+' applications. Nothing was sent.');
  }
  if(a==='anSave'){
   const j={...editing,company:val('logCompany'),title:val('logTitle'),date:val('logDate'),location:val('logLocation'),method:val('method'),stage:val('logStage')};
   if(!j.company||!j.title||!dateOK(j.date))throw Error('Enter the employer, role and actual application date, no later than today.');
   const twin=state.jobs.find(x=>x.id!==j.id&&Desk.norm(x.company)===Desk.norm(j.company)&&Desk.norm(x.title)===Desk.norm(j.title)&&(!x.date||x.date===j.date));
   if(twin){q('#logDup').innerHTML='<p>This role already exists. Update the original to avoid counting it twice.</p>'+btn('anRole','Open existing role','',twin.id);return}
   if(!j.id)j.id=crypto.randomUUID();
   await saveJob(j);
   if(f.review||!editing.id){f=initial()}
   else if(!model().rows.some(x=>x.id===j.id)){f=initial()}
   dirty=false;leave();render();return notice('Application saved in your tracker.');
  }
  if(a==='anCancel'||a==='anRole'){
   if(!allow())return;
   dirty=false;leave();
   if(a==='anRole'){selected=id;mode='role'}
   return render();
  }
  if(a==='anNew'||a==='anEdit'){
   editing=a==='anNew'?{...newJob(),stage:'applied'}:{...state.jobs.find(j=>j.id===id)};
   return render();
  }
  if(a==='anPreview'){const m=model();if(!m.rows.length||m.invalid||f.review)throw Error('Choose a period with dated applications.');preview=true;return render()}
  if(a==='anMore'){f.limit+=25;return draw()}
  f.limit=12;
  if(a==='anStatus')f.stage=f.stage===id?'':id;
  if(a==='anReset')f=initial();
  if(a==='anReview')f={...f,review:!f.review,stage:'',text:'',part:null};
  if(a==='anClear')f={...f,stage:'',text:'',part:null};
  if(a==='anBar'){
   const [start,end]=id.split('|');
   f.part=!id||f.part?.start===start?null:{start,end};
  }
  screen();
  if(a==='anBar'||a==='anStatus')q('#anLog')?.scrollIntoView?.({block:'nearest'});
 }
 return {screen,handle,details,inputChange,leave};
})();
async function action(a,id){
 if(a.startsWith('an')&&view==='analysis'&&!mode)return analysis.handle(a,id);
 if(['go','add','select','back','draft','edit','existing','later','shortlist','resume'].includes(a)){if(!allow())return;dirty=false}
 if(a==='logout'){if(allow()){dirty=false;window.location.replace('/logout')}return}
 if(a==='import'){
   const f=q('#import').files[0];if(!f||f.size>24000000)throw Error('Choose a Career Desk JSON file under 24 MB.');
   const data=JSON.parse(await f.text());if(!data.profile?.themes)throw Error('Choose your Career Desk private import.');
   Desk.personalise(data.profile);await save(data);return render();
 }
 if(a==='go'){analysis.leave();clearTimeout(pollTimer);if(id==='find')searchKind='daily';view=id;mode='';selected=term=filter='';return render()}
 if(a==='backup')return download(JSON.stringify(state),'Career_Desk_'+today()+'.json','application/json');
 if(a==='select'){selected=id;mode='role';return render()}
 if(a==='resume'){selected=id;mode='role';return action('draft','')}
 if(a==='portfolio'){collection=id;return portfolio()}
 if(a==='later'||a==='shortlist'){
   const job=a==='later'?{...active(),next:days(7)}:{...active(),stage:'shortlisted'};
   await saveJob(job);
   if(a==='later'){mode='';render();return notice('Next review set for '+when(job.next)+'.')}
   openJob(job);return notice('Moved to your shortlist.');
 }
 if(a==='existing')return openJob(state.jobs.find(x=>x.id===id));
 if(a==='back'){mode=mode==='draft'?'role':mode==='form'?origin:'';return render()}
 if(a==='add'||a==='edit'){clearTimeout(pollTimer);origin=mode;edit=a==='edit'?{...active()}:newJob();mode='form';return render()}
 if(a==='fetch'){
   if(!val('url'))throw Error('Paste an employer link first.');
   if((val('description')||val('role'))&&!confirm('Replace the posting fields with the linked role?'))return;
   const {job}=await api('fetch',{url:val('url')});edit={...edit,...job};dirty=true;return form();
 }
 if(a==='post'){
   const j={...edit,company:val('company'),title:val('role'),location:val('location'),description:val('description'),url:val('url')};
   if(!j.company||!j.title)throw Error('Enter the company and job title.');
   if(j.url&&!Desk.safe(j.url))throw Error('Use an HTTPS employer link.');
   const twin=Desk.dedup(state.jobs,j);
   if(twin){q('#dup').innerHTML='<p>Already on your board · '+e(twin.company)+' · '+e(twin.title)+' · '+e(stages[twin.stage])+'</p>'+btn('existing','Open existing role','',twin.id);return}
   if(!j.id)j.id=crypto.randomUUID();

   await saveJob(j);openJob(j);return notice(j.draft?'Posting saved. Review your previous drafts.':'Posting saved.');
 }
 if(a==='track'){
   const j={...active(),note:val('note'),stage:val('stage'),method:val('method'),date:val('date'),next:val('next')};
   if(j.stage==='applied'&&['new','shortlisted','dismissed'].includes(active().stage)&&!j.date)j.date=today();
   if(j.date&&j.date>today())throw Error('The application date cannot be in the future.');
   await saveJob(j);if(j.stage!==filter&&filter)filter='';if(view!=='analysis'&&!group(view).some(x=>x.id===j.id))openJob(j);else render();return notice('Tracking saved.');
 }
 if(a==='toggleChoice'){
   const button=[...q('#filters').querySelectorAll('button[data-act="toggleChoice"]')].find(x=>x.dataset.id===id);
   const name=button.dataset.field;
   rememberFilters();
   let choices=searchFilters[name], on=choices.includes(id);
   if(name==='places'&&on&&choices.length===1)throw Error('Keep at least one location selected.');
   if(on)choices.splice(choices.indexOf(id),1);else choices.push(id);
   button.setAttribute('aria-pressed',String(!on));
   const narrow=q('.narrow').open, settings=q('#scheduleBox').open;
   const before=[val('autoScan'),val('scanTime')];
   filterOpen=narrow;scheduleOpen=settings;drawSearch();
   q('#autoScan').value=before[0];q('#scanTime').value=before[1];
   [...q('#filters').querySelectorAll('button[data-act="toggleChoice"]')].find(x=>x.dataset.id===id)?.focus({preventScroll:true});return
 }
 if(mode===''&&finderActive()&&q('#filters'))return searchAction(a,id);
 if(a==='draft'){
   if(active().description.trim().length<180)throw Error('Please add the full posting first.');
   mode='draft';tab='cv';draft=active().draft?structuredClone(active().draft):Desk.draft(active(),state.profile);return render();
 }
 if(a==='regenerate'){
   if(!confirm('Rebuild all three drafts for the selected focus? Saving will replace your previous drafts.'))return;
   draft=Desk.draft(active(),state.profile,val('focus'));dirty=true;return materials();
 }
 if(a==='tab'){capture();tab=id;materials();q('.tabs .chosen').focus({preventScroll:true});return}
 if(['copy','pdf','saveDraft'].includes(a)){
   capture();
   if(a==='copy'){await navigator.clipboard.writeText(draft.contact);return notice('Message copied. Replace the name before sending.')}
   const j={...active(),draft:structuredClone(draft)};
   await saveJob(j);
   if(a==='saveDraft')return notice('Drafts saved.');
   const errors=Desk.validate(draft);
   if(errors.length)throw Error(errors.join(' '));
   const reply=await api('pdf',{rows:Desk.pages(j,state.profile,draft)[tab],kind:tab});
   const data=Uint8Array.from(atob(reply.bytes),c=>c.charCodeAt(0));
   const name=[state.profile.head[0],tab==='cv'?'CV':'Letter',j.company].join('_').replace(/[^a-zA-Z0-9]+/g,'_');
   download(data,name+'.pdf','application/pdf');return notice('Saved and downloaded. Review the PDF before applying.');
 }
}
root.addEventListener('click',async ev=>{
 const b=ev.target.closest('button[data-act]');if(!b||busy)return;
 if(b.dataset.act==='flip'){
   const card=b.closest('article'), open=b.getAttribute('aria-expanded')!=='true';
   card.querySelector('.caseFront').hidden=open;
   card.querySelector('.caseBack').hidden=!open;
   b.setAttribute('aria-expanded',String(open));
   b.querySelector('span').textContent=open?'Back to project':'View visual';
   return;
 }
 ev.preventDefault();busy=true;b.disabled=true;
 try{await action(b.dataset.act,b.dataset.id)}
 catch(err){notice(err.message||'Unable to complete that action.',true)}
 finally{busy=false;b.disabled=false}
});
root.addEventListener('input',ev=>{
 const id=ev.target.id;
 if(analysis.inputChange(ev.target))return;
 if(ev.target.closest('.jobSearch')){
   if(id==='companyChoice'&&ev.target.value){
     rememberFilters();searchFilters.companies.push(ev.target.value);filterOpen=true;scheduleOpen=q('#scheduleBox').open;
     const before=[val('autoScan'),val('scanTime')];drawSearch();
     q('#autoScan').value=before[0];q('#scanTime').value=before[1];q('#companyChoice').focus({preventScroll:true});return;
   }
   if(id==='sortJobs'){sortMode=val('sortJobs');drawReport()}
   if(id==='webterm')externalLinks();
   if(id==='words'||id==='hideJunior'){rememberFilters();q('.otherSites').innerHTML=boardLinks();externalLinks();drawReport()}
   return
 }
 if(id==='caseSearch'){
  searchCases(ev.target.value);return;
 }
 if(id==='search'){if(dirty&&!allow()){ev.target.value=term;return}dirty=false;term=ev.target.value;drawList();return}
 if(id==='filter'){if(dirty&&!allow()){ev.target.value=filter;return}dirty=false;filter=ev.target.value;drawList();return}
 if(!['import','focus'].includes(id))dirty=true;
});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
try{const loaded=await api('load');ratings=loaded.ratings||{};state=loaded.state;if(!state)return intro();Desk.personalise(state.profile);
 const destination=new URLSearchParams(location.search).get('view');
 if (['find','analysis'].includes(destination))view=destination;
 render()}
catch(err){root.textContent='Could not open Career Desk. '+err.message}
})();
