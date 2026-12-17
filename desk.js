/* Gradio supplies element and server. All posting text must be escaped. */
(async function start(){
const root=element.querySelector('#career-desk');
const q=(sel)=>root.querySelector(sel);
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const stages={new:'New',shortlisted:'Shortlisted',applied:'Applied',interview:'Interview',offer:'Offer',rejected:'Rejected',withdrawn:'Withdrawn',dismissed:'Dismissed'};
const closed=['rejected','withdrawn','dismissed'];
const title={active:'Applications',new:'New roles',shortlisted:'Shortlist',follow:'Follow-ups',closed:'Archive',all:'All roles',find:'Find jobs',stories:'Portfolio',backup:'Your data'};
const paths={stories:'M4 5h6v6H4z M14 5h6v6h-6z M4 15h6v5H4z M14 15h6v5h-6z',active:'M4 7h16v13H4z M9 7V4h6v3 M4 12h16 M10 12v2h4v-2',new:'M3 5h18v14H3z M3 13h5l2 3h4l2-3h5',shortlisted:'M6 4h12v17l-6-4-6 4z',follow:'M5 6h14v14H5z M9 3v5 M15 3v5 M5 10h14 M9 15l2 2 4-4',closed:'M3 4h18v5H3z M5 9v11h14V9 M10 13h4',all:'M5 6h14 M5 12h14 M5 18h14',find:'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M15 15l6 6',backup:'M5 5h14v15H5z M9 5v6h6V5 M9 20v-5h6v5',add:'M12 5v14 M5 12h14',back:'M19 12H5l6-6 M5 12l6 6',link:'M4 7h7M4 7v13h13v-7 M14 4h6v6 M20 4l-10 10'};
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
let state, view='active', selected='', term='', filter='', hits=[],scanInfo='',busy=false, dirty=false, edit=null, draft=null,mode='',tab='cv';
const active=()=>state.jobs.find(j=>j.id===selected);
async function api(action,values={}){
 const res=await server.command({action,...values});
 if(!res||res.error)throw Error(res?.error||'Connection lost. Reload the page and try again.');
 return res;
}
async function save(next){
 const reply=await api('save',{expected:state?state.revision:-1,state:next});
 state={...next,revision:reply.revision};Desk.personalise(state.profile);dirty=false;
}
async function saveJob(job){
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
 return state.jobs.filter(j=>key==='all'||(key==='active'&&['applied','interview','offer'].includes(j.stage))||(key==='closed'&&closed.includes(j.stage))||(key==='follow'&&due(j))||j.stage===key);
}
function rows(){
 const list=group(view).filter(j=>(!term||Desk.norm([j.company,j.title,j.location,j.note].join(' ')).includes(Desk.norm(term)))&&(!filter||j.stage===filter));
 const score=j=>{const a=Desk.assess(j);return a.priority-(a.issues.length?100:0)};
 return list.sort((a,b)=>['new','shortlisted'].includes(view)?score(b)-score(a):view==='follow'?(a.next||a.date).localeCompare(b.next||b.date):b.date.localeCompare(a.date)||a.company.localeCompare(b.company));
}
function intro(){
 root.innerHTML='<section class="setup"><div class="brand"><b>CD</b> Career Desk</div><h1>Open your private board</h1><p>Choose your Career Desk private import or a backup. This adds your career profile and applications to this instance.</p><input type="file" id="import" accept=".json,application/json"><br>'+btn('import','Open workspace','primary')+'</section><div id="notice" hidden></div>';
}
const count=(v)=>group(v).length;
function frame(){
 const links=['active','new','shortlisted','follow','closed','all'];
 root.innerHTML='<div class="shell"><aside><div class="brand"><b>CD</b> Career Desk</div><nav>'+links.map(k=>btn('go',icon(k)+title[k]+'<small>'+count(k)+'</small>',view===k?'current':'',k)).join('')+'<hr>'+['find','stories','backup'].map(k=>btn('go',icon(k)+title[k],view===k?'current':'',k)).join('')+'</nav><div class="who"><b>'+e(initial(state.profile.head[0]))+'</b><div>'+e(state.profile.head[0])+'<small>Berlin · Private workspace</small></div></div></aside><main id="canvas"></main></div><div id="notice" role="status" hidden></div>';
}
function top(sub,action=true){
 return '<header><div><div class="eyebrow">BERLIN &nbsp; / &nbsp; '+when(today()).toUpperCase()+'</div><h1>'+title[view]+'</h1><p>'+sub+'</p></div>'+(action?'<div class="actions">'+btn('go',icon('find')+' Find jobs','','find')+btn('add',icon('add')+' Add posting','primary')+'</div>':'')+'</header>';
}
function render(){
 frame();
 if(mode==='form')return form();
 if(mode==='draft')return materials();
 if(view==='find')return finder();
 if(view==='backup')return backups();
 if(view==='stories')return portfolio();
 const hint={active:'Track submitted applications through to an offer.',new:'Review saved postings, starting with the closest matches.',shortlisted:'Prepare the applications you plan to submit.',closed:'Rejected, withdrawn and dismissed roles.',all:'Search every saved role, including closed applications.',follow:'Applied at least seven days ago, or marked for review by today. No messages are sent.'};
 const choices=Object.fromEntries(Object.entries(stages).filter(([k])=>group(view).some(j=>j.stage===k)));
 q('#canvas').innerHTML=top(hint[view])+'<div class="split"><section class="list"><div class="tools"><input type="search" id="search" aria-label="Search jobs" placeholder="Search company or role" value="'+e(term)+'">'+(Object.keys(choices).length>1?'<select id="filter" aria-label="Stage"><option value="">All stages</option>'+opts(choices,filter)+'</select>':'')+'</div><div id="rows"></div></section><section id="detail"></section></div>';
 drawList();
}
function avatar(j){return '<b class="avatar shade'+(j.company.charCodeAt(0)%4)+'">'+e(initial(j.company)||'?')+'</b>'}
function drawList(){
 const list=rows();
 if(!list.some(j=>j.id===selected))selected=list[0]?.id||'';
 q('#rows').innerHTML=list.map(j=>btn('select',avatar(j)+'<span><strong>'+e(j.company)+'</strong><span class="role">'+e(j.title)+'</span><span class="meta">'+e(stages[j.stage])+(j.date?' &nbsp;·&nbsp; '+e(when(j.date)):'')+(due(j)?' &nbsp;·&nbsp; <em>Review due</em>':'')+'</span></span>',j.id===selected?'row selected':'row',j.id)).join('')||'<p class="empty">No matching roles.</p>';
 q('#detail').innerHTML=active()?details(active()):'<div class="empty"><h2>Nothing here yet</h2><p>Save a posting to get started.</p>'+btn('add','Add posting','primary')+'</div>';
}
function caseItem(c){
 return '<div class="case"><div class="eyebrow">'+e(c.id)+' &nbsp;·&nbsp; '+e(c.year)+'</div><strong>'+e(c.name)+'</strong><p>'+e(c.process)+'</p><span class="meta">'+e((c.matched||c.tags).join(' · '))+'</span></div>';
}
function portfolio(){
 const cases=state.profile.cases||[];
 q('#canvas').innerHTML=top(cases.length+' projects from your private evidence library. Verify details before using them externally.',false)+'<section><input type="search" id="caseSearch" placeholder="Search projects, skills or methods" aria-label="Search portfolio"><div class="cases" id="cases">'+cases.map(caseItem).join('')+'</div></section>';
}
function match(j){
 const a=Desk.assess(j),full=j.description.trim().length>=180;
 const label=full?a.verdict:'Title only';
 const related=j.id?Desk.stories(j,state.profile):[];
 const evidence=a.evidence.slice(0,3).map(t=>'<div class="evidence"><strong>'+e(t.name)+'</strong><span>'+e(t.terms.slice(0,4).join(' · '))+'</span></div>').join('');
 return '<div class="section"><div class="between"><h3>Role match</h3><span class="badge '+(a.issues.length?'warn':'')+'">'+label+'</span></div>'+(!full?'<p>Add the full posting to check requirements and prepare documents.</p>':'')+evidence+
 [...a.issues,...a.checks.filter(t=>!t.startsWith('Add the full'))].map(t=>'<p class="check">'+e(t)+'</p>').join('')+
 (full?'<details><summary>Evidence to use</summary>'+a.evidence.slice(0,2).map(t=>'<p>'+e(t.fact)+'</p>').join('')+'<p>Keyword-based review. Check the original requirements and confirm the role is open.</p></details>':'')+
 (related.length?'<details><summary>Relevant portfolio projects · '+related.length+'</summary>'+related.map(caseItem).join('')+'</details>':'')+
 (j.fit||j.win?'<p class="muted">Original board scores &nbsp; '+(j.fit?'Fit '+e(j.fit):'')+(j.win?' &nbsp; Win '+e(j.win):'')+'</p>':'')+'</div>';
}
function details(j){
 return '<div class="between"><span class="eyebrow">'+e(j.company)+'</span>'+btn('edit','Edit posting','link')+'</div><h2>'+e(j.title)+'</h2><p>'+e(j.location||'Location unconfirmed')+' &nbsp;·&nbsp; '+e(j.source)+'</p><div class="actions">'+(j.description.trim().length>=180?btn('draft',j.draft?'Open drafts':'Prepare application','primary'):btn('edit','Add job description','primary'))+profileLink(j)+'</div>'+match(j)+
 '<div class="section"><h3>Tracking</h3><div class="fields"><label>Stage<select id="stage">'+opts(stages,j.stage)+'</select></label>'+input('date','Applied on',j.date,'',0,'date')+input('next','Next review',j.next,'',0,'date')+'</div>'+input('note','Notes',j.note,'Contact, next action or interview notes',3)+btn('track','Save tracking','primary')+'</div>'+
 (j.description?'<details><summary>Full posting</summary><p class="posting">'+e(j.description)+'</p></details>':'');
}
function form(){
 q('#canvas').innerHTML='<div class="editor">'+btn('back',icon('back')+' Back','link')+'<h1>'+(edit.id?'Edit posting':'Add posting')+'</h1><p>Paste a Greenhouse link to fill the fields, or enter a role from any job site.</p><section>'+
 '<div class="inline">'+input('url','Employer link',edit.url,'https://…')+btn('fetch','Fill from link')+'</div><div class="fields">'+input('company','Company',edit.company)+input('location','Location',edit.location,'Berlin or remote')+'</div>'+input('role','Job title',edit.title)+input('description','Job description',edit.description,'Paste the full role, responsibilities and requirements here.',11)+
 '<div class="actions">'+btn('post','Save & review','primary')+btn('back','Cancel')+'</div><div id="dup"></div></section></div>';
}
function finder(){
 q('#canvas').innerHTML=top('Scan public Greenhouse boards for relevant jobs in Berlin, Germany and remote locations.',false)+'<section><div class="inline">'+input('boards','Greenhouse board names, separated by commas',state.boards,'n26, wolt, sumup')+btn('scan',icon('find')+' Scan boards','primary')+btn('add','Add posting')+'</div><p id="scanInfo">'+e(scanInfo||'Up to eight boards per search. Saved roles and duplicates are filtered out.')+'</p></section>'+
 hits.map((j,i)=>'<section class="hit"><div class="between"><div><div class="eyebrow">'+e(j.company)+'</div><h2>'+e(j.title)+'</h2><p>'+e(j.location)+'</p></div>'+btn('keep','Save role','primary',i)+'</div>'+match(j)+'<details><summary>Read posting</summary><p class="posting">'+e(j.description)+'</p></details>'+profileLink(j)+'</section>').join('');
}
function backups(){
 q('#canvas').innerHTML=top('Keep a personal copy of your workspace.',false)+'<section><h2>'+state.jobs.length+' records</h2><p>Download your career profile, job history, notes and saved drafts in one private JSON file. Use it to initialise an empty installation.</p>'+btn('backup','Download backup','primary')+'</section><section><h3>Privacy</h3><p>This board is independent of Lovable and Gmail. Searches send public board names or Greenhouse job numbers. Drafts are prepared from your profile using local rules. Nothing is submitted to employers.</p><p>Keep your backup private and out of GitHub.</p></section>';
}
function capture(){
 if(tab==='cv'){draft.tag=val('tag');draft.intro=val('intro');draft.bullets=draft.bullets.map((_,i)=>val('b'+i))}
 else draft[tab]=val(tab);
}
function materials(){
 const j=active();
 const focus=Object.fromEntries(Desk.themes.map(t=>[t.name,t.name]));
 const tabs={cv:'CV',letter:'Cover letter',contact:'Outreach'};
 q('#canvas').innerHTML='<div class="editor">'+btn('back',icon('back')+' Back to role','link')+'<h1>Application drafts</h1><p>'+e(j.company)+' · '+e(j.title)+'</p><section><div class="inline"><label>Evidence focus<select id="focus">'+opts(focus,draft.focus)+'</select></label>'+btn('regenerate','Rebuild drafts')+'</div><div class="tabs">'+Object.entries(tabs).map(([id,t])=>btn('tab',t,id===tab?'primary':'',id)).join('')+'</div>'+
 (tab==='cv'?input('tag','Headline',draft.tag)+input('intro','Executive summary',draft.intro,'',4)+draft.bullets.map((t,i)=>input('b'+i,'Highlight '+(i+1),t,'',3)).join('')+'<details><summary>Review remaining CV sections</summary>'+Desk.pages(j,state.profile,draft).cv.slice(10).map(r=>r.kind==='page'?'<hr>':'<p class="'+(r.kind==='section'?'eyebrow':'')+'">'+e(r.text)+'</p>').join('')+'</details>':input(tab,tabs[tab],draft[tab],'',tab==='letter'?18:10))+
 '<p>Review every claim before using these drafts. Downloading also saves your edits.</p><div class="actions">'+btn('saveDraft','Save drafts')+(tab==='contact'?btn('copy','Copy message','primary'):btn('pdf','Download '+(tab==='cv'?'CV':'letter')+' PDF','primary'))+'</div></section><details><summary>Original posting</summary><p class="posting">'+e(j.description)+'</p></details></div>';
}
function openJob(j){
 view=closed.includes(j.stage)?'closed':['new','shortlisted'].includes(j.stage)?j.stage:'active';
 selected=j.id;mode='';filter='';term='';dirty=false;render();
 q('#rows .selected')?.scrollIntoView?.({block:'nearest'});
}
function newJob(){return {id:'',company:'',title:'',location:'',description:'',url:'',date:'',stage:'new',source:'Manual',note:'',fit:'',win:''}}
function allow(){return !dirty||confirm('Leave without saving these changes?')}
async function action(a,id){
 if(['go','add','select','back','draft','edit','existing'].includes(a)){if(!allow())return;dirty=false}
 if(a==='import'){
   const f=q('#import').files[0];if(!f||f.size>24000000)throw Error('Choose a Career Desk JSON file under 24 MB.');
   const data=JSON.parse(await f.text());if(!data.profile?.themes)throw Error('Choose your Career Desk private import.');
   Desk.personalise(data.profile);await save(data);return render();
 }
 if(a==='go'){view=id;mode='';selected=term=filter='';return render()}
 if(a==='backup')return download(JSON.stringify(state),'Career_Desk_'+today()+'.json','application/json');
 if(a==='select'){selected=id;return drawList()}
 if(a==='existing')return openJob(state.jobs.find(x=>x.id===id));
 if(a==='back'){mode='';return render()}
 if(a==='add'||a==='edit'){edit=a==='edit'?{...active()}:newJob();mode='form';return render()}
 if(a==='fetch'){
   if(!val('url'))throw Error('Paste a Greenhouse job link first.');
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
   const j={...active(),note:val('note'),stage:val('stage'),date:val('date'),next:val('next')};
   if(j.stage==='applied'&&active().stage!=='applied'&&!j.date)j.date=today();
   if(j.date&&j.date>today())throw Error('The application date cannot be in the future.');
   await saveJob(j);if(j.stage!==filter&&filter)filter='';if(!group(view).some(x=>x.id===j.id))openJob(j);else render();return notice('Tracking saved.');
 }
 if(a==='scan'){
   const boards=[...new Set(val('boards').split(/[,\s]+/).filter(Boolean))];
   if(!boards.length||boards.length>8||boards.some(x=>!(/^[a-zA-Z0-9_-]{1,60}$/).test(x)))throw Error('Use one to eight Greenhouse board names.');
   await save({...state,boards:boards.join(', ')});q('#scanInfo').textContent='Checking employer boards…';
   const batch=await Promise.allSettled(boards.map(board=>api('scan',{board})));
   const missing=boards.filter((_,i)=>batch[i].status==='rejected');
   const found=batch.flatMap(x=>x.value?.jobs||[]);hits=Desk.shortlist(found,state.jobs);
   scanInfo=(missing.length===boards.length?'No boards could be reached. Try a pasted description.':found.length+' roles checked · '+hits.length+' new matches.')+(missing.length?' Unavailable boards include '+missing.join(', ')+'.':'');
   return finder();
 }
 if(a==='keep'){
   const j={...newJob(),...hits[Number(id)],id:crypto.randomUUID()};
   if(!Desk.dedup(state.jobs,j))await saveJob(j);
   hits.splice(Number(id),1);finder();return notice('Saved to New roles.');
 }
 if(a==='draft'){
   if(active().description.trim().length<180)throw Error('Please add the full posting first.');
   mode='draft';tab='cv';draft=active().draft?structuredClone(active().draft):Desk.draft(active(),state.profile);return render();
 }
 if(a==='regenerate'){
   if(!confirm('Rebuild all three drafts for the selected focus? Saving will replace your previous drafts.'))return;
   draft=Desk.draft(active(),state.profile,val('focus'));dirty=true;return materials();
 }
 if(a==='tab'){capture();tab=id;return materials()}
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
 ev.preventDefault();busy=true;b.disabled=true;
 try{await action(b.dataset.act,b.dataset.id)}
 catch(err){notice(err.message||'Unable to complete that action.',true)}
 finally{busy=false;b.disabled=false}
});
root.addEventListener('input',ev=>{
 const id=ev.target.id;
 if(id==='caseSearch'){
  const key=Desk.norm(ev.target.value);q('#cases').innerHTML=(state.profile.cases||[]).filter(c=>Desk.norm([c.id,c.name,c.process,c.year,...c.tags].join(' ')).includes(key)).map(caseItem).join('')||'<p>No projects matched.</p>';return;
 }
 if(id==='search'){if(dirty&&!allow()){ev.target.value=term;return}dirty=false;term=ev.target.value;drawList();return}
 if(id==='filter'){if(dirty&&!allow()){ev.target.value=filter;return}dirty=false;filter=ev.target.value;drawList();return}
 if(!['import','boards','focus'].includes(id))dirty=true;
});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
try{state=(await api('load')).state;if(!state)return intro();Desk.personalise(state.profile);render()}
catch(err){root.textContent='Could not open Career Desk. '+err.message}
})();
