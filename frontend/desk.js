/* Gradio supplies element and server. All posting text must be escaped. */
(async function start(){
const root=element.querySelector('#career-desk');
const q=(sel)=>root.querySelector(sel);
const ui=deskInteractions(root);
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const stages={new:'New',shortlisted:'Shortlisted',applied:'Applied',interview:'Interview',offer:'Offer',rejected:'Rejected',withdrawn:'Withdrawn',dismissed:'Dismissed'};
const closed=['rejected','withdrawn','dismissed'];
const pillars={P1:'Strategic leadership',P2:'Portfolio & delivery',P3:'Process excellence',P4:'AI & transformation',P5:'People & culture'};
const title={analysis:'Analysis',today:'Today',active:'Applications',new:'New',shortlisted:'Shortlist',drafts:'Drafts',saved:'Saved roles',follow:'Follow-ups',closed:'Archive',all:'All roles',find:'Find jobs',stories:'Portfolio',guide:'How it works',backup:'Your data'};
const paths={refresh:'M20 5v6h-6 M20 11a8 8 0 1 0-2 6',more:'M5 12h.01 M12 12h.01 M19 12h.01',edit:'M15 5l4 4 M4 20l5-1L21 7l-4-4L5 15z',trash:'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',draft:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h6',analysis:'M3 3v18h18 M8 16v-5 M13 16V4 M18 16V8',log:'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5',today:'M3 10l9-7 9 7v10h-7v-7h-4v7H3z',saved:'M6 4h12v17l-6-4-6 4z',guide:'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20 M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2 M12 17v.2',arrow:'M4 12h16l-6-6 M20 12l-6 6',next:'M9 5l7 7-7 7',stories:'M4 5h6v6H4z M14 5h6v6h-6z M4 15h6v5H4z M14 15h6v5h-6z',active:'M4 7h16v13H4z M9 7V4h6v3 M4 12h16 M10 12v2h4v-2',new:'M3 5h18v14H3z M3 13h5l2 3h4l2-3h5',shortlisted:'M6 4h12v17l-6-4-6 4z',follow:'M5 6h14v14H5z M9 3v5 M15 3v5 M5 10h14 M9 15l2 2 4-4',closed:'M3 4h18v5H3z M5 9v11h14V9 M10 13h4',all:'M5 6h14 M5 12h14 M5 18h14',find:'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M15 15l6 6',backup:'M5 5h14v15H5z M9 5v6h6V5 M9 20v-5h6v5',add:'M12 5v14 M5 12h14',back:'M19 12H5l6-6 M5 12l6 6',link:'M4 7h7M4 7v13h13v-7 M14 4h6v6 M20 4l-10 10'};
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const btn=(a,t,c='',id='',pressed=null)=>'<button type="button" class="'+c+'" data-act="'+a+'" data-id="'+e(id)+'"'+
 (pressed===null?'':' aria-pressed="'+pressed+'"')+'>'+t+'</button>';
const choice=(act,label,value,on,pill=false)=>btn(act,label,(pill?'pill ':'')+(on?'chosen':''),value,on);
const glide=(key,label)=>' data-glide="'+key+'" role="group" aria-label="'+label+'"';
const toggle=(id,text,on)=>'<label class="deskToggle"><input type="checkbox" role="switch" id="'+id+'" '+(on?'checked':'')+'><span class="rail" aria-hidden="true"></span>'+text+'</label>';
const more=(j,kind,id)=>'<button type="button" class="more" data-act="more" data-kind="'+kind+'" data-id="'+e(id)+'" aria-label="Actions for '+e(j.title+' at '+j.company)+'" aria-haspopup="menu" aria-expanded="false">'+icon('more')+'</button>';
const input=(id,label,v='',hint='',lines=0,type='text')=>'<label>'+e(label)+(lines?'<textarea id="'+id+'" rows="'+lines+'" placeholder="'+e(hint)+'">'+e(v)+'</textarea>':'<input id="'+id+'" type="'+type+'" value="'+e(v)+'" placeholder="'+e(hint)+'">')+'</label>';
const opts=(obj,which)=>Object.entries(obj).map(([v,t])=>'<option value="'+e(v)+'" '+(which===v?'selected':'')+'>'+e(t)+'</option>').join('');
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const when=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
const older=(j)=>j.stage==='applied'&&j.date&&Math.round((Date.parse(today())-Date.parse(j.date))/86400000)>=7;
const due=j=>!closed.includes(j.stage)&&(j.next?j.next<=today():older(j));
const initial=s=>s.replace(/[^\p{L}\p{N} ]/gu,'').split(/ +/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const profileLink=j=>Desk.safe(j.url)?'<a class="button" href="'+e(Desk.safe(j.url))+'" target="_blank" rel="noopener noreferrer">'+icon('link')+' Employer posting</a>':'';
const val=id=>q('#'+id).value.trim();
let ratings={}, state, view='today',collection='github',origin='', selected='', term='', filter={}, hits=[],busy=false, dirty=false, edit=null, draft=null,mode='',tab='cv';
// For the assistant. This stays in the browser tab and is never saved.
let ai=false, paused='', limits={}, chat=null, found=null, ticked=new Set();
let bulk=null, changed=null; // The open change for several roles, and the roles as they were before the last one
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
// What a change adds to a role: the furthest stage and a line for the tracking log. Nothing is saved here.
function tracked(job){
 const previous=state.jobs.find(x=>x.id===job.id);
 const changes=[];
 if(['applied','interview','offer','rejected','withdrawn'].includes(job.stage)){
   const chosen=Number(job.furthest)||0;
   const start=job.stage==='offer'?6:job.stage==='interview'?2:
      job.stage==='applied'&&(!previous||['new','shortlisted','dismissed'].includes(previous.stage))?1:0;
   job={...job,furthest:Math.max(chosen,start)||null};
   if((previous?.furthest||0)!==(job.furthest||0))changes.push('Furthest stage updated');
 }
 if(previous?.stage!==job.stage)changes.push((previous?stages[previous.stage]+' → ':'')+stages[job.stage]);
 if((previous?.date||'')!==(job.date||''))changes.push(job.date?'Applied on '+when(job.date):'Application date removed');
 if(changes.length&&(job.date||previous?.date||submitted(job)||closed.includes(job.stage))){
   job={...job,logChanges:[...(previous?.logChanges||[]),{on:today(),summary:changes.join(' · ')}]};
 }
 return job;
}
async function saveJob(job){
 job=tracked(job);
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
const sorts={date:'Newest application',fit:'Highest Fit',match:'Highest Match',win:'Highest Win',company:'Employer A to Z',next:'Next review'};
// The usual order of each section, the most important value last. It also decides between equal values of another order.
const usual={active:['company','date'],saved:['win','fit'],follow:['next']};
let order={active:'date',saved:'fit',follow:'next'}; // the chosen order, until the page is reloaded
// The first choice of each filter shows everything.
const filters={
 category:{'':'All categories',...pillars,none:'Not classified'},
 stage:{'':'All stages',...stages},
 score:{'':'All scores',high:'Fit 65+',middle:'Fit 50 to 64',low:'Fit below 50',none:'No score'}
};
let listed=new Map(); // the roles of the open list, each with its category, stage and score group
const section=()=>here('saved')?'saved':here('active')?'active':'follow';
// A closed role has no next review, even if an old date is still saved. Without a score the value is not a number.
const sortValue=(j,k)=>k==='date'?j.date:k==='company'?j.company:k==='next'?(closed.includes(j.stage)?'':reviewDate(j)):parseFloat(scoreData(j)[k]);
function groupsOf(j){
 const fit=sortValue(j,'fit');
 return {category:analysis.valueFor(j,'pillar')||'none',stage:j.stage,score:fit>=65?'high':fit>=50?'middle':fit>=0?'low':'none'};
}
// The roles that belong to the search word and the filters. To count the choices of one filter, skip leaves that filter out.
const matching=skip=>[...listed.keys()].filter(j=>(!term||Desk.norm([j.company,j.title,j.location,j.note].join(' ')).includes(Desk.norm(term)))&&
 Object.keys(filters).every(k=>k===skip||!filter[k]||filter[k]===listed.get(j)[k]));
// A stage, Not classified and No score are only offered when the list has such roles.
const offered=(k,v)=>!v||(k!=='stage'&&v!=='none')||[...listed.values()].some(groups=>groups[k]===v);
function rows(){
 const list=matching(),empty=v=>!v&&v!==0;
 // Sorting keeps equal roles in their place. So the usual order comes first and the chosen one last.
 for(const k of [...usual[section()],order[section()]])list.sort((a,b)=>{
  const x=sortValue(a,k),y=sortValue(b,k),way=['company','next'].includes(k)?1:-1;
  return empty(x)-empty(y)||(typeof x==='string'?x.localeCompare(y):x-y)*way; // roles without a value go to the end
 });
 return list;
}
const brand = '<div class="brand"><img src="/favicon.png" width="35" height="35" alt="">Career Desk</div>';
function intro(){
 root.innerHTML='<section class="setup">'+brand+'<h1>Open your private board</h1><p>Choose your Career Desk private import or a backup. This adds your career profile and applications to this instance.</p><input type="file" id="import" accept=".json,application/json"><br>'+btn('import','Open workspace','primary')+'</section><div id="notice" hidden></div>';
}
// Display-only replacements for legacy portfolio imports. Never write these to CV evidence.
const careerDeskCard={
 id:'P02',name:'Career Desk',repo:'CareerDesk',role:'Independent build',year:'2026',group:'Other builds',
 process:'I built a job search workspace that ranks vacancies every morning and writes the CV and letter with an AI assistant. It checks each vacancy against experience, language requirements and location.',
 result:'The applicant can trace a suggested CV highlight back to its source, edit both drafts, export PDFs, find duplicates and track interviews and follow-ups.',
 tags:['Python','Gradio','OpenAI','Job matching','PDF generation','Workflow design','Analytics']
};
const plusCard={
 id:'P01',name:'El Oído Plus',repo:'el-oido-plus',role:'Independent project',year:'2026',group:'Other builds',
 process:'I built a shared salsa practice library that connects a song map, instrument controls and timed lyrics to the same point in a recording.',
 result:'Dancers can loop eight counts, isolate the bass, adjust their count and test recognition with a ten-second quiz.',
 tags:['Python','FastAPI','JavaScript','Audio processing','Music education','Lyrics']
};
const mapperCard={
 id:'ETM01',name:'Email Thread Mapper',repo:'email-thread-mapper',role:'Independent build',year:'2026',group:'Other builds',
 process:'I built a tool that groups emails into branches and links decisions, owners and dependencies to the original messages.',
 result:'A reviewer can trace what blocks a handover, check a suggested priority and correct the plan without changing the source emails.',
 tags:['PDF','EML','Decision mapping','Process improvement','AI','Priority matrix']
};
const worthCard={
 id:'NWT01',name:'Net Worth Tracker',repo:'net-worth-tracker',role:'Independent build',year:'2026',group:'Other builds',
 process:'I replaced one Excel file per year with an app that loads the prices by itself. I set the goal and the money rules. AI agents built it, and a guard script keeps private numbers out of the public repository.',
 result:'The import matched all 95 months of the old files to the cent. The app runs on free plans.',
 tags:['Python','Gradio','Postgres','Data migration','AI agents','Personal finance']
};
// Accept old slugs, but link to repositories under their current names.
const portfolioAliases=new Map([
 ['el-oido',plusCard],['el_oido_salsa_musicality',plusCard],[plusCard.repo,plusCard],
 ['job-search-score-apply-bot',careerDeskCard],['careerdesk',careerDeskCard],[mapperCard.repo,mapperCard],[worthCard.repo,worthCard]
]);
const ironhackRepos=new Map([
 ['AI_email_workbench_customer_service','Spreekorb'],
 ['Doc_to_Podcast','Science in Plain Words'],
 ['project4_silvertrust','SilverTrust'],
 ['AI-Content-Creator','AI Content Creator'],
 ['Fix-My-Process','Fix My Process']
]);
const portfolioSlugs=new Map([...ironhackRepos.keys()].map(repo=>[repo.toLowerCase(),repo]));
portfolioSlugs.set('ecommerce_customersatisfaction_adiadoption','AI_email_workbench_customer_service');
portfolioSlugs.set('podcast-repo-final','Doc_to_Podcast');
const portfolioText=s=>typeof s==='string'?s.replace(/\u0130|I\u0307/g,'I'):s;
function displayProject(c){
 return {...c,name:portfolioText(c.name),role:portfolioText(c.role),process:portfolioText(c.process),
  result:portfolioText(c.result),group:portfolioText(c.group),tags:(c.tags||[]).map(portfolioText)};
}
function projects(){
 const items=[],seen=new Set();
 const original=account()?.toLowerCase()==='ayhandemir7-lssbb';
 for(const item of state.profile.builds||[]){
  const project=displayProject(item);
  const repo=portfolioText(project.repo||'').trim();
  const key=repo.toLowerCase();
  let card=portfolioAliases.get(key);
  if(!card&&project.id==='P02')card=careerDeskCard;
  if(!card&&(project.id==='P01'||(!repo&&['eloido','eloidoplus'].includes(Desk.norm(project.name).replaceAll(' ','')))))card=plusCard;
  const canonical=portfolioSlugs.get(key);
  const current=card||{...project,repo:canonical||repo,name:original&&canonical?ironhackRepos.get(canonical):project.name};
  const slug=current.repo.toLowerCase();
  if(slug&&seen.has(slug))continue;
  if(slug)seen.add(slug);
  items.push(current);
 }
 // Only the original curated collection gets the new builds. Other profiles own their lists.
 if(original&&seen.size)items.push(...[mapperCard,worthCard].filter(c=>!seen.has(c.repo)));
 return items;
}
const work=()=>state.profile.cases||[];
function account(){
 const github=String(state.profile.github||'').trim();
 return (github||state.profile.head[3])?.match(/github\.com\/([\w-]+)/i)?.[1]||github.replace(/^@/,'');
}
const gh=(repo='')=>account()?'https://github.com/'+encodeURIComponent(account())+(repo?'/'+encodeURIComponent(repo):''):'';
const ext=(url,text,cls='quiet')=>Desk.safe(url)?'<a class="button '+cls+'" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+text+icon('link')+'</a>':'';
const ready=j=>j.source!=='Archived summary'&&!j.snippet&&j.description.trim().length>=180;
const submitted=j=>['applied','interview','offer'].includes(j.stage);
const company=j=>j.company.split(' (')[0];
const days=n=>new Date(Date.parse(today())+86400000*n).toISOString().slice(0,10);
const reviewDate=j=>j.next||(j.stage==='applied'&&j.date?new Date(Date.parse(j.date)+7*86400000).toISOString().slice(0,10):'');
const queue=()=>group('follow').sort((a,b)=>reviewDate(a).localeCompare(reviewDate(b)));
const drafts=()=>group('drafts');
const count=k=>group(k).length;
const here=k=>k===view||(k==='saved'&&['new','shortlisted','drafts'].includes(view))||(k==='active'&&['closed','all'].includes(view));
const nav=(k,number=false)=>btn('go',icon(k)+'<span>'+title[k]+'</span>'+(number?'<small>'+count(k)+'</small>':''),here(k)?'current':'',k);
const goBack=(label)=>btn('back',icon('back')+label,'quiet');
function frame(){
 ui.close();
 root.innerHTML='<div class="shell"><aside>'+brand+
 '<nav aria-label="Workspace" data-glide="workspace">'+nav('today')+nav('find')+nav('saved',true)+nav('active',true)+nav('follow',true)+nav('analysis')+'<hr>'+nav('stories')+'</nav>'+
 '<nav class="extras" aria-label="Settings and help" data-glide="settings">'+nav('guide')+nav('backup')+
 '<button type="button" data-act="refresh" aria-label="Refresh" title="Refresh Career Desk">'+icon('refresh')+'<span>Refresh</span></button>'+btn('logout',icon('back')+'Sign out')+'</nav>'+
 '<div class="who"><b>'+e(initial(state.profile.head[0]))+'</b><div>'+e(state.profile.head[0])+'<small>Berlin · Private workspace</small></div></div></aside>'+
 '<main id="canvas" tabindex="-1" aria-label="Career Desk workspace"></main></div><div id="taskStatus" role="status"></div><div id="notice" role="status" hidden></div>';
 const current=q('nav .current');
 current?.setAttribute('aria-current','page');
 ui.reveal(current);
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
 const job=first||held.find(j=>j.draft)||held.find(j=>j.stage==='shortlisted')||queue()[0]||held[0];
 const writing=job&&!submitted(job)&&job.draft;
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
 q('#canvas').innerHTML=top('Swipe right on a page with a Back button to return. Refresh reloads Career Desk with your latest saved data.',false)+'<section class="guide">'+
 step(1,'Bring in a job','Use Add posting for a link or copied job text. Use Find jobs to search employer feeds and job boards. Choose a focus or start with your profile. Save your preferred filters under Daily search.',btn('add','Add posting','quiet')+btn('go','Find jobs','quiet','find'))+
 step(2,'Decide whether to apply','Choose a saved role. Check the original requirements and any language or location gaps. Shortlist a good fit or dismiss it. The match is a keyword guide. Check duplicates marks roles that you applied to before.',btn('go','See saved roles','quiet','saved'))+
 step(3,'Prepare your documents','Open the role and choose Prepare application. '+(ai?'Choose evidence with private chat or use the optional OpenAI tools. Check the facts, then download each PDF.':'Review your evidence, edit the CV and letter, then download each PDF.'),btn('go','Find a saved draft','quiet','drafts')+btn('go','Explore projects','quiet','stories'))+
 step(4,'Record what happened','Apply on the employer’s site yourself. Set the role to Applied and save the date. Record replies or interviews in Applications. Only your private job summary can be emailed. Employers are never contacted.',btn('go','Track applications','quiet','active')+btn('go','Review your application log','quiet','analysis'))+
 step(5,'Check back','Follow-ups lists applications after seven days or on the date you choose. Check your inbox, then update the stage or schedule another review. Change several, also in Applications, gives many roles the same date, stage or note.',btn('go','See follow-ups','quiet','follow'))+'</section>';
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
 const tabs=here('saved')?['saved','new','shortlisted','drafts']:here('active')?['active','closed','all']:[];
 const parent=section();
 // The category looks through the whole posting. So it is read once here and not at every letter in the search field.
 listed=new Map(group(view).map(j=>[j,groupsOf(j)]));
 // The last role of the chosen stage can leave the list, for example with a later review date. Then all stages are shown again.
 for(const k in filters)if(!offered(k,filter[k]))filter[k]='';
 const roleTabs=tabs.length?'<div class="tabs"'+glide('roles','Role lists')+'>'+tabs.map(k=>choice('go',title[k]+' <small>'+count(k)+'</small>',k,view===k)).join('')+'</div>':'';
 const selects='<label>Sort by<select id="sortBy">'+opts(sorts,order[parent])+'</select></label>'+
   Object.keys(filters).map(k=>'<label>Filter by '+k+'<select data-filter="'+k+'"></select></label>').join('');
 q('#canvas').innerHTML='<header><div><h1>'+title[parent]+'</h1><p>'+hints[parent]+'</p></div><div class="actions">'+(here('saved')?btn('checkDuplicates',icon('all')+'Check duplicates','outline'):'')+(bulkList()&&listed.size&&!bulk?btn('bulkStart',icon('edit')+'Change several','outline'):'')+btn('add',icon('add')+'Add posting','outline')+'</div></header>'+roleTabs+
 (found&&here('saved')?Assistant.duplicates(found,ticked,state.jobs,{e,btn,when,stages}):'')+(bulkList()?bulkPanel():'')+
 '<div class="trackerKey">Scores out of 100 · ≈ means a provisional score based on limited posting details.</div><section class="list"><div class="tools"><input type="search" id="search" aria-label="Search jobs" placeholder="Search company, job title or notes" value="'+e(term)+'">'+selects+'</div><div id="shown" role="status"></div><div id="rows"></div></section>'+
 (bulk?'<div class="actions draftActions">'+btn('bulkSave','Save','primary')+btn('bulkAll','Untick all','outline')+btn('bulkCancel','Cancel','quiet')+'</div>':'');
 ui.reveal(q('.tabs .chosen'));drawList();
}
function scoreData(j){
 return ratings[j.id]||j.scores||{match:null,fit:j.fit??null,win:j.win??null,recorded:[],checks:[],evidence:[]};
}
// Ten recorded interviews are the least evidence for showing Win as a number.
const provenWin=()=>[...state.jobs].filter(j=>Number(j.furthest)>=2||['interview','offer'].includes(j.stage)).length>=10;
// Short, so all three score tiles keep the same size. Screen readers hear the full word.
const winBand=v=>v>=45?'High':v>=30?'Med':'Low';
function scoreStrip(j,compact=false){
 const s=scoreData(j);
 if(s.basis==='missing_title')return !compact&&j.id?btn('edit','Add job title','outline'):'<span class="scoreStrip needsTitle">Job title needed</span>';
 const basis={summary:'saved summary',partial:'partial posting',title:'job title'}[s.basis];
 const noteText=s.provisional?'Provisional score based on the '+basis+' and any known location':'Rule-based estimate';
 const hint=s.provisional&&!compact?'<p class="scoreBasis">≈ Provisional scores from the '+basis+' and any known location. Add the full posting to check all requirements.</p>':'';
 return '<span class="scoreStrip'+(compact?' compact':'')+'">'+['match','fit','win'].map(k=>{
   const name=k[0].toUpperCase()+k.slice(1),value=s[k],empty=value===null||value===undefined||value==='';
   const note=empty?'More posting detail needed':(s.recorded?.includes(name)?'Recorded on your original board':s.reading&&k!=='match'?'Written rules and AI reading':noteText);
   const band=k==='win'&&!empty&&!provenWin(),shown=band?winBand(Number(value)):e(value),spoken=shown==='Med'?'Medium':shown;
   return '<span class="rating '+k+(empty?' blank':'')+(band?' band':'')+'" title="'+name+' · '+note+'" aria-label="'+name+' '+(empty?'unavailable':spoken+(band?'':' out of 100'))+' · '+note+'"><span>'+name+'</span><b>'+(empty?'–':(s.provisional?'≈':'')+shown)+'</b></span>'
 }).join('')+'</span>'+hint;
}
function workplace(j){
 const s=scoreData(j),w=s?.work;
 if(!w)return '';
 const badge=(status,text)=>'<span class="work-'+e(status)+'">'+e(text)+'</span>';
 return '<div class="workplace">'+badge(w.languageState,w.language)+badge(w.locationState,w.workplace)+'</div>'+
  (w.languageEvidence?'<small class="quote">'+e(w.languageEvidence)+'</small>':'')+
  (w.locationEvidence&&w.locationEvidence!==j.location?'<small class="quote">'+e(w.locationEvidence)+'</small>':'')+
  (s.feedback?'<small>Feedback adjustment '+(s.feedback>0?'+':'')+e(s.feedback)+' · before limits</small>':'');
}
// One list for each role: from the AI reading once it is there, before that and without AI from the written rules.
function mustHaves(j){
 const {requirements:rows=[],reading}=scoreData(j);
 if(!rows.length)return '';
 const names={missing:'Not in your profile',unclear:'Please check',met:'In your profile'};
 const list=rows.filter(n=>names[n.status]).sort((a,b)=>Object.keys(names).indexOf(a.status)-Object.keys(names).indexOf(b.status));
 const open=list.filter(n=>n.status!=='met');
 const name=n=>n.status==='unclear'&&n.proof?'Partly in your profile':names[n.status];
 const item=n=>'<li class="need-'+e(n.status)+'"><b>'+name(n)+' · '+e(n.label)+'</b><small class="quote">'+e(n.quote)+'</small>'+(n.proof?'<small>Proof · '+e(n.proof)+'</small>':'')+'</li>';
 const proven=list.filter(n=>n.status==='met'),unread=rows.filter(n=>n.status==='unread');
 return '<div class="needs">'+(open.length?'<h4>What the posting requires</h4><ul>'+open.map(item).join('')+'</ul><p class="hint">Do you have one of these? Correct your facts under Your data. '+(reading?'Then the AI reads the posting again.':'All scores update.')+'</p>':'')+
  (proven.length?'<details><summary>'+proven.length+' requirement'+(proven.length===1?'':'s')+' found in your profile</summary><ul>'+proven.map(item).join('')+'</ul></details>':'')+
  (unread.length?'<details><summary>'+unread.length+(reading?' more line'+(unread.length===1?'':'s')+' without points: soft skills and working conditions':' must-have'+(unread.length===1?'':'s')+' the app could not compare')+'</summary><ul>'+unread.map(n=>'<li class="need-unread">'+e(n.quote)+'</li>').join('')+'</ul></details>':'')+(reading?'<p class="hint">Read by AI, line by line, on '+e(when(reading.at.slice(0,10)))+'.</p>':'')+'</div>';
}
function previousScores(j){
 const items=['match','fit','win'].map(k=>[k,j[k]]).filter(([,v])=>v!=null&&String(v).trim()!=='');
 return items.length?'<p class="muted">Original scores for reference · '+items.map(([k,v])=>k[0].toUpperCase()+k.slice(1)+' '+e(v)).join(' · ')+'</p>':'';
}
function scoreHelp(j){
 const s=j?scoreData(j):null;
 const source=s?.recorded?.length?'Original board scores · '+e(s.recorded.join(' and '))+'. Other numbers are estimates.':s?.reading?'For this Fit, the written rules give '+e(s.reading.rules)+' and the AI reading gives '+e(s.reading.ai)+'. Each counts half, before any cap.':'These are rule-based estimates.';
 const explain=s?.evidence?.length?'<p><b>Skill signals</b> · '+e(s.evidence.join(' · '))+'</p>':'';
 const checks=s?.checks?.length?'<p class="check">'+e(s.checks.join(' · '))+'</p>':'';
 return '<details class="scoreHelp"><summary>How to read the scores</summary><p>All scores are out of 100. A dash means more posting detail is needed. Provisional scores (≈) use only the available evidence. Their Fit is capped at 62. '+source+'</p><p><b>Match</b> asks whether the posting describes your kind of work. It counts the title (30), the range of topics (40) and the share of tasks on them (30). <b>Fit</b> asks what you can prove. The written rules count the must-haves found in your profile (50), the main tasks (30) and the level (20). One missing must-have caps them at 55, two at 35. While AI is on, they are half of Fit. The other half is the share of must-haves that the AI finds in your profile. Experience and degrees count double there, soft skills and travel do not count. A missing degree or licence that the posting insists on caps Fit at 55 and Win at 20. An unclear must-have is shown with the original sentence. Berlin and the working language earn no points. Required German above B2 and relocation exclude a role.</p><p><b>Win</b> starts from Fit. It drops for open requirements, a stretch in seniority and a rejection by the same employer in the last six months. It is shown as low, medium or high until ten interviews are recorded, because it is not a hiring probability yet.</p><p>A strong match needs Match 60, Fit 65 and Win 15. Saved and applied roles are rescored when the board loads. Original values stay in the backup.</p>'+explain+checks+(j?previousScores(j):'')+'</details>';
}
function avatar(j){return '<b class="avatar shade'+(j.company.charCodeAt(0)%4)+'">'+e(initial(company(j))||'?')+'</b>'}
function drawList(){
 ui.close();
 const list=rows(),filtered=term||Object.values(filter).some(Boolean),clear=btn('clearFilters','Clear filters','quiet');
 // Each choice says how many roles it would show, together with the search word and the other filters.
 for(const [k,names] of Object.entries(filters)){
  const left=matching(k).map(j=>listed.get(j)[k]),number=v=>left.filter(x=>!v||x===v).length;
  const choices=Object.entries(names).filter(([v])=>offered(k,v)).map(([v,name])=>[v,name+' ('+number(v)+')']);
  q('[data-filter='+k+']').innerHTML=opts(Object.fromEntries(choices),filter[k]||'');
 }
 q('#shown').innerHTML=filtered?'<div class="axRange"><span>'+list.length+' of '+listed.size+' role'+(listed.size===1?'':'s')+'</span>'+(list.length?clear:'')+'</div>':'';
 q('#rows').innerHTML=list.map(j=>{
   const dueLabel=due(j)?'Review due':j.draft&&!submitted(j)&&!closed.includes(j.stage)?'Draft saved':'';
   // Sorted by the next review, a row shows that date, without the year to stay in one line. Otherwise the list would look unsorted.
   const review=(view==='follow'||order[section()]==='next')&&sortValue(j,'next'),date=review||j.date;
   const text=avatar(j)+'<span class="description"><strong>'+e(j.company)+'</strong><span>'+e(j.title)+'</span></span>'+scoreStrip(j,true)+'<span class="status"><span class="badge '+(due(j)?'warn':'')+'">'+e(dueLabel||stages[j.stage])+'</span><small>'+e(review&&!due(j)?'Review '+when(review).slice(0,-5):date?when(date):dueLabel?stages[j.stage]:'')+'</small></span>';
   return bulk?'<label class="jobRow pick"><input type="checkbox" data-pick="'+e(j.id)+'"'+(bulk.off.has(j.id)?'':' checked')+'><span class="row">'+text+'</span></label>':
    '<div class="jobRow">'+btn('select',text,'row',j.id)+more(j,'row',j.id)+'</div>';
 }).join('')||(filtered?'<div class="empty"><p>There is no role like this here, so try fewer filters or another search word.</p>'+clear+'</div>':
  '<div class="empty"><h3>'+(view==='follow'?'You’re up to date':view==='drafts'?'No saved drafts yet':view==='shortlisted'?'No shortlisted roles yet':'No roles here yet')+'</h3><p>'+(view==='follow'?'Scheduled reviews will appear here.':view==='drafts'?'Open a saved role and choose Prepare application.':view==='shortlisted'?'Open a saved role and choose Shortlist.':'Scan your employer boards or add a posting.')+'</p>'+btn('go',here('saved')&&view!=='saved'?'View saved roles':'Find jobs','outline',here('saved')&&view!=='saved'?'saved':'find')+'</div>');
 if(bulk)bulkCount();
}
// One change for several roles. An empty field changes nothing.
// Follow-ups: every role is ticked at first, so only the rows in view change.
// Applications: nothing is ticked at first. You tick the roles yourself, and your ticks stay while you search.
const bulkList=()=>['follow','active'].includes(view);
const roleCount=n=>n+' role'+(n===1?'':'s');
const picks=list=>list.filter(j=>!bulk.off.has(j.id));
const bulkRows=()=>picks(view==='follow'?rows():[...listed.keys()]);
function bulkCount(){
 q('[data-act="bulkSave"]').textContent='Save for '+roleCount(bulkRows().length);
 q('[data-act="bulkAll"]').textContent=picks(rows()).length?'Untick all':'Tick all';
}
function bulkPanel(){
 // Undo is there until something else is saved.
 if(!bulk)return changed?.revision===state.revision?'<div class="axRange" role="status"><span>'+roleCount(changed.jobs.length)+' changed.</span>'+btn('bulkUndo','Undo','outline')+'</div>':'';
 const choose=(key,label,choices)=>'<label>'+label+'<select data-bulk="'+key+'"><option value="">Keep as it is</option>'+opts(choices,bulk[key])+'</select></label>';
 return '<section><h3>Change several roles</h3><p class="hint">'+(view==='follow'?'Every role in the list is ticked. Untick the ones that stay as they are.':'Tick the roles that should change. Your ticks stay while you search or filter.')+' An empty field changes nothing.</p><div class="fields">'+
  '<label>Next review<input type="date" data-bulk="next" value="'+e(bulk.next)+'"></label>'+choose('stage','Stage',stages)+choose('furthest','Furthest stage reached',analysis.rounds)+'</div>'+
  '<label>Add to the notes<textarea data-bulk="note" rows="2">'+e(bulk.note)+'</textarea></label></section>';
}
async function bulkAction(a){
 if(a==='bulkStart'||a==='bulkCancel'){bulk=a==='bulkStart'?{off:new Set(view==='follow'?[]:[...listed.keys()].map(j=>j.id)),next:'',stage:'',furthest:'',note:''}:null;return render()}
 if(a==='bulkAll'){const some=picks(rows()).length;rows().forEach(j=>bulk.off[some?'add':'delete'](j.id));return drawList()}
 if(a==='bulkUndo'){
  const before=new Map(changed.jobs.map(j=>[j.id,j]));
  await save({...state,jobs:state.jobs.map(j=>before.get(j.id)||j)});
  render();return notice('Undone. '+roleCount(before.size)+' as before.');
 }
 const picked=bulkRows(),{next,stage,furthest}=bulk,note=bulk.note.trim();
 if(!picked.length)throw Error('Tick at least one role first.');
 if(!next&&!stage&&!furthest&&!note)throw Error('Choose a date or a stage, or write a note first.');
 const after=new Map(picked.map(j=>{
  const job={...j,...(next&&{next}),...(stage&&{stage}),...(note&&{note:[j.note,note].filter(Boolean).join('\n')})};
  if(furthest)job.furthest=Math.max(Number(j.furthest)||0,Number(furthest)); // never lower than before
  if(stage==='applied'&&['new','shortlisted','dismissed'].includes(j.stage)&&!j.date)job.date=today(); // as in the single edit
  return [j.id,tracked(job)];
 }));
 await save({...state,jobs:state.jobs.map(j=>after.get(j.id)||j)});
 changed={revision:state.revision,jobs:picked};bulk=null;
 render();notice('Saved for '+roleCount(picked.length)+'.');
}
function caseItem(item){
 const c=displayProject(item);
 const tags=c.matched||c.tags;
 return '<article class="case"><div class="eyebrow">'+e(c.role||c.id)+' &nbsp;·&nbsp; '+e(c.year)+'</div><h3>'+e(c.name)+'</h3><p>'+e(c.process)+'</p>'+
 (c.result?'<p class="result">'+e(c.result)+'</p>':'')+
 '<div class="tags">'+tags.slice(0,4).map(t=>'<span>'+e(t)+'</span>').join('')+'</div>'+
 (tags.length>4?'<details><summary>More skills</summary><p>'+e(tags.slice(4).join(' · '))+'</p></details>':'')+
 (c.repo?ext(gh(c.repo),'View repository'):'')+'</article>';
}
let renderGallery, galleryView='grid', pictures=null;
function portfolio(){
 const items=projects();
 if(!items.length)collection='career';
 const groups=items.length?{github:'GitHub',career:'Career projects'}:{career:'Career projects'};
 const info={github:'Explore the screenshots, decisions and process behind each project.',career:'Choose a case for an application or an interview.'};
 q('#canvas').innerHTML=top(info[collection],account()?ext(gh(),'GitHub profile','outline'):false)+
 '<div class="tabs" id="portfolioTabs"'+glide('projects','Portfolio sections')+'>'+Object.entries(groups).map(([id,t])=>choice('portfolio',t+' <small>'+projectSet(id,items).length+'</small>',id,collection===id)).join('')+'</div>'+
 '<div class="between searchBand"><input type="search" id="caseSearch" placeholder="Search projects or skills" aria-label="Search projects or skills">'+
 '<span class="ghCount" role="status"></span><div class="ghSwitch" role="group" aria-label="Project layout">'+
  choice('galleryView',icon('stories')+'Gallery','grid',galleryView==='grid')+choice('galleryView',icon('all')+'List','list',galleryView==='list')+'</div>'+
 '</div><div class="cases" lang="en" id="cases"></div>';
 searchCases('');
 // Texts and covers of the career projects come from a private file. Without it the cards show the profile.
 if(!pictures)api('career_projects').then(reply=>{
  pictures=reply.projects;
  if(view==='stories'&&collection==='career')searchCases(q('#caseSearch').value);
 }).catch(()=>{});
}
function projectSet(key,items=projects()){
 if(key==='career')return work().map(displayProject);
 const recent=[worthCard,careerDeskCard,mapperCard,plusCard];
 const rest=items.filter(x=>x.repo);
 return [...recent.filter(x=>rest.includes(x)),...rest.filter(x=>!recent.includes(x))];
}
function searchCases(text){
 const key=Desk.norm(portfolioText(text)),list=projectSet(collection),career=collection==='career';
 renderGallery??=projectGallery({api,e,icon,link:c=>c.repo?ext(gh(c.repo),c===plusCard?'Private repo':'GitHub'):'',norm:Desk.norm});
 const count=renderGallery(q('#cases'),list,key,galleryView,career&&(pictures||{}));
 q('.ghCount').textContent=(key?count+' of ':'')+list.length+' project'+(list.length===1?'':'s');
 if(career&&list.length&&pictures&&!Object.keys(pictures).length)q('#cases').insertAdjacentHTML('afterbegin',
  '<p class="summary">Pictures and details are in your private file. '+btn('go','Add it under Your data','quiet','backup')+'</p>');
}
function actionMenu(trigger){
 const {id,kind}=trigger.dataset;
 const listing=kind==='listing';
 const job=listing?hits[Number(id)]:state.jobs.find(j=>j.id===id);
 if(!job)return;
 const item=(act,name,glyph,cls='')=>btn(act,icon(glyph)+name,cls,id);
 const posting=ext(job.url, 'Employer posting','');
 const actions=listing?
   posting+item('explain','Why it matches','analysis')+
   (job.description?item('description','Job description','draft'):'')+
   (finderState.catalog.feedback?item('feedback',job.feedback?'Edit feedback':'Give feedback','guide'):''):
   item('edit','Edit posting','edit')+
   (scoreData(job).basis!=='missing_title'?item('reevaluate','Re-evaluate match','analysis'):'')+
   (ready(job)||job.draft?item('draft',job.draft?'Open drafts':'Prepare application','draft'):'')+
   (job.draft?item('savedCV','Download CV','log')+item('savedLetter','Download letter','log'):'')+
   posting+item('trash','Move to Trash','trash','danger');
 ui.open(trigger,actions);
}
function role(){
 const j=active(), ahead=submitted(j), done=closed.includes(j.stage);
 const titleText=done?'Archived role':due(j)&&ahead?'Check for a reply':ahead?'Track your next step':!ready(j)?'Complete the posting':j.draft?'Continue your draft':'Check the match';
 const note=done?'Update the stage below if you want to reopen this role.':due(j)&&ahead?'Check your inbox, then record the outcome below. If you’re still waiting, move the review date.':ahead?(reviewDate(j)?'Next review on '+when(reviewDate(j))+'. Record a reply or reschedule below.':'Choose your next review date or update the stage below.'):!ready(j)?'Paste the full description to check requirements and prepare documents.':j.draft?'Verify the role is open, then review and download your documents.':'Read the original requirements and check the suggested evidence before drafting.';
 const write=ready(j)||j.draft?btn('draft',j.draft?'Open drafts':'Prepare application','primary'):btn('edit','Add description','primary');
 const stageActions=done?'':ahead?(due(j)?btn('later','Review in 7 days','outline'):''):write+(j.stage==='new'?btn('shortlist','Shortlist','outline'):'');
 const career='<details class="fold" '+(!ahead&&!done&&ready(j)&&!j.draft?'open':'')+'><summary>Match &amp; project evidence</summary><div id="evidence">'+match(j)+'</div></details>';
 const tracking='<details class="fold" '+(ahead||done?'open':'')+'><summary>'+(done?'Update status':ahead?'Status &amp; notes':'Record application or change stage')+'</summary><div class="fields"><label>Stage<select id="stage">'+opts(stages,j.stage)+'</select></label>'+input('date','Applied on',j.date,'',0,'date')+analysis.progressField(j)+input('next','Next review',j.next,'',0,'date')+'</div>'+analysis.details(j)+input('note','Notes',j.note,'Contact, next action or interview notes',3)+'<p class="hint">Only choose Applied after submitting on the employer’s website.</p>'+btn('track','Save tracking','primary')+'</details>';
 q('#canvas').innerHTML='<div class="editor" id="detail">'+goBack('Back to '+title[view])+
 '<div class="between roleHeading"><div class="company">'+avatar(j)+'<strong>'+e(j.company)+'</strong><span class="badge">'+stages[j.stage]+'</span></div>'+more(j,'detail',j.id)+'</div><h2>'+e(j.title)+'</h2><p>'+e(j.location||'Location unconfirmed')+' · '+e(j.source)+(j.date?' · Applied '+when(j.date):'')+'</p>'+
 '<div class="roleScores">'+scoreStrip(j)+workplace(j)+mustHaves(j)+scoreHelp(j)+'</div><section class="next"><h3>'+titleText+'</h3><p>'+note+'</p><div class="actions">'+stageActions+profileLink(j)+'</div></section>'+
 (ahead||done?tracking+career:career+tracking)+
 (j.description?'<details class="fold"><summary>'+e(j.source==='Archived summary'?'Saved summary':'Job description')+'</summary><p class="posting">'+e(j.description)+'</p></details>':'')+
 ((ahead||done)&&(ready(j)||j.draft)?'<details class="fold"><summary>Application materials</summary>'+write+'</details>':'')+'</div>';
}
function match(j){
 const a=Desk.assess(j),full=ready(j),w=scoreData(j)?.work;
 if(w){
   a.issues=a.issues.filter(msg=>!msg.startsWith('Check required German')&&!msg.startsWith('Confirm Berlin'));
   a.checks=a.checks.filter(msg=>!msg.startsWith('Check whether remote'));
   if(w.languageState==='blocked')a.issues.push(w.language);
   if(w.locationState==='blocked')a.issues.push(w.workplace);
   if(!a.issues.length&&a.verdict==='Check first')a.verdict='Review';
 }
 const label=scoreData(j)?.work&&['blocked','review','nearby'].some(x=>[scoreData(j).work.languageState,scoreData(j).work.locationState].includes(x))?'Check first':full?(submitted(j)||closed.includes(j.stage)?'Keyword review':a.verdict):scoreData(j).basis==='missing_title'?'Job title needed':scoreData(j).basis==='title'?'Title only':'Partial posting';
 const related=j.id?Desk.stories(j,state.profile):[];
 const evidence=a.evidence.slice(0,3).map(t=>'<div class="evidence"><strong>'+e(t.name)+'</strong><span>'+e(t.terms.slice(0,4).join(' · '))+'</span></div>').join('');
 return '<div class="section"><div class="between"><h3>Role match</h3><span class="badge '+(a.issues.length?'warn':'')+'">'+label+'</span></div>'+(!full?'<p>Add the full posting to check requirements and prepare documents.</p>':'')+evidence+
 [...a.issues,...a.checks.filter(t=>!t.startsWith('Add the full'))].map(t=>'<p class="check">'+e(t)+'</p>').join('')+
 (full?'<details><summary>Evidence to use</summary>'+a.evidence.slice(0,2).map(t=>'<p>'+e(t.fact)+'</p>').join('')+'<p>Keyword-based review. Check the original requirements and confirm the role is open.</p></details>':'')+
 (related.length?'<details><summary>Relevant portfolio projects · '+related.length+'</summary>'+related.map(caseItem).join('')+'</details>':'')+'</div>';
}
function fields(){
 return {url:val('url'),title:val('role'),location:val('location'),company:val('company'),description:val('description')};
}
function postingFields(){
 const values=fields();
 const original=state.jobs.find(j=>j.id===edit.id);
 const replaced=original&&edit.source==='Archived summary'&&values.description!==original.description.trim()&&values.description.length>=180;
 return {...values,source:replaced?'Manual':edit.source,snippet:!!edit.snippet&&values.description===edit.description.trim(),preferencePoints:edit.preferencePoints};
}
async function previewPosting(){
 const job=postingFields();
 const box=q('#postingPreview');
 box.innerHTML=ui.skeleton('scores','Evaluating this posting…');
 try{
   const {scores}=await api('preview_posting',{job});
   if(!box.isConnected||!box.querySelector('.skeleton'))return;
   const view={...job,scores};
   box.innerHTML='<div class="handoff">'+scoreStrip(view)+workplace(view)+(scores.checks?.length?'<p class="check">'+e(scores.checks.join(' · '))+'</p>':'')+'</div>';
 }finally{box.querySelector('.skeleton')?.remove()}
}
function form(){
 q('#canvas').innerHTML='<div class="editor">'+goBack(origin==='role'?'Back to role':'Back to '+title[view])+'<h1>'+(edit.id?'Edit posting':'Add posting')+'</h1><p>Paste the link that opens when you press Apply, or any other public job page. If a site refuses, copy the whole page into Job description and choose Fill from pasted text. This also works for LinkedIn. Check the fields before saving.</p><section>'+
 '<div class="inline">'+input('url','Employer link',edit.url,'https://…')+btn('fetch','Fill from link')+'</div>'+
 (edit.cachedImport?'<p class="hintline">Reused a complete import from the last 24 hours. Check the original link before applying.</p>':'')+
 (edit.assistant?'<p class="hintline">The assistant read this text. Check every field before saving.</p>':'')+
 (edit.snippet?'<p class="check">Only link details were available. Paste the full posting below for a more reliable score.</p>':'')+
 '<div class="fields">'+input('company','Company',edit.company)+input('location','Location',edit.location,'Berlin or remote')+'</div>'+input('role','Job title',edit.title)+input('description','Job description',edit.description,'Paste the full role, responsibilities and requirements here.',11)+
 '<div class="actions">'+btn('extract','Fill from pasted text','outline')+'<label class="ocrUpload">Choose screenshot<input id="screenshot" type="file" accept="image/png,image/jpeg,image/webp"></label>'+btn('ocr','Read screenshot','outline')+'</div>'+
 (ai?'<p class="hint">Pasted text and pages without labelled job data go to OpenAI, which finds the fields. Your name, email addresses, phone numbers and links are removed first.</p>':'')+
 '<div id="postingPreview" aria-live="polite"></div><div class="actions">'+btn('preview','Preview scores','outline')+btn('post','Save & review','primary')+btn('back','Cancel')+'</div><div id="dup"></div></section></div>';
}
let tierFilter='visible', finderState, searchFilters, searchKind='daily', onlyNew=false, maxResults=12, sortMode='priority', pollTimer, filterOpen=false, scheduleOpen=false;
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
 return '<div class="webrow"><div><strong>Search other sites</strong><small>Search these sites directly. Connected alert leads appear separately in the scan.</small></div><select aria-label="Keyword for external sites" id="webterm">'+options+'</select></div><div class="outside" id="outside"></div>';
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
 'EnglishJobs.de':'https://englishjobs.de/in/berlin/'+enc(position),
 'Wellfound':'https://wellfound.com/location/berlin',
 'EURES':'https://europa.eu/eures/portal/jv-se/home?lang=en',
 'Berlin Startup Map':'https://startup-map.berlin/',
 'Company sites':'https://www.google.com/search?q='+enc('"'+position+'" '+city+' (inurl:careers OR inurl:jobs) -site:linkedin.com -site:glassdoor.com -site:stepstone.de')};
 q('#outside').innerHTML=Object.entries(links).map(([label,url])=>ext(url,label)).join('');
}
function emailControls(){
 const {mail:m,prefs:p}=finderState;
 if(!m.supported)return '<p>Connect email from the hosted Career Desk. This local copy only runs while it is open.</p>';
 return '<div class="mailPanel"><strong>Daily email</strong><p>'+(m.connected?'Connected to Google. '+(m.delivered?'Last sent on '+when(m.delivered)+'.':!p.enabled||p.emailEnabled===false?'Delivery paused.':'Delivery is pending.'):'Google sends the summary to your own address. Career Desk has no inbox access.')+'</p>'+
 (m.connected?'':('<details id="connectSteps" '+(m.active?'open':'')+'><summary>Connect Google</summary><p>Copy your private setup script. Open a new Google Apps Script project, replace the sample with the script, save it and run <b>install</b> once. Approve sending to yourself, connecting to this app and scheduling the delivery check. Keep the script private.</p><div class="actions">'+btn('copyMail',m.active?'Copy replacement script':'Copy private script','outline')+ext('https://script.google.com/home/projects/create','New Google script')+btn('checkMail','Check connection','quiet')+'</div><p role="status" id="mailHint"></p></details>'))+
 (m.connected&&m.delivered===today()&&p.enabled&&p.emailEnabled!==false?'<div class="actions">'+(m.copySent===today()?'<p>Scored copy sent today.</p>':m.copyRequested===today()?'<p>Scored copy queued for the next email check.</p>':btn('copyDigest','Email today’s scored results again','outline'))+'</div>':'')+
 (m.active?btn('stopMail','Disconnect email','quiet'):'')+'</div>';
}
function schedulePanel(){
 const p=finderState.prefs,m=finderState.mail;
 const title=p.enabled?'Daily at '+p.time+' · Berlin time':'Daily search is off';
 return '<details id="scheduleBox" class="scheduleBox" '+(scheduleOpen?'open':'')+'><summary>'+e(title)+'<span>'+(p.enabled?(m.connected?(p.emailEnabled===false?'Email paused':'Email on'):'Email setup'):'Settings')+'</span></summary>'+
 '<div class="scheduleBody"><div class="fields">'+toggle('autoScan','Daily search',p.enabled)+
 (m.connected?toggle('autoEmail','Email summary',p.emailEnabled!==false):'')+
 input('scanTime','Berlin time',p.time,'',0,'time')+'</div>'+
 (m.connected?'<p>Email follows your daily search. You can pause delivery and stay connected to Google.</p>':'')+
 '<p>Daily searches use the filters you save here. Searching now leaves that schedule unchanged. New roles are compared with earlier daily results.</p>'+
 '<div class="actions">'+btn('scheduleSave','Save daily settings','primary')+btn('restoreDaily','Use saved filters','quiet')+'</div>'+emailControls()+'</div></details>';
}
function rememberFilters(){
 if(!searchFilters||!q('#words'))return;
 searchFilters.keywords=val('words');
 searchFilters.excludeJunior=q('#hideJunior').checked;
}
function scheduleValues(){
 return {enabled:q('#autoScan').checked,time:val('scanTime'),emailEnabled:q('#autoEmail')?.checked};
}
function drawSearch(resetSchedule=false){
 if(!finderActive())return;
 const pending=!resetSchedule&&q('#autoScan')?scheduleValues():null;
 ui.close();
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
 '<p>Use commas for alternatives. Clear the role areas for a keyword-only search.</p>'+toggle('hideJunior','Hide internships, student and junior roles',f.excludeJunior)+'</details>'+
 '<div class="searchActions">'+btn('scan',icon('find')+' Search now','primary')+
 '<span>'+(n||c.companies.length)+' employer'+(n===1?'':'s')+' + '+c.boards.length+' job sources</span></div><p class="hintline">Required German and mandatory relocation are excluded. German up to B2 goes to Check. Preferred locations, optional German and unstated language have no penalty. Confirm flexible arrangements before applying. '+(c.boards.includes('Forwarded alerts')?'Forwarded alerts enabled.':'Email job alerts are off. They need a dedicated mailbox.')+(c.boards.includes('StepStone search')?' StepStone search is on.':'')+'</p>'+schedulePanel()+'</section>';
 q('#canvas').innerHTML='<div class="jobSearch">'+top('Start with your profile or select the areas you want to explore.',btn('add',icon('add')+'Add posting','outline'))+panel+
 '<details class="otherBox"><summary>Also search LinkedIn, Stepstone, Glassdoor &amp; more</summary><div class="otherSites">'+boardLinks()+'</div></details><div id="progress" role="status"></div><div id="report"></div></div>';
 if(pending){
   q('#autoScan').checked=pending.enabled;q('#scanTime').value=pending.time;
   if(q('#autoEmail')&&pending.emailEnabled!=null)q('#autoEmail').checked=pending.emailEnabled;
 }
 q('#words').maxLength=180;if(showOther)q('.otherBox').open=true;
 externalLinks(); progress(); drawReport();
}
function progress(){
 const area=q('#progress');if(!area)return;
 const r=finderState.running;
 const button=q('[data-act="scan"]');
 if(!r){
   ui.finish(button);
   area.innerHTML=finderState.error?'<p class="check">'+e(finderState.error)+'</p>':'';
   return;
 }
 const phase={details:'Reading postings…',duplicates:'Removing duplicates…',results:'Preparing results…'}[r.phase];
 const counting=!phase&&r.total>0;
 const label=phase||(counting?'Checking '+r.done+' / '+r.total:'Starting search…');
 ui.working(button,label,counting?r.done/r.total:null);
 area.textContent=(r.kind==='daily'?'Daily search':'Search')+' in progress. You can keep working.';
}
function drawReport(){
 const box=q('#report');if(!box)return;
 ui.close();
 const info=finderState, r=info.report;
 if(!r){
   if(info.running){box.innerHTML=ui.skeleton('jobs','Checking job sources…');return}
   box.innerHTML='<div class="starter"><h3>Ready to search</h3><p>Choose Search now to check '+e(new Intl.ListFormat('en-GB').format(['employer sites',...info.catalog.boards]))+'. Save the roles worth pursuing.</p></div>';return;
 }
 const skipped=r.sources.filter(s=>['failed','partial'].includes(s.status));
 const known=[...state.jobs,...(state.trash||[])];
 const available=hits.filter(j=>!Desk.dedup(known,j)),newCount=available.filter(j=>j.new).length;
 const pool=onlyNew?available.filter(j=>j.new):available.slice();
 const groups={visible:'Recommended & review',strong:'Strong',review:'Check',nearby:'Nearby',incomplete:'Incomplete',other:'Lower scores',excluded:'Excluded'};
 const belongs=(j,key)=>key==='visible'?(!j.tier||['strong','review'].includes(j.tier)):j.tier===key;
 const tabs='<div class="pills tiers"'+glide('tiers','Recommendation group')+'>'+Object.entries(groups).map(([k,name])=>choice('tier',name+' '+pool.filter(j=>belongs(j,k)).length,k,tierFilter===k,true)).join('')+'</div>';
 const shown=pool.filter(j=>belongs(j,tierFilter));
 if(sortMode==='priority')shown.sort((a,b)=>Number(b.tier==='strong')-Number(a.tier==='strong'));
 if(['match','fit','win'].includes(sortMode))shown.sort((a,b)=>(scoreData(b)[sortMode]??-1)-(scoreData(a)[sortMode]??-1));
 if(sortMode==='recent') shown.sort((a,b)=>(b.published||'').localeCompare(a.published||''));
 const stamp=when(r.at.slice(0,10))+' · '+r.at.slice(11);
 const source=(s)=>'<div><span>'+e(s.name)+(s.via==='Job board'?'':' · '+e(s.via))+'</span><span>'+({failed:'Unavailable',partial:'Partial · ',cached:'Cached · ',ok:''}[s.status]||'')+(s.status==='failed'?'':s.hits+' / '+s.count+' · '+(s.unique??0)+' new · '+(s.incomplete??0)+' incomplete')+(s.week?'<br>7 days · '+s.week.strong+' strong of '+s.week.new+' new · '+s.week.complete+'/'+s.week.runs+' complete':'')+'</span></div>';
 const list=shown.slice(0,maxResults).map(j=>{
   const a=Desk.assess(j);
   const posted=j.published?'Posted '+when(j.published):j.updated?'Updated '+when(j.updated):'First seen '+when(j.first);
   const warning=j.scores?.work?j.scores.checks?.[0]:a.issues[0]||j.scores?.checks?.[0]||a.checks.find(x=>x.startsWith('Check whether'));
   return '<article class="listing" data-index="'+hits.indexOf(j)+'"><div class="company">'+avatar(j)+'<strong>'+e(j.company)+'</strong>'+(j.new?'<span class="fresh">New</span>':'')+more(j,'listing',hits.indexOf(j))+'</div>'+
   '<h3>'+e(j.title)+'</h3><p>'+e(j.location)+' · '+e(j.source)+' · '+e(posted)+'</p>'+scoreStrip(j)+
   workplace(j)+'<div class="reasons">'+(j.tier?'<span>'+e(groups[j.tier])+'</span>':'')+j.tags.map(t=>'<span>'+e(t)+'</span>').join('')+'</div>'+
   (warning?'<p class="check">'+e(warning)+'</p>':'')+
   '<div class="actions">'+btn('keep',icon('saved')+'Save role','outline',hits.indexOf(j))+'</div>'+
   (info.catalog.feedback?'<details class="feedback" hidden><summary>'+e(j.feedback||'Give feedback')+'</summary><p>Feedback adjusts related categories by at most 8 points. Language and location feedback hides this role only.</p><div class="pills">'+[...info.catalog.feedback,'Undo'].map(t=>btn('vote',e(t),t===j.feedback?'pill chosen':'pill',hits.indexOf(j)+'|'+t)).join('')+'</div></details>':'')+
   '<details class="explain"><summary>Why it matches</summary>'+mustHaves(j)+match(j)+'</details>'+
   (j.description?'<details class="description"><summary>Read job description</summary><p class="posting">'+e(j.description)+'</p></details>':'<small>Open the posting to check the full requirements.</small>')+'</article>';
 }).join('');
 const changed=['focus','titles','places','companies','keywords','excludeJunior'].some(k=>JSON.stringify(searchFilters[k])!==JSON.stringify(r.filters[k]));
 const using=[...r.filters.places,...r.filters.focus,...r.filters.titles,...r.filters.companies,r.filters.keywords].filter(Boolean).join(' · ');
 box.innerHTML=(info.running?ui.skeleton('jobs','Updating results. Your previous results are below.'):'')+
 '<div class="between reportHeading"><h2>'+(r.kind==='daily'?'Daily results':'Search results')+'</h2>'+
 (info.manualAvailable&&info.dailyAvailable?btn('switchReport',r.kind==='daily'?'View manual search':'View daily results','quiet',r.kind==='daily'?'manual':'daily'):'')+'</div>'+
 '<div id="scanInfo"><span>'+stamp+' · '+Number(r.checked).toLocaleString('en-GB')+' jobs checked · '+(r.sources.length-skipped.length)+' of '+r.sources.length+' sources complete</span>'+
 '<details><summary>Search details'+(skipped.length?' · '+skipped.length+' incomplete':'')+'</summary><p>'+e(using)+'</p><p>'+r.duplicates+' saved or duplicate listings removed. Counts show matches before deduplication / jobs checked. Weekly totals cover the last seven calendar days of daily searches.</p><div class="sourceList">'+[...skipped,...r.sources.filter(s=>!skipped.includes(s))].map(source).join('')+'</div></details></div>'+
 (changed?'<p class="check">These results use different filters. Choose Search now to apply your changes.</p>':'')+
 '<div class="between resultBar"><div class="pills"'+glide('freshness','Results to show')+'>'+choice('allResults','All '+available.length,'',!onlyNew,true)+choice('newResults','New '+newCount,'',onlyNew,true)+'</div>'+
 '<select aria-label="Sort results" id="sortJobs">'+opts({priority:'Recommended first',fit:'Highest Fit',win:'Highest Win',match:'Highest Match',recent:'Newest posting'},sortMode)+'</select></div>'+
 tabs+scoreHelp(null)+(!r.baseline?'<p class="firstSearch">First search. New means first seen here, regardless of posting date.</p>':'')+
 (list||'<div class="starter"><h3>'+(!r.checked?'No listings could be checked':'No roles in this group')+'</h3><p>'+(!r.checked?'Check the sources above and try again later.':onlyNew?'Choose All to review previous matches.':'Try another group or check the sources above.')+'</p></div>')+
 (shown.length>maxResults?btn('moreResults','Show more roles','outline'):'');
}
let finderRequest=0;
function trackSearch(){
 clearTimeout(pollTimer);
 if(!finderState?.running||!finderActive())return;
 const request=finderRequest;
 pollTimer=setTimeout(async()=>{
   if(!finderActive()||request!==finderRequest)return;
   if(busy)return trackSearch();
   try{
    const reply=await api('search_status',{full:false});
    if(!finderActive()||request!==finderRequest)return;
    if(reply.running){Object.assign(finderState,reply);progress();trackSearch()}
    else {rememberFilters();await finder(true)}
   }catch(err){
    if(!finderActive()||request!==finderRequest)return;
    q('#progress').innerHTML='<p class="check">Waiting for the connection. Retrying…</p>';
    trackSearch();
   }
 },2000);
}
async function finder(keep=false,finishing=keep&&!!finderState?.running){
 clearTimeout(pollTimer);
 const request=++finderRequest;
 if(!keep)q('#canvas').innerHTML=ui.skeleton('jobs','Opening your job search…');
 try{
   const info=await api('search_status',{kind:searchKind});
   if(!finderActive()||request!==finderRequest)return;
   finderState=info;
   hits=info.report?.jobs||[];
   if(!searchFilters)searchFilters=copyFilters(info.prefs.filters);
   if(!keep&&info.running)searchKind=info.running.kind;
   if(keep){filterOpen=!!q('.narrow')?.open;scheduleOpen=!!q('#scheduleBox')?.open}
   if(keep&&!info.running)ui.finish(q('[data-act="scan"]'));
   drawSearch();trackSearch();
   q('#report').classList.add('handoff');
   if(finishing&&!info.running&&!info.error&&info.report)notice('Search complete. '+info.report.checked.toLocaleString('en-GB')+' jobs checked.');
 }catch(err){if(finderActive()&&request===finderRequest)q('#canvas').innerHTML='<p>'+e(err.message)+'</p>'+btn('go','Try again','primary','find')}
}
async function searchAction(a,id){
 rememberFilters();
 filterOpen=q('.narrow')?.open;scheduleOpen=q('#scheduleBox')?.open;
 if(['explain','description','feedback'].includes(a)){
   const panel=q('.listing[data-index="'+Number(id)+'"] .'+a);
   panel.hidden=false;panel.open=true;panel.querySelector('summary').focus();
   return;
 }
 if(a==='tier'){tierFilter=id;maxResults=12;return drawReport()}
 if(a==='vote'){
   const [index,reason]=id.split('|');
   const j=hits[Number(index)];
   const data=await api('search_feedback',{kind:finderState.report.kind,url:j.url,reason:reason==='Undo'?'':reason});
   finderState.report=data.report;hits=data.report.jobs;drawReport();
   return notice(reason==='Undo'?'Feedback removed.':'Feedback saved. You can undo it on the role.');
 }
 if(a==='clearAreas'){searchFilters.focus=[];return drawSearch()}
 if(a==='resetSearch'||a==='restoreDaily'){
   searchFilters=copyFilters(a==='resetSearch'?finderState.catalog.default:finderState.prefs.filters);
   filterOpen=false;return drawSearch();
 }
 if(a==='scan'){
   const reply=await api('search_now',{filters:searchFilters});
   searchKind='manual';onlyNew=false;maxResults=12;
   if(!reply.running)return finder(true,true);
   Object.assign(finderState,reply);progress();drawReport();trackSearch();return;
 }
 if(a==='switchReport'){searchKind=id;onlyNew=false;maxResults=12;return finder(true)}
 if(a==='moreResults'){maxResults+=12;return drawReport()}
 if(a==='allResults'||a==='newResults'){onlyNew=a==='newResults';maxResults=12;return drawReport()}
 if(a==='scheduleSave'){
   const reply=await api('search_settings',{filters:searchFilters,...scheduleValues()});
   Object.assign(finderState,reply);drawSearch(true);trackSearch();return notice(reply.prefs.enabled?'Daily search saved for '+reply.prefs.time+' Berlin time.':'Daily search paused.');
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
   const j={...newJob(),...hits[Number(id)],id:crypto.randomUUID()};delete j.scores;delete j.preferencePoints;delete j.feedback;delete j.tier;
   if(Desk.dedup(state.jobs,j)){drawReport();return notice('This role is already on your board.')}
   await saveJob(j);drawReport();return notice('Saved. Open Saved roles to review the job.');
 }
}

function evidenceImport(){
 const n=state.evidence?.length||0;
 return '<section><h3>Project evidence</h3><p>'+n+' additional projects indexed. Review claims before adding them to your private board. Projects without a claim stay out of drafts. Saved drafts stay unchanged.</p>'+
 '<input type="file" id="proofFile" aria-label="Private project evidence" accept=".json,application/json"><div class="actions">'+btn('previewProof','Review file')+'</div><div id="proofPreview"></div></section>';
}
function pictureImport(){
 return '<section><h3>Project pictures</h3><p>Pictures and details of your career projects for the Portfolio. Private chat can suggest the descriptions. Images stay out of drafts. Your backup does not contain it, so keep the file.</p>'+
 '<input type="file" id="pictureFile" aria-label="Private project pictures" accept=".json,application/json"><div class="actions">'+btn('savePictures','Save pictures')+'</div></section>';
}
async function savePictures(){
 const file=q('#pictureFile').files[0];
 if(!file||file.size>12e6)throw Error('Choose your project pictures file. It is a JSON file under 12 MB.');
 const {count}=await api('save_career_projects',{projects:JSON.parse(await file.text()).projects});
 projectText=pictures=renderGallery=null;view='stories';collection='career';render();
 notice(count+' career projects now have pictures.');
}
let pendingProof=null;
async function proofAction(action){
 if(action==='previewProof'){
   pendingProof=null;
   const file=q('#proofFile').files[0];
   if(!file||file.size>1500000)throw Error('Choose a project evidence JSON file under 1.5 MB.');
   const rows=Tailoring.pack(JSON.parse(await file.text()));
   const usable=Tailoring.sources(state.profile,rows);
   const claims=rows.filter(c=>c.claim&&usable.some(x=>x.id===c.id && (x.claim===c.claim||x.claim===c.claim+'.')));
   pendingProof={rows,revision:state.revision};
   q('#proofPreview').innerHTML='<p>'+claims.length+' usable claims from '+rows.length+' projects. Review the exact wording. Import replaces the supplemental index only.</p>'+
     '<details><summary>Review project claims</summary>'+rows.map(c=>'<p><b>'+e(c.name)+'</b><br>'+e(claims.includes(c)?c.claim:'Reference only')+(claims.includes(c)&&c.summary?'<br>'+e(c.summary):'')+(claims.includes(c)&&c.story?'<br>'+e(c.story):'')+(claims.includes(c)&&c.detail?'<br>Experience · '+e(c.anchor)+' → '+e(c.detail):'')+(claims.includes(c)&&c.skill?'<br>Skills · '+e(c.skill):'')+'</p>').join('')+'</details>'+
     (claims.length?btn('importProof','Approve and import','primary'):'');
   return;
 }
 if(!pendingProof||pendingProof.revision!==state.revision)throw Error('Review the project evidence file again.');
 await save({...state,evidence:pendingProof.rows});
 pendingProof=null;backups();notice('Project evidence saved. Existing drafts are unchanged.');
}
// The must-haves of the AI reading. The highlights and the letter are built around them. Empty without a reading.
const asked=j=>scoreData(j).reading?scoreData(j).requirements:[];
function draftingReport(){
 const j=active(), r=Tailoring.review(j,state.profile,draft,state.evidence,state.jobs,knowledge?.cv), read=asked(j).length>0;
 const later=!Object.values(ratings).some(x=>x.reading)||submitted(j)||r.needs.length||draft.tailoring?.version!==2?'':read?
  'These drafts were written before the AI read the posting. Choose Change evidence focus and Rebuild drafts to use its findings.':
  'There is no AI reading of this posting yet. Once it is there, rebuild the drafts to use its findings.';
 const answered=r.needs.filter(n=>n.where.length).length;
 const score=r.score==null?'Unrated':r.score+'/100';
 const keywords=kind=>r.rows.filter(x=>kind==='core'?!['optional','required'].includes(x.kind):x.kind===kind);
 const group=(kind,title)=>{
   const rows=keywords(kind);
   if(!rows.length)return '';
   return '<h4>'+title+'</h4>'+rows.map(t=>'<details class="proofTerm"><summary>'+e(t.name)+' · '+(t.found?'In CV':'Check evidence')+'</summary><p>'+e(t.quote)+'</p></details>').join('');
 };
 const missing=r.rows.filter(x=>x.kind==='required'&&!x.found).map(x=>x.name);
 const sources=r.refs.map((x,i)=>'<p><b>Highlight '+(i+1)+'</b> · '+e(x.name)+(x.verified?'':' · check edits')+'<br>'+e(x.matching.join(' · ')||'Check relevance')+'</p>').join('');
 return '<div class="between"><b>Document readiness</b><strong>'+score+'</strong></div>'+
 '<p class="muted">Local drafting check. Employers use their own criteria. Optional skills never lower this score.</p>'+
 (missing.length?'<p class="check">Required terms to verify · '+e(missing.join(', '))+'</p>':'')+
 (draft.tailoring?.version!==2&&active().draft?'<div class="actions">'+btn('previewDraft','Preview updated drafts','primary')+'</div><p>Save or download to replace your saved drafts. Go back to keep the originals.</p>':'')+
 r.flags.map(t=>'<p class="check">'+e(t)+'</p>').join('')+(later?'<p class="hint">'+later+'</p>':'')+
 (r.needs.length?'<details><summary>Must-haves of this posting · '+answered+' of '+r.needs.length+' answered</summary>'+
  r.needs.map(n=>'<p><b>'+e(n.label)+'</b>'+(n.status==='unclear'?' · partly proven':'')+'<br>'+e(n.where.join(' · ')||(n.status==='missing'?'Not in your profile, so not in the text':'Not in the text'))+'</p>').join('')+'</details>':'')+
 '<details><summary>CV coverage · '+r.core.hits+' of '+r.core.total+' core terms</summary>'+
 '<div class="draftMeasures">'+r.dimensions.map(([name,v])=>'<span>'+name+' <b>'+Math.round(v*100)+'%</b></span>').join('')+'</div>'+
 '<p>Required skills carry 30 points and core term coverage 25. Relevance, letter specificity and evidence links carry 15 each. Missing categories are omitted and weights rescaled. A term match cannot verify proficiency.</p>'+
 group('required','Required')+group('core','Responsibilities and skills')+group('optional','Optional')+
 Object.entries(r.samples).filter(([,v])=>v.length).map(([k,v])=>'<details><summary>'+({duties:'Responsibilities',skills:'Qualifications',optional:'Preferences',required:'Requirements'})[k]+' in the posting</summary>'+v.map(s=>'<p>'+e(s)+'</p>').join('')+'</details>').join('')+'</details>'+
 '<details><summary>Evidence and repetition · '+r.refs.filter(x=>x.verified).length+' linked highlights</summary>'+sources+
 '<p>Letter examples · '+e(r.matched.join(', ')||'Review sources')+'</p>'+
 '<p>Closest saved drafts by shared four-word phrases, after removing company and role from letters.</p>'+
 ['letter','cv'].map(k=>'<p>'+(k==='cv'?'Summary and highlights':'Letter')+' · '+(r.overlap[k+'Role']?r.overlap[k]+'% · '+e(r.overlap[k+'Role']):'No overlap found')+'</p>').join('')+'</details>';
}
let reviewTimer;
function refreshDraft(){
 if(mode!=='draft'||!q('#draftReview'))return;
 capture();
 const prev=[...q('#draftReview').querySelectorAll('details')].map(t=>t.open);
 q('#draftReview').innerHTML=draftingReport();
 q('#draftReview').querySelectorAll('details').forEach((t,i)=>t.open=!!prev[i]);
}
function trashPanel(){
 const rows=state.trash||[];
 return '<section id="trashPanel"><h3>Trash · '+rows.length+'</h3>'+
 '<p>Deleted entries stay in your private backup until you permanently delete them. They are excluded from reminders, analytics and application logs.</p>'+
 rows.map(j=>'<div class="trashEntry"><div><strong>'+e(j.company)+'</strong><br>'+e(j.title)+' · '+e(stages[j.stage])+(j.date?' · '+e(when(j.date)):'')+'</div>'+
 '<div class="actions">'+btn('restore','Restore','outline',j.id)+btn('purge','Delete permanently','danger',j.id)+'</div></div>').join('')+'</section>';
}
async function recordAction(action,id){
 const job=(action==='trash'?state.jobs:state.trash||[]).find(j=>j.id===id);
 if(!job)throw Error('Reload your board before changing this entry.');
 if(!allow())return;
 const label=job.title+' at '+job.company;
 if(action==='trash'&&!confirm('Move '+label+' to Trash? Its notes and drafts can be restored under Your data. This removes it from your application log. It does not withdraw an application with the employer.'))return;
 if(action==='purge'&&!confirm('Permanently delete '+label+' with its drafts and notes from Career Desk? This cannot be undone. Existing downloaded backups are unchanged.'))return;
 if(action==='restore'&&Desk.dedup(state.jobs,job)&&!confirm('A matching role is already on your board. Restore a separate entry with its original history?'))return;
 const reply=await api(action,{id,expected:state.revision});
 state=reply.state;ratings=reply.ratings;Desk.personalise(state.profile);
 dirty=false;edit=draft=null;selected=mode=term='';filter={};
 if(action==='restore'){openJob(state.jobs.find(j=>j.id===id));return notice('Entry restored with its original history.')}
 analysis.leave();view='backup';render();q('#trashPanel')?.scrollIntoView?.({block:'center'});
 notice(action==='trash'?'Moved to Trash. You can restore the entry below.':'Entry permanently deleted.');
}
function backups(){
 q('#canvas').innerHTML=top('Keep a personal copy of your workspace.',false)+'<section><h2>'+state.jobs.length+' records</h2><p>Download your career profile, job history, notes and saved drafts in one private JSON file. Use it to initialise an empty installation.</p>'+btn('backup','Download backup','primary')+'</section><section id="aiPanel"><h3>AI</h3><p>Loading…</p></section><section id="facts"><h3>Facts for scoring</h3><p>Loading…</p></section>'+
 '<section id="cvSkills"><h3>Skills in your CV</h3>'+(knowledge?'<p>The imported master supplies the skills for your 2027 CV. These lines apply to your original profile.</p>':'')+'<p>One line for each group. A line with “Tools” in its name stays in every CV. The others give way to lines that fit the posting better. New drafts use these lines, saved drafts keep theirs.</p>'+
 input('skillLines','Skill lines',Tailoring.skillRows(state.profile.sections).map(r=>r[1]).join('\n'),'',8)+'<div class="actions">'+btn('saveSkills','Save skills','primary')+'</div></section>'+trashPanel()+knowledgeImport()+evidenceImport()+pictureImport()+analysis.historyPanel()+'<section><h3>Privacy</h3><p>Searches request public job listings. Daily searches and delivery settings stay on this installation, separate from your backup. Google can deliver the daily summary without reading your inbox. '+'Drafts start from local rules. Private portfolio chat uses no AI. While AI is on, explicit OpenAI drafting actions, Check duplicates and the AI reading of postings send the text they need to OpenAI, without your name and contact details. Nothing is submitted to employers.</p><p>Keep your backup private and out of GitHub.</p></section>';
 drawAi();drawFacts();
}
// The switch between the app with AI and the app with its written rules only. At the monthly limit the server switches by itself.
async function drawAi(now){
 try{now||=await api('ai_status')}catch{now=null}
 const box=q('#aiPanel');if(!box)return;
 if(!now){box.innerHTML='<h3>AI</h3><p>Reload the page to see the status.</p>';return}
 ai=now.state==='on';paused=now.paused;
 const goesOn='The daily search, scores, email, drafts and PDFs go on with the written rules.';
 const text={
  on:'At '+e(now.limit)+' US dollars a month Career Desk switches to its version without AI by itself. '+goesOn,
  off:goesOn+' Only cloud drafting, the caseworker paragraph and the AI reading pause, so Fit comes from the written rules alone.',
  limit:'The '+e(now.limit)+' US dollars for '+e(now.month)+' are used up, so Career Desk switched to its version without AI. '+goesOn+' You do not have to do anything.',
  none:goesOn+' The setup guide shows how to add an OpenAI key.'}[now.state];
 box.innerHTML='<h3>AI · '+({on:'on',off:'off',limit:'paused until '+e(now.until),none:'not set up'})[now.state]+'</h3>'+
  (now.state==='none'?'':'<p><b>About '+now.usd.toFixed(2)+' of '+now.limit.toFixed(2)+' US dollars used in '+e(now.month)+'</b></p>')+'<p>'+text+'</p>'+
  (now.state==='on'||now.state==='off'?'<div class="actions">'+(ai?btn('aiSwitch','Switch AI off','outline','off'):btn('aiSwitch','Switch AI on','primary','on'))+'</div>':'')+
  (now.state==='none'?'':'<p><b>AI reading</b> · '+now.read+' postings read, '+now.waiting+' waiting. The AI compares each posting line by line with your CV, in the background. While AI is on, half of Fit comes from it. Reload the page to see new scores.</p>'+
   (now.read?btn('readings','Download reading results','outline'):''));
}
let facts=null;
async function drawFacts(){
 try{facts=(await api('facts')).facts}catch(err){facts=null}
 const box=q('#facts');if(!box)return;
 if(!facts){box.innerHTML='<h3>Facts for scoring</h3><p>Reload the page to see your facts.</p>';return}
 const number=(id,label,v,hint='')=>'<label>'+e(label)+'<input type="number" id="'+id+'" min="0" step="any" value="'+e(v??'')+'" placeholder="'+e(hint)+'"></label>';
 const ticks=(name,chosen)=>'<fieldset class="ticks"><legend>'+(name==='tools'?'Tools you use at work':'Languages besides English and German')+'</legend>'+facts.choices[name].map(x=>'<label><input type="checkbox" data-'+name+'="'+e(x)+'" '+(chosen.includes(x)?'checked':'')+'> '+e(name==='tools'?({sql:'SQL',sap:'SAP',n8n:'n8n','power bi':'Power BI'}[x]||x[0].toUpperCase()+x.slice(1)):x[0].toUpperCase()+x.slice(1))+'</label>').join('')+'</fieldset>';
 box.innerHTML='<h3>Facts for scoring</h3><p>These come from your CV. Every posting is compared with them. Correct a value if it is wrong and all scores update.</p><div class="fields">'+
  number('factLeading','Years leading people',facts.leading,'Not known')+number('factTeam','Largest team you led',facts.team)+
  '<label>Highest degree<select id="factLevel">'+opts({none:'None',bachelor:'Bachelor',master:'Master',doctorate:'Doctorate'},facts.level)+'</select></label>'+
  '<label>Direct profit and loss ownership<select id="factBudget">'+opts({no:'No',yes:'Yes'},facts.budget?'yes':'no')+'</select></label></div>'+
  '<details><summary>Languages and tools</summary>'+ticks('languages',facts.languages)+ticks('tools',facts.tools)+'</details>'+
  '<details><summary>Years by area of work</summary><p>Leave a field empty if you are not sure. Enter 0 for no experience. “Mentioned” means your CV names the area without dates.</p><div class="fields">'+facts.areas.map(a=>number('fact-'+a.id,a.name,a.years,a.shown?'Mentioned':'Not in your CV')).join('')+'</div></details>'+
  (facts.certificates.length?'<p>Certificates counted · '+e(facts.certificates.join(' · '))+'</p>':'')+
  '<div class="actions">'+btn('saveFacts','Save facts','primary')+'</div>';
}
async function saveFacts(){
 const number=id=>val(id)===''?null:Number(val(id));
 const ticked=name=>[...q('#facts').querySelectorAll('input[data-'+name+']')].filter(x=>x.checked).map(x=>x.dataset[name]);
 const values={leading:number('factLeading'),team:number('factTeam'),level:val('factLevel'),budget:val('factBudget')==='yes',
  languages:ticked('languages'),tools:ticked('tools'),areas:Object.fromEntries(facts.areas.map(a=>[a.id,number('fact-'+a.id)]))};
 const reply=await api('save_facts',{facts:values,expected:state.revision});
 state=reply.state;ratings=reply.ratings;Desk.personalise(state.profile);dirty=false;
 await drawFacts();notice('Facts saved. All scores are updated.');
}
let knowledge=null, portfolioRows=[], local, projectText=null;
function resetConversation(){
 local={locks:new Set(),history:[],matches:[],text:'',before:null};
 if(ai)chat=Assistant.newChat();
}
async function indexPortfolio(){
 if(!projectText){
  try{projectText=pictures||(await api('career_projects',{textOnly:true})).projects||{}}
  catch{projectText=null}
 }
 portfolioRows=Tailoring.portfolio(state.profile,projects(),projectText||{},state.evidence,knowledge,typeof projectTours==='function'?projectTours():new Map());
 Tailoring.setLibrary(portfolioRows);
}
function knowledgeImport(){
 return '<section><h3>Private CV and case studies</h3><p>'+
  (knowledge?'2027 master active · three highlights · '+knowledge.studies.length+' chapters. ':'Choose your prepared private JSON file. ')+
  'Stored separately on this installation. Keep your original file for recovery. New and rebuilt drafts use this CV. Search and scoring keep their current profile.</p>'+
  '<input type="file" id="knowledgeFile" aria-label="Private CV and case studies" accept=".json,application/json"><div class="actions">'+btn('saveKnowledge','Import private knowledge')+'</div></section>';
}
function portfolioPanel(){
 if(draft.tailoring?.version!==2)return '';
 if(knowledge&&!draft.tailoring.layout)return '<p>This saved CV predates your master. Rebuild drafts to use the 2027 format and private chat.</p>';
 const locks=local.locks, matches=local.matches;
 const lockButtons=draft.bullets.map((_,i)=>choice('localLock',(locks.has(i)?'Unlock ':'Lock ')+(i+1),String(i),locks.has(i))).join('');
 const cards=matches.map((x,k)=>{
  const buttons=draft.bullets.map((_,i)=>locks.has(i)?'':btn('localUse','Highlight '+(i+1),'outline',k+'-'+i)).join('');
  return '<div class="chatMessage assistant"><b>'+e((k+1)+'. '+(x.group==='Study'?x.tags[0]:x.group)+' · '+x.name)+'</b><p>'+e(x.claim)+'</p><div class="actions">'+buttons+
   btn('localLetter','Use in letter','outline',String(k))+'</div>'+
   (Tailoring.voice(x)!==x.claim?'<details><summary>Letter wording</summary><p>'+e(Tailoring.voice(x))+'</p></details>':'')+'</div>';
 }).join('');
 return '<div id="portfolioChat"><h3>Private portfolio chat</h3><p class="hint">Searches your sources in this browser. No AI or web lookup. '+
  projects().length+' GitHub projects · '+work().length+' career projects · '+(knowledge?knowledge.studies.length+' chapters · 2027 CV':'Add your master under Your data')+
  (projectText?'':' · Extra project descriptions unavailable')+'</p>'+
  '<div role="log" aria-live="polite">'+local.history.map(([q,a])=>'<p><b>'+e(q)+'</b><br>'+e(a)+'</p>').join('')+'</div>'+
  '<label>Ask for evidence<textarea id="portfolioPrompt" rows="2" maxlength="1200" placeholder="Show my AI automation projects or find a stronger example for this role">'+e(local.text)+'</textarea></label>'+
  '<div class="actions">'+btn('localAsk','Find evidence','primary')+['Best for this posting','AI automation','Customer service','Process excellence','Leadership','GitHub'].map(t=>btn('localAsk',t,'quiet',t)).join('')+'</div>'+
  '<div class="actions">'+lockButtons+(local.before?btn('localUndo','Undo local edit','outline'):'')+'</div>'+
  (cards?'<p>Review the figures and context. Older case studies can differ from the current CV. Use in letter inserts the excerpt before the closing paragraph.</p>'+cards+
    (matches.length>=draft.bullets.length-locks.size&&locks.size<draft.bullets.length?btn('localAll','Apply top matches to unlocked highlights','outline'):''):'')+'</div>';
}
// The examples that fit this posting better than the highlights of the imported CV. No AI, nothing is sent.
const betterMatches=()=>submitted(active())?[]:Tailoring.better(active(),state.profile,draft,state.evidence,local.locks);
function betterPanel(){
 const rows=betterMatches(), swapped=local.before&&local.swapped;
 if(!rows.length&&!swapped)return '';
 return '<div id="better"><h3>Better matches for this posting</h3>'+
  (swapped?'<div class="actions"><span>Highlight '+swapped+' is replaced.</span>'+btn('localUndo','Undo','outline')+'</div>':'')+
  (rows.length?'<p class="hint">Your highlights do not answer these must-haves yet. The examples come from your profile. No AI, nothing is sent.</p>':'')+
  rows.map(x=>'<div class="chatMessage assistant"><b>'+e(x.needs.join(' · '))+'</b><p>'+e(x.text)+'</p>'+
   (x.lost.length?'<p class="hint">Highlight '+(x.at+1)+' answers: '+e(x.lost.join(' · '))+'. That would no longer show.</p>':'')+
   '<div class="actions">'+btn('localBetter','Use instead of highlight '+(x.at+1),'outline',x.at+' '+x.id)+'</div></div>').join('')+'</div>';
}
function portfolioAction(a,id){
 capture();
 if(a==='localLock'){
  const i=Number(id);
  if(local.locks.has(i))local.locks.delete(i);else local.locks.add(i);
 }else if(a==='localAsk'){
  const prompt=id||val('portfolioPrompt').trim();
  if(!prompt)throw Error('Enter a topic or select a shortcut.');
  const pick=Tailoring.norm(prompt).match(/^(?:(?:use|show|select|choose|the|number|example|result) )*(first|second|third|fourth|fifth|[1-5])\b/);
  const number=pick&&(['first','second','third','fourth','fifth'].indexOf(pick[1])+1||Number(pick[1]));
  const matches=number&&local.matches.length?local.matches.slice(number-1,number):Tailoring.suggest(portfolioRows,prompt,active());
  local.matches=matches;local.text='';
  local.history=[...local.history,[prompt,matches.length?'I found '+matches.length+' source excerpts. Choose where to use them below.':'No matching passage. Try a project name, skill or outcome.']].slice(-4);
 }else if(a==='localUndo'){
  if(!local.before)return;
  if(JSON.stringify(draft)!==local.after&&!confirm('Also undo manual changes since this local edit?'))return;
  draft=local.before;local.before=null;dirty=true;
 }else if(a==='localBetter'){
  const x=betterMatches().find(m=>m.at+' '+m.id===id);
  if(!x)return materials(); // an edit changed the list, so the page shows the new one
  const next=structuredClone(draft);
  next.bullets[x.at]=x.text;next.tailoring.refs[x.at]=x.id;
  local.before=draft;local.after=JSON.stringify(next);local.swapped=x.at+1;draft=next;dirty=true;
  materials();q('#better [data-act="localUndo"]').focus({preventScroll:true});return;
 }else{
  const [k,i]=id.split('-').map(Number), item=local.matches[k];
  const next=structuredClone(draft), t=next.tailoring;
  if(a==='localLetter'){
   const passage=Tailoring.voice(item);
   if(next.letter.includes(passage)||next.letter.includes(item.claim))throw Error('This passage is already in your letter.');
   const parts=next.letter.split(/\n\n+/);
   const closing=parts.findLastIndex(p=>/^I would welcome|^I look forward/i.test(p));
   parts.splice(closing<0?Math.max(0,parts.length-1):closing,0,passage);
   next.letter=parts.join('\n\n');t.letterRefs=[...(t.letterRefs||[]),item.id];t.aiLetter=false;tab='letter';
  }else{
   const seen=new Set(next.bullets.filter((_,n)=>local.locks.has(n)));
   const choices=local.matches.filter(x=>!seen.has(x.claim));
   next.bullets.forEach((v,n)=>{
    if(local.locks.has(n)||a==='localUse'&&n!==i)return;
    const x=a==='localAll'?choices.shift():item;
    if(!x)throw Error('Find more distinct examples or lock another highlight.');
    next.bullets[n]=x.claim;t.refs[n]=x.id;
   });
   t.ai=false;tab='cv';
  }
  t.privateEdit=true;
  local.before=draft;local.after=JSON.stringify(next);local.swapped=0;draft=next;dirty=true;
 }
 materials();
}

function capture(){
 if(tab==='cv'){draft.tag=val('tag');draft.intro=val('intro');draft.bullets=draft.bullets.map((_,i)=>val('b'+i))}
 else draft[tab]=val(tab);
}
function materials(){
 const j=active();
 const focus={'':'Automatic · match this posting',...Object.fromEntries(Desk.themes.map(t=>[t.name,t.name]))};
 const tabs={cv:'CV',letter:'Cover letter'};
 // With the assistant on, each highlight shows the evidence behind it.
 const evidence=[...Tailoring.sources(state.profile,state.evidence),...Tailoring.references(draft)];
 const source=i=>{const x=Tailoring.sourceOf(draft.tailoring?.refs?.[i],evidence);return x?'<details class="source"><summary>Source · '+e(x.name)+'</summary><p>'+e(Tailoring.sourceText(x))+'</p></details>':''};
 q('#canvas').innerHTML='<div class="editor">'+goBack('Back to role')+'<h1>Application drafts</h1><p>'+e(j.company)+' · '+e(j.title)+'</p><section id="draftReview">'+draftingReport()+'</section><section class="draftPanel"><details class="regenerate"><summary>Change evidence focus · ' +e(draft.focus)+'</summary><p>Rebuilding replaces both drafts. Save any edits you want to keep first.</p><div class="inline"><label>Evidence focus<select id="focus">'+opts(focus,draft.tailoring?.chosen?draft.focus:'')+'</select></label>'+btn('regenerate','Rebuild drafts')+'</div></details><div class="tabs"'+glide('drafts','Application documents')+'>'+Object.entries(tabs).map(([id,t])=>choice('tab',t,id,id===tab)).join('')+'</div>'+
 portfolioPanel()+
 (knowledge&&!draft.tailoring?.layout?'':draft.tailoring?.privateEdit||local.locks.size?'<p>OpenAI editing is paused while private excerpts or locks are in use. Undo, unlock or rebuild to resume.</p>':ai?Assistant.panel(chat,draft,tab,{e,btn}):paused?'<p class="hint">'+e(paused)+'</p>':'')+
 (tab==='cv'?input('tag','Headline',draft.tag)+input('intro','Executive summary',draft.intro,'',4)+draft.bullets.map((t,i)=>input('b'+i,'Highlight '+(i+1),t,'',3)+source(i)).join('')+betterPanel()+'<details><summary>Review remaining CV sections</summary>'+Desk.pages(j,state.profile,draft).cv.slice(6+draft.bullets.length).map(r=>r.kind==='page'?'<hr>':'<p class="'+(r.kind==='section'?'eyebrow':'')+'">'+e(r.text)+'</p>').join('')+'</details>':input(tab,tabs[tab],draft[tab],'',tab==='letter'?18:10))+
 '<p>'+'Check the facts before downloading. After you apply, return to the role and set its stage to Applied.</p><div class="actions draftActions">'+btn('saveDraft','Save drafts','outline')+btn('pdf','Download '+(tab==='cv'?'CV':'letter')+' PDF','primary')+'</div></section><details><summary>Original posting</summary><p class="posting">'+e(j.description)+'</p></details></div>';
}
function openJob(j){
 view=closed.includes(j.stage)?'closed':['new','shortlisted'].includes(j.stage)?'saved':'active';
 selected=j.id;mode='role';filter={};term='';dirty=false;render();
}
function newJob(){return {screeningVersion:1,id:'',company:'',title:'',location:'',description:'',url:'',date:'',stage:'new',source:'Manual',note:'',fit:'',win:''}}
function allow(){return !dirty||confirm('Leave without saving these changes?')}
// Application reporting is a view over the tracker. Nothing is counted from
// discovery results, drafts, saved roles, reminders or estimated scores.
const analysis = (()=>{
 const outcomes={applied:'Applied',interview:'Interview',offer:'Offer',rejected:'Rejected',withdrawn:'Withdrawn'};
 const groups={'':'All statuses',open:'Open applications',...outcomes,closed:'Closed applications'};
 const periods={all:'All time',seven:'Last 7 days',thirty:'Last 30 days',month:'This month',previous:'Last month',recent:'Last 90 days',custom:'Custom dates'};
 const initial=()=>({period:'all',from:'',to:'',stage:'',text:'',part:null,limit:12,review:false,grain:'',running:false,metric:'fit',includeEstimates:false,reach:'',band:'',firm:'',label:'',allFirms:false});
 let f=initial(),editing=null,preview=false;
 let own=null,built=''; // the note with its two paragraphs, and the message before any change by hand
 const dateOK=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s&&s<=today();
 const named=j=>!['','position not named in email','unknown','unknown role','title unknown','role unknown','position unknown','n/a','tbd'].includes(j.title.trim().toLowerCase().replace(/\s+/g,' '));
 const reportable=j=>dateOK(j.date)&&j.company.trim()&&named(j);
 const match=j=>Desk.norm(j.company+' '+j.title+' '+j.location).includes(Desk.norm(f.text));
 const applicable=()=>state.jobs.filter(j=>Object.hasOwn(outcomes,j.stage));
 // Pull only known analysis fields from a matching private board snapshot.
 // The original file is parsed in the browser. Notes and posting text never go to the server.
 const rounds={1:'Applied',2:'First conversation',3:'Hiring manager',4:'Assignment / case',5:'Panel / final',6:'Offer'};
 const discipline={strong:'Strong',adjacent:'Adjacent',mismatch:'Mismatch'};
 const milestone=j=>Math.max(j.stage==='offer'?6:j.stage==='interview'?2:0,
   Object.hasOwn(rounds,j.furthest)?Number(j.furthest):0);
 const progressField=j=>'<label>Furthest stage reached<select id="furthest"><option value="">Unknown</option>'+
   opts(rounds,String(milestone(j)||''))+'</select></label>';
 let planned=null;
 const historyPanel=()=>'<section><h3>Import application history</h3><p>Choose a Job Match Board backup or a reviewed classification file. Only empty fields on matching records can be filled. Interview history requires a matching application date.</p>'+
    '<input aria-label="Job Match Board backup" type="file" id="oldBoard" accept=".json,application/json"><div class="actions">'+btn('previewHistory','Check history')+'</div><div id="historyCheck" role="status"></div></section>';
 async function historyAction(a){
  const box=q('#historyCheck');
  if(a==='previewHistory'){
   planned=null;box.textContent='';
   const file=q('#oldBoard').files[0];
   if(!file||file.size>24000000)throw Error('Choose a Job Match Board JSON backup under 24 MB.');
   const old=JSON.parse(await file.text());
   if(!Array.isArray(old.jobs))throw Error('Choose a Job Match Board backup.');
   const labelsOnly=old.kind==='reviewed-roles-v1';
   const byId=new Map(old.jobs.map(j=>[j.id,j]));
   if(byId.size!==old.jobs.length)throw Error('The old board contains duplicate IDs.');
   let count=0,stages=0,roles=0,fits=0;
   const jobs=state.jobs.map(j=>{
    const src=byId.get(j.id);
    if(!src||!named(j)||(!labelsOnly&&(!Object.hasOwn(outcomes,j.stage)||!reportable(j)))||j.date!==src.appliedOn||
     j.company.trim()!==String(src.company).trim()||j.title.trim()!==String(src.title).trim())return j;
    const patch={},code=String(src.ai?.pillar||'').split(' ')[0];
    if(!labelsOnly&&!j.furthest&&Number.isInteger(src.furthest)&&Object.hasOwn(rounds,src.furthest)&&src.furthest>=milestone(j)){patch.furthest=src.furthest;stages++}
    if(!j.pillar&&Object.hasOwn(pillars,code)){patch.pillar=code;roles++}
    if(!j.discipline&&typeof src.ai?.disciplineFit==='string'&&Object.hasOwn(discipline,src.ai.disciplineFit)){patch.discipline=src.ai.disciplineFit;fits++}
    if(!Object.keys(patch).length)return j;
    if(labelsOnly)for(const key of ['pillar','discipline']){
     if(patch[key]&&['board','title','posting'].includes(src[key+'Source']))patch[key+'Source']=src[key+'Source'];
    }
    count++;return {...j,...patch};
   });
   if(!count){box.textContent='No missing fields on matching applications.';return}
   planned={jobs,count,revision:state.revision};
   box.innerHTML='<p>'+count+(labelsOnly?' matching roles':' matching applications')+' · '+stages+' stages · '+roles+' role categories · '+fits+' discipline ratings. Dates, statuses and scores stay unchanged.</p>'+btn('applyHistory',labelsOnly?'Save reviewed labels':'Add verified history','primary');
   return;
  }
  if(!planned||planned.revision!==state.revision)throw Error('Check the backup again before adding history.');
  const {jobs,count}=planned;
  await save({...state,jobs});planned=null;
  view='analysis';f=initial();render();notice('Updated '+count+' matching records.');
 }
 // Suggestions are derived from the work, never from a score, employer or outcome.
 function suggest(j){
  if(!named(j))return {};
  const title=Desk.norm(j.title),body=Desk.norm(j.description);
  function identify(t){
   if(/\b(software engineer\w*|engineering manager|machine learning engineer|data scientist|entwickler\w*)\b/.test(t))return ['P4','mismatch'];
   if(/\b(ai|ki|genai|artificial intelligence|machine learning|automation|automatisierung|digital transformation)\b/.test(t)){
    const direct=/\b(enablement|adoption|transformation|consultant|governance|automation|integration|operations)\b/.test(t);
    return ['P4',direct?'strong':'adjacent'];
   }
   if(/\b(lean|six sigma|kaizen|opex|continuous improvement|process|prozess\w*|operati\w+ excellence|quality management|customer (excellence|journey))\b/.test(t))return ['P3','strong'];
   if(/\b(people|culture|talent|human resources|organi[sz]ational development|personalentwicklung|learning development)\b/.test(t))return ['P5','adjacent'];
   if(/\b(program(me)?s?|pmo|project\w*|projekt\w*|portfolio|delivery lead|engagement manager)\b/.test(t))return ['P2','strong'];
   if(/\b(customer service|customer support|customer experience|customer operations|contact cent(?:er|re)|kundenservice)\b/.test(t))return [/\b(head|director|vp)\b/.test(t)?'P1':'P3','strong'];
   if(/\b(strateg\w*|business operations|operating model|business transformation|operations|geschaeftsfuehrung)\b/.test(t))return ['P1','adjacent'];
   return null;
  }
  const found=identify(title);
  const [pillar,discipline]=found||identify(body)||['',''];
  return {pillar,discipline,source:found?'title':'posting'};
 }
 const groupsByKey={pillar:pillars,discipline};
 const valueFor=(j,key)=>Object.hasOwn(groupsByKey[key],j[key])?j[key]:suggest(j)[key]||'';
 const matchesLabel=(j,id)=>{const [key,k]=id.split('|');return valueFor(j,key)===k};
 const labelText=id=>{const [key,k]=id.split('|');return groupsByKey[key][k]||'Needs review'};
 function details(j){
  const guess=suggest(j);
  const text=(key)=>groupsByKey[key][valueFor(j,key)]||'Needs review';
  const field=(key,label)=>{
   const source={board:'Original board',title:'Reviewed by title',posting:'Reviewed with posting notes',manual:'Your choice'};
   const saved=Object.hasOwn(groupsByKey[key],j[key]);
   const why=saved?(source[j[key+'Source']]||'Original board'):guess[key]?'Suggested from '+guess.source:'More information needed';
   const auto=groupsByKey[key][guess[key]];
   return '<label>'+label+'<select id="label-'+key+'">'+opts({'':auto?'Auto · '+auto:'Review later',...groupsByKey[key]},saved?j[key]:'')+'</select><small>'+e(why)+'</small></label>';
  };
  return '<details class="classify"><summary>'+e(text('pillar'))+' · '+e(text('discipline'))+' discipline fit</summary><div class="fields">'+field('pillar','Role category')+field('discipline','Discipline fit')+'</div><p>Strong means direct experience, adjacent means transferable experience and mismatch means a different discipline. These private labels do not change your scores.</p></details>';
 }
 function saveLabels(j){
  for(const key of Object.keys(groupsByKey)){
   const value=val('label-'+key);
   if(!value){delete j[key];delete j[key+'Source']}
   else if(value!==j[key]){j[key]=value;j[key+'Source']='manual'}
  }
 }

 const day=n=>new Date(n).toISOString().slice(0,10);
 const time=s=>Date.parse(s+'T00:00:00Z'),unit=86400000;
 const short=s=>new Date(time(s)).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
 const monthStart=(s,n)=>{const t=new Date(time(s));t.setUTCDate(1);t.setUTCMonth(t.getUTCMonth()+n);return day(t)};
 const inside=(j,r)=>j.date>=r.start&&j.date<=r.end;
 function bounds(rows){
  const t=today(),first=t.slice(0,8)+'01';
  if(f.period==='seven'||f.period==='thirty')return {start:days(f.period==='seven'?-6:-29),end:t};
  if(f.period==='month')return {start:first,end:t};
  if(f.period==='previous')return {start:monthStart(t,-1),end:day(time(first)-unit)};
  if(f.period==='recent')return {start:days(-89),end:t};
  if(f.period==='custom')return {start:f.from,end:f.to};
  return {start:rows.map(j=>j.date).sort()[0]||first,end:t};
 }
 function model(){
  const all=applicable(),valid=all.filter(reportable),missing=all.filter(j=>!reportable(j));
  const period=bounds(valid);
  const invalid=!dateOK(period.start)||!dateOK(period.end)||period.start>period.end||time(period.end)-time(period.start)>366*35*unit;
  const dated=invalid?[]:valid.filter(j=>inside(j,period));
  const base=(f.review?missing:dated).filter(match).filter(j=>f.review||(inBand(j)&&(!f.label||matchesLabel(j,f.label))&&(!f.firm||j.company.trim().toLowerCase()===f.firm.trim().toLowerCase())&&(!f.reach||milestone(j)>=Number(f.reach))));
  const filtered=base.filter(j=>!f.stage||(f.stage==='open'?submitted(j):f.stage==='closed'?closed.includes(j.stage):j.stage===f.stage));
  const range=f.part||period;
  const rows=filtered.filter(j=>f.review||inside(j,range)).sort((a,b)=>b.date.localeCompare(a.date)||a.company.localeCompare(b.company));
  return {period,range,invalid,missing,base,filtered,rows};
 }
 const labelRange=r=>when(r.start)+' – '+when(r.end);
 const metrics={match:'Match',fit:'Fit',win:'Win'};
 const colors={match:'#3264aa',fit:'#087864',win:'#8054ad'};
 const sum=values=>values.reduce((a,b)=>a+b,0);
 const mean=values=>values.length?sum(values)/values.length:null;
 const display=v=>v==null?'–':v.toFixed(1);
 const ratio=(n,d)=>d?(n*100/d).toFixed(1)+'%':'–';
 const scored=(j,k)=>{
  const score=scoreData(j);
  if(score.provisional&&!f.includeEstimates)return null;
  const raw=score[k];
  if(typeof raw!=='number'&&(typeof raw!=='string'||!raw.trim()))return null;
  const n=Number(raw);
  return Number.isFinite(n)&&n>=0&&n<=100?n:null;
 };
 const values=(rows,k)=>rows.map(j=>scored(j,k)).filter(v=>v!==null);
 const employers=rows=>{
  const list=new Map();
  for(const j of rows){
   const key=j.company.trim().toLowerCase();
   if(!list.has(key))list.set(key,[]);
   list.get(key).push(j);
  }
  return [...list.values()].sort((a,b)=>b.length-a.length||a[0].company.localeCompare(b[0].company));
 };
 const presets={day:'Day',week:'Week',month:'Month'};
 const optionsBar=(a,choices,v)=>'<div class="axSwitch"'+glide(a,{anMetric:'Score',anMode:'Counting method',anGrain:'Time interval'}[a])+'>'+Object.entries(choices).map(([k,t])=>
  '<button type="button" data-act="'+a+'" data-id="'+k+'" aria-pressed="'+(v===k)+'">'+t+'</button>').join('')+'</div>';
 function buckets(period,rows,kind){
  const {start,end}=period;
  let cursor=start,result=[];
  const sorted=rows.slice().sort((a,b)=>a.date.localeCompare(b.date));
  let i=0;
  while(cursor<=end){
   const t=new Date(time(cursor));
   const last=kind==='month'?day(time(monthStart(cursor,1))-unit):
     kind==='week'?day(time(cursor)+unit*((7-t.getUTCDay())%7)):cursor;
   const stop=last>end?end:last;
   const first=i;
   while(i<sorted.length&&sorted[i].date<=stop)i++;
   const caption=kind==='month'?t.toLocaleString('en-GB',{month:'short',timeZone:'UTC',...(start.slice(0,4)!==end.slice(0,4)?{year:'2-digit'}:{})}):short(cursor);
   result.push({start:cursor,end:stop,caption,count:i-first,rows:sorted.slice(first,i),total:i});
   cursor=day(time(stop)+unit);
  }
  return result;
 }
 const mark=(b,value)=>'<button type="button" class="anBar" data-act="anBar" data-id="'+b.start+'|'+b.end+'" title="'+e(value)+'" aria-label="'+e(value)+'" aria-pressed="'+(f.part?.start===b.start&&f.part?.end===b.end)+'">';
 function activity(m){
  const span=1+Math.round((time(m.period.end)-time(m.period.start))/unit);
  const allowed=span>3650?{month:'Month'}:span>730?{week:'Week',month:'Month'}:presets;
  const kind=allowed[f.grain]?f.grain:(span<=31?'day':span<=210?'week':'month');
  const weeks=1+Math.floor((span-1+(new Date(time(m.period.start)).getUTCDay()+6)%7)/7);
  const month=s=>Number(s.slice(0,4))*12+Number(s.slice(5,7));
  const months=1+month(m.period.end)-month(m.period.start);
  const bins=buckets(m.period,m.filtered,kind),n=m.filtered.length;
  const peak=Math.max(1,...bins.map(b=>b.count));
  const axis=bins.length>9?Math.ceil(bins.length/8):1;
  const cadence=[['day',span],['week',weeks],['month',months]].map(([k,d])=>
   '<div><strong>'+display(n/d)+'</strong><span> / '+k+'</span><small>'+d+' calendar '+k+(d===1?'':'s')+'</small></div>').join('');
  const bars=bins.map((b,i)=>{
   const name=labelRange(b)+' · '+b.count+' applications · '+b.total+' cumulative';
   return mark(b,name)+'<span class="anPlot"><b>'+(b.count||'')+'</b><i style="height:'+(118*b.count/peak)+'px"></i></span><small>'+
   (i%axis?'':b.caption)+'</small></button>';
  }).join('');
  const width=Math.max(280,bins.length*(bins.length>9?23:46));
  const points=bins.map((b,i)=>[(i+.5)*width/bins.length,150-120*b.total/Math.max(1,n)]);
  const path=points.map(p=>p.join(',')).join(' ');
  const running='<svg class="axRunning" viewBox="0 0 '+width+' 155" preserveAspectRatio="none" aria-hidden="true">'+
   '<polygon points="0,150 '+path+' '+width+','+points.at(-1)[1]+' '+width+',150" fill="#def4eb"/>'+
   '<polyline points="0,150 '+path+' '+width+','+points.at(-1)[1]+'" fill="none" stroke="#087864" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>';
  const totalBars=f.running?bins.map((b,i)=>mark(b,labelRange(b)+' · '+b.count+' applications · '+b.total+' cumulative')+
    '<span class="anPlot"><b>'+(i%axis&&i!==bins.length-1?'':b.total)+'</b><i style="height:'+(5+120*b.total/Math.max(1,n))+'px"></i></span><small>'+(i%axis?'':b.caption)+'</small></button>').join(''):'';
  return '<section class="axActivity"><div class="between"><h3>Applications over time</h3>'+optionsBar('anGrain',allowed,kind)+'</div>'+
   '<div class="axChartChoice">'+optionsBar('anMode',{count:'Count',total:'Cumulative'},f.running?'total':'count')+'<small>'+n+' submitted · '+labelRange(m.period)+'</small></div>'+
   '<div class="anScroll"><div class="anTrend'+(f.running?' axLine':'')+'" style="min-width:'+width+'px">'+(f.running?running+totalBars:bars)+'</div></div>'+
   '<div class="axPace">'+cadence+'</div><p>Includes quiet and partial periods. Weeks start on Monday. Select a period to see its log.</p></section>';
 }
 function outcomesPlot(m){
  const rows=m.base.filter(j=>!f.part||inside(j,f.part)),n=rows.length;
  let offset=0;
  const stops=[];
  const mix=Object.entries(outcomes).map(([k,label],i)=>{
   const count=rows.filter(j=>j.stage===k).length,pct=n?count*100/n:0;
   const color=['#157e6d','#4376b6','#789d47','#c6745f','#9a8db6'][i];
   if(count)stops.push(color+' '+offset+'% '+(offset+pct)+'%');
   offset+=pct;
   return '<button type="button" class="anSegment an-'+k+'" data-act="anStatus" data-id="'+k+'" aria-pressed="'+(k===f.stage)+'"><i style="background:'+color+'"></i><span>'+label+'</span><b>'+count+'</b><small>'+ratio(count,n)+'</small></button>';
  }).join('');
  const open=rows.filter(submitted).length;
  return '<section class="axOutcome"><div class="between"><h3>Current status</h3><small>All statuses</small></div><div class="axRing" style="background:'+
   (n?'conic-gradient('+stops.join(',')+')':'#e9efed')+'"><div><strong>'+n+'</strong><small>submitted</small></div></div>'+
   '<div class="anMix">'+mix+'</div><div class="axSplit">'+btn('anStatus',open+' open','quiet','open')+btn('anStatus',(n-open)+' closed','quiet','closed')+'</div></section>';
 }
 function kpis(rows){
  const n=rows.length;
  return '<div class="anStats"><button type="button" class="anKpi axTotal" data-act="anJump" data-id="anLog"><span>Submitted '+icon('next')+'</span><b>'+n+'</b><small>'+employers(rows).length+' employers · '+new Set(rows.map(j=>j.date)).size+' active days</small></button>'+
   Object.entries(metrics).map(([k,name])=>{
    const v=values(rows,k),avg=mean(v);
    return '<div class="anKpi axScore" style="--key:'+colors[k]+'"><span>Average '+name+'</span><b>'+display(avg)+'<span> / 100</span></b><i><em style="width:'+(avg||0)+'%"></em></i><small>'+v.length+' of '+n+' included</small></div>';
   }).join('')+'</div>';
 }
 function lines(rows,range){
  const span=(time(range.end)-time(range.start))/unit+1;
  const kind=span<=10?'day':span<=70?'week':'month';
  const bins=buckets(range,rows,kind);
  const x=i=>bins.length===1?238:39+i*397/(bins.length-1);
  const y=v=>172-v*1.48;
  const legend=Object.entries(metrics).map(([k,t])=>'<span style="--key:'+colors[k]+'">'+t+'</span>').join('');
  let data=[0,25,50,75,100].map(v=>'<text x="27" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text><path d="M37 '+y(v)+' H439" stroke="#e1ebe8"/>').join('');
  data+=bins.map((b,i)=>i%Math.ceil(bins.length/7)?'':'<text x="'+x(i)+'" y="194" text-anchor="middle">'+b.caption+'</text>').join('');
  for(const [k,t] of Object.entries(metrics)){
   let path='',dots='',previous=false;
   for(const [i,b] of bins.entries()){
    const v=values(b.rows,k),avg=mean(v);
    if(avg===null){previous=false;continue}
    const xx=x(i),yy=y(avg);
    path+=(previous?'L':'M')+xx+' '+yy;
    dots+='<circle cx="'+xx+'" cy="'+yy+'" r="4.3" stroke="white" stroke-width="1.4" fill="'+colors[k]+'"><title>'+labelRange(b)+' · '+t+' '+display(avg)+' ('+v.length+' scored)</title></circle>';
    previous=true;
   }
   if(path)data+='<path d="'+path+'" stroke="'+colors[k]+'" fill="none" stroke-width="2.6" stroke-linejoin="round"/>'+dots;
  }
  return '<section id="axScores"><div class="between"><h3>Average scores by '+kind+'</h3><div class="axLegend">'+legend+'</div></div>'+
   '<svg class="axPlot" viewBox="0 0 468 208" role="img" aria-label="Match, Fit and Win averages by application '+kind+'">'+data+'</svg><p>Gaps mean no score was available. Win measures competitive standing out of 100. Offer rate appears in the funnel.</p></section>';
 }
 function scatter(rows){
  const pairs=rows.filter(j=>scored(j,'fit')!==null&&scored(j,'win')!==null);
  const xx=v=>42+3.98*v,yy=v=>175-1.54*v;
  let grid=[0,25,50,75,100].map(v=>'<path d="M42 '+yy(v)+' H440 M'+xx(v)+' 21 V175" stroke="#e1ebe8"/><text x="32" y="'+(yy(v)+4)+'" text-anchor="end">'+v+'</text><text x="'+xx(v)+'" y="192" text-anchor="middle">'+v+'</text>').join('');
  grid+='<path d="M'+xx(65)+' 21V175 M42 '+yy(45)+'H440" fill="none" stroke="#88a8a0" stroke-dasharray="4 4"/><text x="8" y="10">Win</text><text x="240" y="207" text-anchor="middle">Fit</text>';
  const plotted=pairs.map(j=>{
   const fit=scored(j,'fit'),win=scored(j,'win');
   return '<circle cx="'+xx(fit)+'" cy="'+yy(win)+'" r="4.7" fill="'+(fit>=65&&win>=45?'#087864':fit>=65?'#c37837':'#3767a5')+'" fill-opacity=".85" stroke="white" stroke-width="1"><title>'+e(j.company+' · '+j.title)+' · Fit '+fit+' · Win '+win+'</title></circle>';
  }).join('');
  return '<section><div class="between"><h3>Fit vs Win</h3><small>'+pairs.length+' scored pairs</small></div>'+
   (pairs.length?'<svg class="axPlot" viewBox="0 0 468 212" role="img" aria-label="Fit on the horizontal axis and Win on the vertical axis">'+grid+plotted+'</svg>':'<div class="axEmpty">No applications have both scores here.</div>')+
   '<div class="axPair">'+btn('anBand',pairs.filter(j=>scored(j,'fit')>=65&&scored(j,'win')>=45).length+' strong on both','quiet','both')+
   btn('anBand',pairs.filter(j=>scored(j,'fit')>=65&&scored(j,'win')<45).length+' strong Fit, lower Win','quiet','stretch')+'</div><p>Guide lines show Fit 65 and Win 45. Select a group to review those roles.</p></section>';
 }
 const bands={'':'All scores',strong:'Fit 65+',both:'Fit 65+ and Win 45+',stretch:'Fit 65+ and Win below 45',low:'Fit below 65',missing:'Missing Win'};
 function inBand(j){
  const fit=scored(j,'fit'),win=scored(j,'win');
  return !f.band||(f.band==='strong'&&fit>=65)||(f.band==='low'&&fit!==null&&fit<65)||
   (f.band==='both'&&fit>=65&&win>=45)||(f.band==='stretch'&&fit>=65&&win!==null&&win<45)||
   (f.band==='missing'&&win===null);
 }
 const meter=(label,count,n,tone,a='',id='')=>{
  const inner='<span>'+e(label)+'</span><i><em style="width:'+(n?count*100/n:0)+'%;background:'+tone+'"></em></i><b>'+count+'</b>';
  return a?btn(a,inner,'axMeter',id):'<div class="axMeter">'+inner+'</div>';
 };
 function funnel(rows){
  const tracked=rows.filter(milestone),n=tracked.length;
  const count=i=>tracked.filter(j=>milestone(j)>=i).length;
  const stages=Object.entries(rounds).map(([v,t])=>meter(t,count(+v),n,'#0c8270','anReach',v)).join('');
  return '<section id="axFunnel"><div class="between"><h3>Application funnel</h3><small>'+n+' of '+rows.length+' tracked</small></div>'+
   '<div class="axRates"><div><strong>'+ratio(count(2),n)+'</strong> conversation rate</div><div><strong>'+ratio(count(6),n)+'</strong> offer rate</div></div>'+
   stages+'<p>Furthest stage reached or higher. Rates use '+n+' applications with a known stage. '+(rows.length-n)+' unknown. Select a stage to see its log.</p></section>';
 }
 function distribution(rows){
  const v=values(rows,f.metric);
  const bars=[[80,101],[65,80],[50,65],[30,50],[0,30]].map(([lo,hi])=>
    meter(lo+'–'+Math.min(100,hi-1),v.filter(x=>x>=lo&&x<hi).length,v.length,colors[f.metric])).join('');
  return '<section><div class="between"><h3>Score distribution</h3>'+optionsBar('anMetric',metrics,f.metric)+'</div><div class="axRates"><div><strong>'+display(mean(v))+'</strong> average</div><div><strong>'+(v.length?Math.max(...v):'–')+'</strong> highest</div></div>'+
   bars+'<p>'+v.length+' scored · '+(rows.length-v.length)+' excluded. Score charts use the selected evidence level.</p></section>';
 }
 function dimensions(rows){
  const make=(key,choices)=>Object.entries({...choices,'':'Needs review'}).map(([k,t])=>[t,rows.filter(j=>valueFor(j,key)===k).length,k])
    .filter(([,n])=>n).sort((a,b)=>b[1]-a[1]).map(([t,n,k])=>meter(t,n,rows.length,k?'#386da3':'#aa6a1e','anLabel',key+'|'+k)).join('');
  const firms=employers(rows);
  const byCompany=firms.slice(0,f.allFirms?firms.length:6).map(group=>{
   const name=group[0].company;
   return btn('anFirm','<span>'+e(name)+'</span><b>'+group.length+'</b>'+Object.keys(metrics).map(k=>'<span>'+display(mean(values(group,k)))+'</span>').join(''),'axFirm',name);
  }).join('');
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const activity=days.map((d,i)=>rows.filter(j=>(new Date(time(j.date)).getUTCDay()+6)%7===i).length);
  return '<div class="anCharts axEqual"><section id="axEmployers"><div class="between"><h3>Employers</h3><small>Average scores</small></div>'+
   '<div class="axFirm"><span>Employer</span><span>Sent</span><span>Match</span><span>Fit</span><span>Win</span></div>'+byCompany+
   (firms.length>6?btn('anFirms',f.allFirms?'Show fewer':'Show all '+firms.length+' employers','quiet'):'')+'<p>Select a company to filter the dashboard.</p></section>'+
   '<section class="axRoles"><div class="between"><h3>Role categories</h3><small>Select a bar to see roles</small></div>'+make('pillar',pillars)+'<h3>Discipline fit</h3>'+make('discipline',discipline)+'<p>Discipline fit compares the work with your experience. Open a row to check or change its labels. Scores stay separate.</p></section></div>'+
   '<section class="axWeek"><h3>Applications by weekday</h3><div>'+days.map((d,i)=>'<div><span>'+d+'</span><b>'+activity[i]+'</b><i><em style="width:'+100*activity[i]/Math.max(...activity,1)+'%"></em></i></div>').join('')+'</div></section>';
 }
 function charts(m){
  const filtered=f.stage||f.band||f.text||f.part||f.reach||f.firm||f.label;
  const chips=[f.part?labelRange(f.part):'',f.stage?groups[f.stage]:'',f.band?bands[f.band]:'',f.reach?rounds[f.reach]+' or higher':'',f.firm,f.label?labelText(f.label):''].filter(Boolean).map(e).join(' · ');
  const info=filtered?'<div class="axRange"><span>'+chips+(f.text?(chips?' · ':'')+'Search “'+e(f.text)+'”':'')+'</span>'+btn('anClear','Clear filters','quiet')+'</div>':'';
  const provisional=m.rows.filter(j=>scoreData(j).provisional).length;
  const coverage=provisional?'<p class="anFoot">'+provisional+' provisional '+(provisional===1?'entry':'entries')+(f.includeEstimates?' included in':' excluded from')+' score charts and averages.</p>':'';
  return info+kpis(m.rows)+coverage+'<div class="anCharts">'+activity(m)+outcomesPlot(m)+'</div>'+
   (m.rows.length?'<div class="anCharts axEqual">'+lines(m.rows,m.range)+scatter(m.rows)+'</div><div class="anCharts axEqual">'+funnel(m.rows)+distribution(m.rows)+'</div>'+dimensions(m.rows):'');
 }
 function row(j){
  return '<button type="button" class="anRow" data-act="anEdit" data-id="'+e(j.id)+'"><span class="anWhen">'+(!named(j)?'Check title':dateOK(j.date)?when(j.date):'Check date')+'</span><span class="anJob"><b>'+e(j.company)+'</b><small>'+e(j.title)+'</small></span><span class="anTag an-'+j.stage+'">'+outcomes[j.stage]+'</span>'+icon('next')+'</button>';
 }
 function draw(){
  const m=model();
  const topButton=q('.anControls button[data-act="anPreview"]');
  if(topButton)topButton.hidden=!!(m.invalid||f.review||!m.rows.length);
  const noticeText=m.missing.length+' application'+(m.missing.length===1?' needs':'s need')+' review';
  const warning=m.missing.length?'<div class="anReview"><span><b>'+noticeText+'</b> · Excluded from reports until the date, employer and role are complete.</span>'+btn('anReview',f.review?'Back to report':'Review records','quiet')+'</div>':'';
  if(m.invalid&&!f.review){q('#anBody').innerHTML='<p role="alert">Choose a valid date range of up to 35 years ending today or earlier.</p>';return}
  const action=m.rows.length&&!f.review?btn('anPreview',icon('log')+'Review export · '+m.rows.length,'primary'):'';
  const extra=f.part?btn('anBar','Clear '+labelRange(f.part)+' ×','quiet'):'';
  const n=m.rows.length;
  const rows=n?'<div class="anRow anColumns"><span>Applied on</span><span>Employer &amp; role</span><span>Status</span></div>'+m.rows.slice(0,f.limit).map(row).join(''):'<div class="anBlank"><h3>No matching applications</h3><p>Try a different period or clear the filters.</p>'+btn('anReset','Show all applications')+'</div>';
  q('#anBody').innerHTML=warning+(f.review?'':charts(m))+
   '<section id="anLog"><div class="between anHead"><div><h3>'+(f.review?'Records to review':'Application log')+' · '+n+'</h3><p>'+(f.review?'All periods · Open a record to check it.':labelRange(m.range)+' · '+e(groups[f.stage]))+'</p></div>'+action+'</div>'+
   '<div class="anOptions"><select id="anStage" aria-label="Filter application status">'+opts(groups,f.stage)+'</select>'+extra+
   (f.stage||f.text||f.part||f.band||f.reach||f.firm||f.label?btn('anClear','Clear filters','quiet'):'')+'</div>'+rows+
   (n>f.limit?'<div class="anMore">'+btn('anMore','Show more · '+(n-f.limit)+' left')+'</div>':'')+'</section>'+
   '<p class="anFoot">Only applications recorded in Career Desk are included. Status reflects the latest update, even for an earlier reporting period. Saved roles and dismissed jobs are excluded.</p>';
 }
 function screen(){
  if(f.review&&!applicable().some(j=>!reportable(j)))f=initial();
  if(editing)return editor();
  if(preview)return review();
  const m=model();
  const action='<div class="anControls">'+btn('anNew',icon('add')+'Log application','outline')+(!f.review?btn('anPreview',icon('log')+'Caseworker report','primary','top'):'')+'</div>';
  q('#canvas').innerHTML='<div class="analysis">'+top('Track applications and scores. Your caseworker report keeps scores private.',action)+
   '<div class="anFilters">'+(f.review?'':'<select aria-label="Report period" id="anPeriod">'+opts(periods,f.period)+'</select>')+
   (f.period==='custom'&&!f.review?'<div class="anDates"><label>From<input type="date" id="anFrom" max="'+today()+'" value="'+e(f.from)+'"></label><label>To<input type="date" id="anTo" max="'+today()+'" value="'+e(f.to)+'"></label></div>':f.review?'':'<small>'+labelRange(m.period)+'</small>')+
   (f.review||!applicable().some(j=>scoreData(j).provisional)?'':'<select aria-label="Score evidence" id="anEvidence">'+opts({full:'Full posting scores',all:'Include provisional scores'},f.includeEstimates?'all':'full')+'</select>')+
   (f.review?'':'<select aria-label="Score filter" id="anBand">'+opts(bands,f.band)+'</select>')+
   '<input id="anText" type="search" aria-label="Search applications" placeholder="Employer, role or location" value="'+e(f.text)+'"></div>'+
   (f.review?'':'<div class="axNav">'+[['axScores','Scores'],['axFunnel','Funnel'],['axEmployers','Employers'],['anLog','Application log']].map(([k,t])=>btn('anJump',t,'quiet',k)).join('')+'</div>')+
   '<div id="anBody"></div></div>';
  draw();
 }
 function editor(){
  const j=editing;
  const past=(j.logChanges||[]).slice().reverse().map(x=>'<div class="anPast"><small>'+when(x.on)+'</small><span>'+e(x.summary)+'</span></div>').join('');
  q('#canvas').innerHTML='<div class="analysis editor">'+btn('anCancel',icon('back')+'Back to analysis','quiet')+
   '<h1>'+(j.id?'Review application':'Log application')+'</h1><p>'+(j.id&&!named(j)?'Confirm the job title and submission date before including this record in your report.':'Use the actual submission date.')+'</p><section>'+
   '<div class="fields">'+input('logCompany','Employer',j.company)+input('logTitle','Job title',named(j)?j.title:'')+'</div><div class="fields">'+input('logDate','Applied on',dateOK(j.date)?j.date:'','',0,'date')+
   progressField(j)+'<label>Current status<select id="logStage">'+opts(outcomes,j.stage)+'</select></label></div>'+
   input('logLocation','Location (optional)',j.location)+details(j)+
   '<div class="actions">'+btn('anSave','Save application','primary')+btn('anCancel','Cancel')+(j.id?btn('anRole','Open full role '+icon('arrow'),'quiet',j.id):'')+'</div><div id="logDup"></div></section>'+
   (past?'<section><h3>Tracking changes</h3>'+past+'</section>':'')+'</div>';
  q('#logDate').max=today();
 }
 // The message for the caseworker. The app fills in every number. A line without a value disappears, and so does
 // a part that has only its heading left. The assistant writes nothing but {own}.
 const letter={
  german:`Guten Tag,

hier ist eine Zusammenfassung meiner Stellensuche vom {from} bis zum {to}.

BEWERBUNGEN
- Verschickt: {all} an {employers} Arbeitgeber
- Pro Monat: {months}
Die meisten Bewerbungen habe ich im {peak} verschickt.

AKTUELLER STAND
- In Bearbeitung: {open}
- Absagen: {rejected}
- Von mir zurückgezogen: {withdrawn}
- Angebote: {offers}
Bei {waiting} warte ich noch auf eine Antwort.
Bei {talking} laufen gerade Gespräche.

VORSTELLUNGSGESPRÄCHE
{stages}
Eingeladen wurde ich bei {invited}. Jede ist nur einmal gezählt, bei der letzten Stufe, die ich erreicht habe.

TÄTIGKEITSBEREICHE
{areas}
Am häufigsten bewerbe ich mich im Bereich {area}.

WAS ICH AUSSERDEM GETAN HABE
{own}

Die vollständige Liste meiner Bewerbungen schicke ich Ihnen auf Wunsch gern.

Mit freundlichen Grüßen
{name}`,
  english:`Hello,

Here is a summary of my job search from {from} to {to}.

APPLICATIONS
- Sent: {all} to {employers}
- Per month: {months}
I sent the most applications in {peak}.

CURRENT STATUS
- In progress: {open}
- Rejections: {rejected}
- Withdrawn by me: {withdrawn}
- Offers: {offers}
I am still waiting for a reply to {waiting}.
Interviews are ongoing for {talking}.

INTERVIEWS
{stages}
I was invited for {invited}. Each one is counted once, at the last stage I reached.

ROLE AREAS
{areas}
Most often I apply for roles in {area}.

WHAT ELSE I DID
{own}

I can send you the full list of my applications on request.

Kind regards
{name}`};
 const words={
  german:{locale:'de-DE',percent:' %',month:' im ',many:n=>n+(n===1?' Bewerbung':' Bewerbungen'),firms:n=>n,other:'Andere Bereiche',
   rounds:{2:'Erstgespräch',3:'Gespräch mit der Führungskraft',4:'Fallaufgabe',5:'Endrunde',6:'Angebot'},
   areas:{P1:'Strategie und Leitung',P2:'Projekt- und Programmmanagement',P3:'Prozessverbesserung (Process Excellence)',P4:'KI und digitale Transformation',P5:'Personal und Unternehmenskultur'}},
  english:{locale:'en-GB',percent:'%',month:' in ',many:n=>n+(n===1?' application':' applications'),firms:n=>n+(n===1?' employer':' employers'),other:'Other areas',
   rounds:{2:'First conversation',3:'Hiring manager',4:'Assignment',5:'Final round',6:'Offer'},
   areas:{P1:'strategy and leadership',P2:'project and programme management',P3:'process excellence',P4:'AI and digital transformation',P5:'people and culture'}}};
 // Filters of the dashboard do not count here, or the message would say something wrong about the period.
 const reported=range=>applicable().filter(j=>reportable(j)&&inside(j,range)).sort((a,b)=>a.date.localeCompare(b.date));
 function message(range){
  const rows=reported(range),count=test=>rows.filter(test).length;
  const months=buckets(range,rows,'month'),top=list=>list.length>1&&list[0][1]===list[1][1]?'':list[0]?.[0]||'';
  const areas=Object.keys(pillars).map(k=>[k,count(j=>valueFor(j,'pillar')===k)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
  return Object.keys(letter).map(key=>{
   const w=words[key],date=(s,parts)=>new Date(time(s)).toLocaleDateString(w.locale,{month:'long',timeZone:'UTC',...parts});
   const month=b=>date(b.start,range.start.slice(0,4)===range.end.slice(0,4)?{}:{year:'numeric'});
   const share=n=>n+' ('+Math.round(n*100/rows.length)+w.percent+')',line=(label,n)=>'- '+label[0].toUpperCase()+label.slice(1)+': '+n;
   const first=areas.slice(0,3),rest=rows.length-sum(first.map(x=>x[1])),some=n=>n?w.many(n):'',full={day:'numeric',year:'numeric'};
   const value={from:date(range.start,full),to:date(range.end,full),name:state.profile.head[0],own:own[key],
    all:w.many(rows.length),employers:w.firms(employers(rows).length),
    months:months.length>1?months.map(b=>b.count+w.month+month(b)).join(', '):'',
    peak:months.length>1?top(months.map(b=>[month(b),b.count]).sort((a,b)=>b[1]-a[1])):'',
    open:share(count(j=>['applied','interview'].includes(j.stage))),rejected:share(count(j=>j.stage==='rejected')),
    withdrawn:share(count(j=>j.stage==='withdrawn')),offers:String(count(j=>j.stage==='offer')),
    waiting:some(count(j=>j.stage==='applied')),talking:some(count(j=>j.stage==='interview')),invited:some(count(j=>milestone(j)>1)),
    stages:Object.entries(w.rounds).map(([k,label])=>[label,count(j=>milestone(j)===Number(k))]).filter(x=>x[1]).map(x=>line(...x)).join('\n'),
    areas:first.map(([k,n])=>line(w.areas[k],n)).concat(first.length&&rest?line(w.other,rest):[]).join('\n'),area:w.areas[top(areas)]||''};
   return letter[key].split('\n\n').map(part=>{
    const all=part.split('\n'),lines=all.filter(x=>[...x.matchAll(/\{(\w+)\}/g)].every(([,k])=>value[k]!==''));
    return all.length>1&&lines.length<2?'':lines.join('\n').replace(/\{(\w+)\}/g,(_,k)=>value[k]);
   }).filter(Boolean).join('\n\n');
  }).join('\n\n---\n\n');
 }
 // The paragraph as it stands in the message now, so that a correction by hand is remembered too.
 function paragraph(text,key){
  const parts=letter[key].split('\n\n'),at=parts.findIndex(x=>x.includes('{own}')),heading=parts[at].replace('{own}','');
  const start=text.indexOf(heading),end=text.indexOf('\n\n'+parts[at+1],start);
  return start<0?'':end<0?own[key]:text.slice(start+heading.length,end).trim();
 }
 function countLetters(){
  const n=q('#anMessage').value.length,over=n-5000,box=q('#anCount'); // 5,000 is the limit of the agency's message form
  box.textContent=n.toLocaleString('en-GB')+' of 5,000 characters'+(over>0?'. Shorten it by '+over+'.':'');
  box.className=over>0?'check':'';
 }
 function review(){
  const m=model();
  if(m.invalid||f.review||!m.rows.length){preview=false;return screen()}
  own||={note:'',german:'',english:'',...state.caseworker};
  built=message(m.range);
  const total=reported(m.range),unknown=total.filter(j=>closed.includes(j.stage)&&!milestone(j)).length;
  q('#canvas').innerHTML='<div class="analysis">'+btn('anCancel',icon('back')+'Back to analysis','quiet')+
   '<h1>Caseworker report</h1><p>'+labelRange(m.range)+' · '+total.length+' applications</p>'+
   '<section id="anLetter"><h3>Message in German and English</h3>'+
   (ai?input('anNote','What else did you do? (optional)',own.note,'For example: finished an AI course, talked to two recruiters. Next: more applications in Berlin.',4)+
    '<p class="hint">The assistant turns this note into a paragraph in both languages. Only the note goes to OpenAI, without your name.</p>'+
    '<div class="actions">'+btn('anWrite','Write paragraph','outline')+'</div>':'')+
   input('anMessage','Message',built,'',14)+'<small id="anCount"></small>'+
   '<div class="actions">'+btn('anCopy','Copy message','primary')+'</div>'+
   '<p class="hint">Change what you like before you copy. You send it yourself.'+(ai?' Copying also remembers your note.':'')+'</p>'+
   (unknown?'<p class="check">'+unknown+' closed application'+(unknown===1?' has':'s have')+' no furthest stage. Was there an interview? Then add it in the full list below, so it counts.</p>':'')+'</section>'+
   '<details class="fold" id="anFull"><summary>Full list: PDF or CSV</summary>'+
   (f.band||f.text||f.stage||f.firm||f.reach||f.label?'<div class="anReview">This report has extra filters. '+btn('anAllReport','Include all in this date range','quiet')+'</div>':'')+
   '<section class="anExport"><h3>Nachweis der Bewerbungen / Application log</h3><p>German and English · '+e(groups[f.stage])+(f.text?' · Search “'+e(f.text)+'”':'')+'</p>'+
   '<p>The caseworker PDF opens with charts of applications over time, cumulative activity and current status. It includes a blank line for your customer number. Private scores, stages reached, links and notes stay out of these files. Nothing is sent.</p>'+
   (m.missing.length?'<p>'+m.missing.length+' incomplete records excluded across all dates.</p>':'')+
   '<div class="actions">'+btn('anDownload',icon('log')+'Download PDF with charts','primary','pdf')+btn('anDownload','Log only PDF','','log_pdf')+btn('anDownload','Download CSV','','csv')+'</div></section>'+
   '<section class="axPreview"><h3>Activity summary · '+m.rows.length+' applications</h3><p>'+employers(m.rows).length+' employers · '+new Set(m.rows.map(j=>j.date)).size+' days with applications</p></section>'+
   '<section id="anLog"><div class="anHead"><h3>Included records</h3><p>Check the employer, title and status before sharing. Select a row to correct it.</p></div>'+
   [...m.rows].sort((a,b)=>a.date.localeCompare(b.date)||a.company.localeCompare(b.company)).map(row).join('')+'</section></details></div>';
  countLetters();
 }
 function inputChange(target){
  if(!target.closest('.analysis')||editing)return false;
  const id=target.id;
  if(id==='anNote'){own.note=target.value;return true}
  if(id==='anMessage'){countLetters();return true}
  f.limit=12;
  if(id==='anEvidence'){f.includeEstimates=target.value==='all';draw()}
  if(id==='anBand'){f.band=target.value;draw()}
  if(id==='anText'){f.text=target.value.trim();draw()}
  if(id==='anStage'){f.stage=target.value;draw();q('#anStage')?.focus({preventScroll:true})}
  if(id==='anPeriod'){
   const prev=model().period;f.period=target.value;f.part=null;f.grain='';
   if(f.period==='custom'){f.from=prev.start;f.to=prev.end}
   screen();q('#anPeriod')?.focus({preventScroll:true});
  }
  if(id==='anFrom'||id==='anTo'){f[id==='anFrom'?'from':'to']=target.value;f.part=null;draw()}
  return true;
 }
 function leave(){editing=null;preview=false;planned=null}
 async function handle(a,id){
  if(a==='anJump'){(q('#'+id)||q('#anLog'))?.scrollIntoView?.({block:'start'});return}
  if(a==='anAllReport'){
   const r=model().range; f={...initial(),period:'custom',from:r.start,to:r.end};return screen();
  }
  if(a==='anMode'||a==='anGrain'){if(a==='anMode')f.running=id==='total';else f.grain=id;f.part=null;draw();const el=q('.anScroll');if(el)el.scrollLeft=el.scrollWidth;return}
  if(a==='anMetric'){f.metric=id;return draw()}
  if(a==='anFirms'){f.allFirms=!f.allFirms;return draw()}
  if(a==='anFirm'){f.firm=id;f.allFirms=false}
  if(a==='anLabel')f.label=f.label===id?'':id;
  if(a==='anReach')f.reach=f.reach===id?'':id;
  if(a==='anBand')f.band=f.band===id?'':id;
  if(a==='anDownload'){
   const m=model();
   if(!preview||f.review||!m.rows.length||m.invalid)return;
   const reply=await api('application_log',{format:id,revision:state.revision,ids:m.rows.map(j=>j.id),...m.range});
   download(Uint8Array.from(atob(reply.bytes),c=>c.charCodeAt(0)), (id==='log_pdf'?'Liste_':'Bewerbungen_')+m.range.start+'_'+m.range.end+'.'+(id==='csv'?'csv':'pdf'),id!=='csv'?'application/pdf':'text/csv;charset=utf-8');
   return notice('Downloaded '+m.rows.length+' applications. Nothing was sent.');
  }
  if(a==='anWrite'){
   const box=q('#anMessage');
   if(!val('anNote'))throw Error('Write a short note first.');
   if(box.value!==built&&!confirm('This replaces your own changes in the message. Continue?'))return;
   const reply=await api('report_paragraph',{note:val('anNote')});
   own={...own,german:reply.german,english:reply.english};
   box.value=built=message(model().range);countLetters();
   return notice(reply.check.length?'Check these numbers, they are not in your note: '+reply.check.join(', '):'Paragraph added. Read both languages before you copy.',!!reply.check.length);
  }
  if(a==='anCopy'){
   const box=q('#anMessage'),text=box.value;
   try{await navigator.clipboard.writeText(text)}
   catch{box.focus();box.select();throw Error('Your browser blocked the copy. The message is selected, so copy it by hand.')}
   own={note:ai?val('anNote'):own.note,german:paragraph(text,'german'),english:paragraph(text,'english')};
   const known={note:'',german:'',english:'',...state.caseworker};
   if(ai&&Object.keys(own).some(k=>own[k]!==known[k])){
    try{await save({...state,caseworker:own})}catch(err){return notice('Message copied. Your note was not saved: '+err.message,true)}
   }
   return notice('Message copied. Paste it into your message to the caseworker.');
  }
  if(a==='anSave'){
   const j={...editing,company:val('logCompany'),title:val('logTitle'),date:val('logDate'),location:val('logLocation'),furthest:Number(val('furthest')),stage:val('logStage')};
   saveLabels(j);
   if(!j.company||!named(j)||!dateOK(j.date))throw Error('Enter the employer, role and actual application date, no later than today.');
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
  if(a==='anReview')f={...f,review:!f.review,stage:'',text:'',part:null,firm:'',reach:'',band:'',label:'',allFirms:false};
  if(a==='anClear')f={...f,stage:'',text:'',part:null,firm:'',reach:'',band:'',label:'',allFirms:false};
  if(a==='anBar'){
   const [start,end]=id.split('|');
   f.part=!id||f.part?.start===start?null:{start,end};
  }
  screen();
  if(['anBar','anStatus','anReach','anBand','anLabel'].includes(a))q('#anLog')?.scrollIntoView?.({block:'start'});
  if(['anClear','anReset','anFirm','anReview'].includes(a))q('.analysis')?.scrollIntoView?.({block:'start'});
 }
 return {rounds,screen,handle,details,progressField,saveLabels,inputChange,leave,historyPanel,historyAction,valueFor};
})();
async function exportPdf(job,kind,saveFirst,update){
 const material=job.draft;
 if(!saveFirst)await indexPortfolio();
 const audit=Tailoring.review(job,state.profile,material,state.evidence,[],knowledge?.cv);
 if(material.tailoring&&audit.unknown.length)throw Error('Check unsupported figures before export: '+audit.unknown.join(', '));
 if(audit.stale&&!confirm('This posting changed after drafting. Export the saved wording anyway?'))return;
 // Text from the assistant always differs from the first draft. It downloads directly when it traces to the evidence.
 const edited=audit.edited&&!material.tailoring?.ai&&!material.tailoring?.aiLetter;
 const unlinked=kind==='cv'?audit.refs.some(x=>!x.verified):!audit.matched.length;
 if((edited||unlinked)&&!confirm('Some wording has no exact project link. Have you checked the claims against your records?'))return;
 const errors=Desk.validate(material);
 if(errors.length)throw Error(errors.join(' '));
 update('Creating PDF…');
 const reply=await api('pdf',{rows:Desk.pages(job,state.profile,material)[kind],kind});
 if(saveFirst){update('Saving drafts…');await saveJob(job)}
 const data=Uint8Array.from(atob(reply.bytes),c=>c.charCodeAt(0));
 const name=[state.profile.head[0],kind==='cv'?'CV':'Letter',job.company].join('_').replace(/[^a-zA-Z0-9]+/g,'_');
 download(data,name+'.pdf','application/pdf');
 notice('PDF downloaded. Review it before applying.');
}
// Marks roles that were applied to before or are saved twice. Only the ticked saved roles move to Trash.
async function duplicateAction(a,update){
 if(a==='checkDuplicates'){found=await api('check_duplicates');ticked.clear();return tracker()}
 if(a==='closeDuplicates'){found=null;return tracker()}
 if(a==='tickDuplicates'){found.marks.forEach(m=>ticked.add(m.id));return tracker()}
 const ids=group('saved').map(j=>j.id).filter(id=>ticked.has(id));
 if(!ids.length)throw Error('Tick at least one role first.');
 const label=ids.length+' saved role'+(ids.length===1?'':'s');
 if(!confirm('Move '+label+' to Trash with notes and drafts? You can restore them under Your data.'))return;
 update('Moving…');
 const reply=await api('trash_saved',{ids,expected:state.revision});
 state=reply.state;ratings=reply.ratings;Desk.personalise(state.profile);ticked.clear();tracker();
 notice('Moved '+label+' to Trash. You can restore them under Your data.');
}
// Optional OpenAI document actions. Changes appear in the fields. A PDF download or Save drafts stores them.
async function chatAction(a,id,update){
 capture();
 const j=active(), p=state.profile, evidence=state.evidence;
 if(a==='chatUndo'){
   if(!Assistant.same(Assistant.copy[id](draft),chat.after[id])&&!confirm('This also removes your own edits since the last reply. Continue?'))return;
   Assistant.restore(draft,id,chat.before[id]);tab=id;dirty=true;
   delete chat.before[id];materials();
   return notice('Previous version restored.');
 }
 if(draft.tailoring.privateEdit||local.locks.size)return;
 const only=a==='chatLetter';
 const text={chatStart:Assistant.start,chatLetter:Assistant.letterOnly,chatAts:Assistant.ats}[a];
 if(!text)return;
 const messages=[...chat.messages,{role:'user',text}], create=a==='chatStart', score=()=>Assistant.keywords(j,p,draft,evidence);
 const show=()=>{
   materials();q('#notice').hidden=true; // an earlier error no longer applies
   const log=q('.chatLog');log.scrollTop=log.scrollHeight;return log;
 };
 const full=a==='chatAts'&&Assistant.complete(score());
 if(full){chat.messages=[...messages,full];chat.last=[];return show()}
 const ask=(list,all)=>{
   const correction=list.length>messages.length?list.at(-1).text:'';
   const task=only?Assistant.letterRequest(j,p,draft,evidence,asked(j),correction):
     Assistant.request(j,p,draft,evidence,correction?list.slice(-3):list.slice(-1),tab,all,asked(j));
   return api('chat',task);
 };
 const reply=await ask(messages,create);
 capture(); // keeps what was typed while the assistant was writing
 const old=score(), before=Assistant.versions(draft);
 const changed=()=>Object.keys(before).filter(kind=>!Assistant.same(before[kind],Assistant.copy[kind](draft)));
 const internal=()=>Assistant.internal(j,p,draft,evidence,changed(),projects().map(x=>x.name).join('\n')).map(x=>x.note);
 const use=async answer=>{
   const notes=Assistant.apply(draft,only?{letter:answer.letter,highlights:[],skills:[]}:answer);
   const open=only?[...Assistant.letterChecks(j,p,draft,evidence,asked(j),limits),...internal()]:
     [...notes,...Assistant.checks(j,p,draft,evidence),...internal()];
   // The real PDF shows whether the CV still has two pages and the letter one.
   for(const kind of changed())try{await api('pdf',{kind,rows:Desk.pages(j,p,draft)[kind]})}catch(err){open.push(err.message)}
   return open;
 };
 let problems=await use(reply);
 const wrong=[...problems,...(create?Assistant.format(draft,limits):[])];
 if(wrong.length){
   update('Checking…');
   // One round of corrections. If it fails, the first version stays.
   try{problems=await use(await ask([...messages,{role:'assistant',text:reply.reply},{role:'user',text:Assistant.fix+wrong.join('\n- ')}]))}catch{}
 }
 const kinds=changed(), info=kinds.includes('cv')?Assistant.progress(old,score(),before.cv,draft):kinds.length?[]:['No text changed.'];
 chat.messages=[...messages,{role:'assistant',text:reply.reply||'Done.',info,notes:[...problems,...(only?[]:Assistant.mentions(j,p,draft,evidence))]}];
 for(const kind of kinds){chat.before[kind]=before[kind];chat.after[kind]=Assistant.copy[kind](draft);dirty=true}
 chat.problems=problems.length;chat.last=kinds;
 if(kinds.length&&!kinds.includes(tab))tab=kinds[0];
 const log=show();
 ([...root.querySelectorAll('.chatChange')].at(-1)||log).scrollIntoView?.({block:'nearest'}); // shows the PDF buttons
}
async function action(a,id,update){
 if(a==='savedCV'||a==='savedLetter'){
   const job=state.jobs.find(j=>j.id===id);
   return exportPdf(job,a==='savedCV'?'cv':'letter',false,update);
 }
 if(a==='reevaluate'){
   const j=state.jobs.find(row=>row.id===id);
   const {title,location,description,source,snippet,preferencePoints}=j;
   const box=q('.roleScores'),original=box?.innerHTML;
   if(box)box.innerHTML=ui.skeleton('scores','Evaluating this posting…');
   try{
     const {scores}=await api('preview_posting',{job:{title,location,description,source,snippet,preferencePoints}});
     ratings[id]=scores;
     if(!box){selected=id;mode='role';render()}
     else {
       box.innerHTML=scoreStrip(j)+workplace(j)+mustHaves(j)+scoreHelp(j);
       q('#evidence').innerHTML=match(j);
     }
     return notice(scores.provisional?'Provisional scores updated.':'Match updated.');
   }catch(error){if(box)box.innerHTML=original;throw error}
 }
 if(a==='clearFilters'){
   term='';filter={};tracker();
   q('.row')?.focus({preventScroll:true});return; // the button is gone, so the keyboard goes on with the first role
 }
 if(['trash','restore','purge'].includes(a))return recordAction(a,id);
 if(a==='saveFacts')return saveFacts();
 if(a==='saveSkills'){
   const reply=await api('save_skills',{lines:val('skillLines').split('\n'),expected:state.revision});
   state=reply.state;ratings=reply.ratings;Desk.personalise(state.profile);dirty=false;
   return notice('Skills saved. New drafts use them.');
 }
 if(a==='aiSwitch'){const now=await api('ai_switch',{on:id==='on'});ratings=now.ratings||ratings;await drawAi(now);return notice(ai?'AI is on.':id==='on'?paused:'AI is off. Career Desk goes on with its written rules.')}
 if(a==='readings')return download(JSON.stringify((await api('readings')).readings),'Career_Desk_readings_'+today()+'.json','application/json');
 if(['previewHistory','applyHistory'].includes(a)&&view==='backup')return analysis.historyAction(a);
 if(a.startsWith('an')&&view==='analysis'&&!mode)return analysis.handle(a,id);
 if(['go','add','select','back','draft','edit','existing','later','shortlist','resume'].includes(a)){if(!allow())return;dirty=false;bulk=null}
 if(a==='refresh'){
   if(!dirty||confirm('Refresh Career Desk and discard unsaved changes?')){
     dirty=false;
     window.location.reload();
   }
   return;
 }
 if(a==='logout'){if(allow()){dirty=false;window.location.replace('/logout')}return}
 if(a==='saveKnowledge'){
   const file=q('#knowledgeFile').files[0];
   if(!file||file.size>2e6)throw Error('Choose a private JSON file under 2 MB.');
   const pack=JSON.parse(await file.text());
   if(!confirm('Use this master CV and '+pack.studies?.length+' chapters for new drafts? This replaces any previous private import.'))return;
   await api('import_knowledge',{pack});knowledge=pack;render();return notice('Private knowledge imported.');
 }
 if(a==='import'){
   const f=q('#import').files[0];if(!f||f.size>24000000)throw Error('Choose a Career Desk JSON file under 24 MB.');
   const data=JSON.parse(await f.text());if(!data.profile?.themes)throw Error('Choose your Career Desk private import.');
   Desk.personalise(data.profile);await save(data);const loaded=await api('load');state=loaded.state;knowledge=loaded.knowledge||null;projectText=pictures=null;return render();
 }
 if(a==='go'){
   analysis.leave();clearTimeout(pollTimer);
   if(id==='find')searchKind='daily';
   view=id;mode='';selected=term='';filter={};
   if(id==='analysis'){
     q('#canvas').innerHTML=ui.skeleton('analysis','Preparing your analysis…');
     await ui.paint();
   }
   render();
   if(id==='analysis')q('.analysis').classList.add('handoff');
   return;
 }
 if(['previewProof','importProof'].includes(a)&&view==='backup')return proofAction(a);
 if(a==='savePictures'&&view==='backup')return savePictures();
 if(a==='backup')return download(JSON.stringify(state),'Career_Desk_'+today()+'.json','application/json');
 if(a==='select'){selected=id;mode='role';return render()}
 if(a==='resume')return action('draft',id,update);
 if(id&&(a==='edit'||a==='draft'))selected=id;
 if(a==='portfolio'){collection=id;portfolio();q('#portfolioTabs .chosen').focus({preventScroll:true});return}
 if(a==='galleryView'){
  galleryView=id;
  q('.ghSwitch').querySelectorAll('button').forEach(button=>{
   const chosen=button.dataset.id===id;
   button.classList.toggle('chosen',chosen);
   button.setAttribute('aria-pressed',String(chosen));
  });
  return searchCases(q('#caseSearch').value);
 }
 if(a==='later'||a==='shortlist'){
   const job=a==='later'?{...active(),next:days(7)}:{...active(),stage:'shortlisted'};
   await saveJob(job);
   if(a==='later'){mode='';render();return notice('Next review set for '+when(job.next)+'.')}
   openJob(job);return notice('Moved to your shortlist.');
 }
 if(a==='existing')return openJob(state.jobs.find(x=>x.id===id));
 if(a==='back'){mode=mode==='draft'?'role':mode==='form'?origin:'';return render()}
 if(a==='add'||a==='edit'){clearTimeout(pollTimer);origin=mode;edit=a==='edit'?{...active()}:newJob();mode='form';return render()}
 if(a==='preview')return previewPosting();
 if(a==='ocr'||a==='extract'){
   const values=fields();
   let data={text:values.description};
   if(a==='ocr'){
     const f=q('#screenshot').files[0];
     if(!f||f.size>4400000)throw Error('Choose a PNG, JPEG or WebP screenshot under 4 MB.');
     const image=await new Promise((resolve,reject)=>{
       const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
       reader.onerror=()=>reject(Error('Could not read the file.'));reader.readAsDataURL(f);
     });
     data={image};
   }
   const {job}=await api('read_posting',data);
   edit={...edit,...values,description:a==='ocr'&&values.description?values.description+'\n'+job.description:job.description,snippet:false,assistant:!!job.assistant};
   for(const k of ['company','title','location'])if((!edit[k]||(k==='company'&&edit.company===edit.source))&&job[k])edit[k]=job[k];
   dirty=true;form();return previewPosting();
 }
 if(a==='fetch'){
   if(!val('url'))throw Error('Paste an employer link first.');
   if((val('description')||val('role'))&&!confirm('Replace the posting fields with the linked role?'))return;
   update('Reading link…');
   const {job}=await api('fetch',{url:val('url')});const values=fields();
   edit={...edit,...values,...job,snippet:!!job.snippet,assistant:!!job.assistant,cachedImport:!!job.cachedImport};
   for(const k of ['company','title','location'])if(!job[k])edit[k]=values[k];
   if(job.snippet){edit.description=values.description;edit.snippet=!values.description;}
   dirty=true;form();return previewPosting();
 }
 if(a==='post'||a==='postTwin'){
   const j={...edit,...postingFields()};
   delete j.cachedImport;
   delete j.assistant;
   if(!j.company||!j.title)throw Error('Enter the company and job title.');
   if(j.url&&!Desk.safe(j.url))throw Error('Use an HTTPS employer link.');
   const twin=Desk.dedup(state.jobs,j);
   if(twin&&a==='post'){q('#dup').innerHTML='<p>Already on your board · '+e(twin.company)+' · '+e(twin.title)+' · '+e(stages[twin.stage])+'</p>'+btn('existing','Open existing role','',twin.id)+btn('postTwin','Save as a separate role','quiet');return}
   if(!j.id)j.id=crypto.randomUUID();

   await saveJob(j);openJob(j);return notice(j.draft?'Posting saved. Review your previous drafts.':'Posting saved.');
 }
 if(a==='track'){
   const j={...active(),note:val('note'),stage:val('stage'),furthest:Number(val('furthest')),date:val('date'),next:val('next')};
   analysis.saveLabels(j);
   if(j.stage==='applied'&&['new','shortlisted','dismissed'].includes(active().stage)&&!j.date)j.date=today();
   if(j.date&&j.date>today())throw Error('The application date cannot be in the future.');
   await saveJob(j);
   // A filter that the role no longer fits is cleared, so Back still shows the role.
   const groups=groupsOf(j);for(const k in filter)if(filter[k]!==groups[k])filter[k]='';
   if(view!=='analysis'&&!group(view).some(x=>x.id===j.id))openJob(j);else render();return notice('Tracking saved.');
 }
 if(a==='toggleChoice'){
   const button=[...q('#filters').querySelectorAll('button[data-act="toggleChoice"]')].find(x=>x.dataset.id===id);
   const name=button.dataset.field;
   rememberFilters();
   let choices=searchFilters[name], on=choices.includes(id);
   if(name==='places'&&on&&choices.length===1)throw Error('Keep at least one location selected.');
   if(on)choices.splice(choices.indexOf(id),1);else choices.push(id);
   button.setAttribute('aria-pressed',String(!on));
   filterOpen=q('.narrow').open;scheduleOpen=q('#scheduleBox').open;
   drawSearch();
   [...q('#filters').querySelectorAll('button[data-act="toggleChoice"]')].find(x=>x.dataset.id===id)?.focus({preventScroll:true});return
 }
 if(mode===''&&finderActive()&&q('#filters'))return searchAction(a,id);
 if(a.endsWith('Duplicates'))return duplicateAction(a,update);
 if(a.startsWith('bulk'))return bulkAction(a);
 if(a.startsWith('local'))return portfolioAction(a,id);
 if(a.startsWith('chat'))return chatAction(a,id,update);
 if(a==='draft'){
   if(!active().draft&&!ready(active()))throw Error('Please add the full posting first.');
   if(!active().draft){update('Preparing drafts…');await ui.paint()}
   await indexPortfolio();
   draft=active().draft?structuredClone(active().draft):Desk.draft(active(),state.profile,'',state.evidence,asked(active()),knowledge?.cv);
   resetConversation();
   mode='draft';tab='cv';return render();
 }
 if(a==='previewDraft'){
   if(!allow())return;
   update('Preparing preview…');await ui.paint();
   const focus=draft.tailoring?.chosen?draft.focus:'';
   draft=Desk.draft(active(),state.profile,focus,state.evidence,asked(active()),knowledge?.cv);
   resetConversation();
   dirty=true;materials();
   return notice('Preview only. Save or download to replace your previous drafts.');
 }
 if(a==='regenerate'){
   if(!confirm('Rebuild both drafts for the selected focus? Saving will replace your previous drafts.'))return;
   update('Rebuilding…');await ui.paint();
   const focus=val('focus');
   draft=Desk.draft(active(),state.profile,focus,state.evidence,asked(active()),knowledge?.cv);
   resetConversation();dirty=true;
   if(knowledge&&focus)local.matches=Tailoring.suggest(portfolioRows,focus,active());
   return materials();
 }
 if(a==='tab'){capture();tab=id;materials();q('.tabs .chosen').focus({preventScroll:true});return}
 if(['pdf','saveDraft'].includes(a)){
   capture();
   const j={...active(),draft:structuredClone(draft)};
   // Preserve the retired field in old records even after a rebuild.
   if(active().draft?.contact!==undefined)j.draft.contact=active().draft.contact;
   if(a==='pdf')return exportPdf(j,id||tab,true,update);
   await saveJob(j);return notice('Drafts saved.');
 }
}
root.addEventListener('keydown',ev=>{
 const trigger=ev.target.closest('button.more');
 if(!trigger||busy||!['ArrowDown','ArrowUp'].includes(ev.key))return;
 ev.preventDefault();actionMenu(trigger);
 if(ev.key==='ArrowUp')q('#deskActions')?.lastElementChild?.focus();
});
root.addEventListener('click',async ev=>{
 const b=ev.target.closest('button[data-act]');if(!b||busy)return;
 if(b.dataset.act==='more')return actionMenu(b);
 const trigger=ui.close(true)||b;
 ev.preventDefault();
 const glide=ui.glideFrom(b),act=b.dataset.act;
 const labels={scan:'Starting search…',preview:'Evaluating…',reevaluate:'Checking…',ocr:'Reading…',
   extract:'Reading text…',post:'Saving…',scheduleSave:'Saving…',saveDraft:'Saving…',saveSkills:'Saving…',bulkSave:'Saving…',bulkUndo:'Saving…',anDownload:'Preparing…',anWrite:'Writing…',
   chatLetter:'Writing…',chatStart:'Writing…',chatAts:'Writing…',checkDuplicates:'Comparing…'};
 const update=label=>ui.working(trigger,label);
 busy=true;
 try{
   if(labels[act])update(labels[act]);
   await action(act,b.dataset.id,update);
   glide?.();
 }catch(err){notice(err.message||'Unable to complete that action.',true)}
 finally{
   busy=false;
   if(act!=='scan'||!finderState?.running)ui.finish(trigger);
 }
});
root.addEventListener('input',ev=>{
 const id=ev.target.id;
 if(id==='proofFile'){pendingProof=null;q('#proofPreview').innerHTML='';return}
 if(id==='portfolioPrompt'){local.text=ev.target.value;return}
 if(ev.target.dataset.pick){bulk.off[ev.target.checked?'delete':'add'](ev.target.dataset.pick);bulkCount();return}
 if(ev.target.dataset.bulk){bulk[ev.target.dataset.bulk]=ev.target.value;return}
 if(ev.target.dataset.duplicate){ticked[ev.target.checked?'add':'delete'](ev.target.dataset.duplicate);return}
 if(mode==='draft'&&id!=='focus'){clearTimeout(reviewTimer);reviewTimer=setTimeout(refreshDraft,320)}
 if(analysis.inputChange(ev.target))return;
 if(q('#postingPreview')&&['role','company','location','description','url'].includes(id))q('#postingPreview').innerHTML='';
 if(ev.target.closest('.jobSearch')){
   if(id==='companyChoice'&&ev.target.value){
     rememberFilters();searchFilters.companies.push(ev.target.value);filterOpen=true;scheduleOpen=q('#scheduleBox').open;
     drawSearch();q('#companyChoice').focus({preventScroll:true});return;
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
 if(id==='sortBy'){order[section()]=ev.target.value;drawList();return}
 if(ev.target.dataset.filter){filter[ev.target.dataset.filter]=ev.target.value;drawList();return}
 if(id==='oldBoard'){q('#historyCheck').textContent='';return}
 if(!['import','focus','pictureFile','knowledgeFile'].includes(id))dirty=true;
});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
const destination=new URLSearchParams(location.search).get('view');
root.innerHTML=ui.skeleton(destination==='analysis'?'analysis':'jobs','Opening your workspace…');
try{const loaded=await api('load');knowledge=loaded.knowledge||null;ratings=loaded.ratings||{};state=loaded.state;ai=!!loaded.ai;paused=loaded.paused||'';limits=loaded.limits||{};if(!state)return intro();Desk.personalise(state.profile);
 if (['find','analysis'].includes(destination))view=destination;
 render();q('#canvas').classList.add('handoff')}
catch(err){root.textContent='Could not open Career Desk. '+err.message}
})();
