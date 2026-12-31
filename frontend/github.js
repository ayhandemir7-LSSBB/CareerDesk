/* GitHub and career projects share one gallery and image cache. Repository names identify the demos.
   Career projects bring the same fields from the private file, see career_projects in app.py.
   Each screen has a short label and a description. Each step names the actor,
   their action, what changes, and optional branches at a decision or handoff. */
function projectTours(){
 return new Map([
  ['email-thread-mapper', {
   album:'mapper', field:'Decision support', source:'Fictional project emails · Three different cases', start:'fork',
   summary:'Trace a delayed handover back to the decisions, owners and emails holding it up.',
   from:'Email thread', to:'Decision plan',
   demo:['https://email-thread-mapper.onrender.com/?example=cedar','Try the Cedar Depot example'],
   screens:[
    ['Thread map','Harbour Road splits into three branches. Cable route and cost share still need a decision.'],
    ['Blockers','At Cedar Depot, five branches lead to two blockers. Drainage and night training have to clear before handover.'],
    ['Priority matrix','At Harbour Hall, a €480 inspection fee could delay opening. The matrix flags urgency and shows the evidence behind the suggestion.']
   ],
   flow:[
    ['Project lead','Brings in the conversation','Upload a PDF or EML file, or paste the thread. Check the message order and choose a quick map or AI analysis.'],
    ['Mapper','Separates topics and decisions','In the Cedar Depot example, 24 emails split into five branches. Open a branch to check the original messages.'],
    ['Reviewer','Checks what blocks handover','Follow the dependencies before assigning the next action.',[
     ['Blocks handover','Resolve the failed drainage test and night training approval.'],
     ['Can wait','Track spare parts separately without delaying handover.']]],
    ['Project lead','Reviews priorities and owners','Compare urgency with business impact. Correct inferred owners and rankings before acting on the plan.']
   ]
  }],
  ['ai_email_workbench_customer_service', {
   album:'spreekorb', field:'Customer service', source:'Synthetic support emails', start:'mail', focus:1,
   summary:'Give agents a draft reply and the policy behind it so they can spot cases to escalate.',
   from:'Incoming email', to:'Reviewed response',
   screens:[
    ['Queue','An order enquiry appears beside the suggested reply and the steps for checking delivery status.'],
    ['Agent review','In a second case, a legal threat triggers escalation. The agent can edit, approve or reject the draft.'],
    ['Team report','The department report groups edits and decisions across synthetic emails without naming agents.']
   ],
   flow:[
    ['Customer','Asks about an order','An email enters the queue with its language, priority and department.'],
    ['Workbench','Finds the matching procedure','A draft appears beside the source guide. If no procedure matches, the agent is told to ask the team lead.'],
    ['Agent','Checks the draft against policy','The agent owns the decision. Nothing sends automatically.',[
     ['Routine enquiry','Verify details and approve or edit.'],
     ['Legal threat','Escalate and review a holding reply.']]],
    ['Team lead','Identifies recurring corrections','Anonymised decisions show which replies or guides need work.','timing']
   ]
  }],
  ['fix-my-process', {
   album:'fix', field:'Process improvement', source:'Concept demo · Case FMP-3464', start:'notes',
   summary:'Turn one process problem into a practical guide for staff and a use case for the AI team.',
   from:'Manual task', to:'Two tailored reports',
   screens:[
    ['Request','An employee describes spending an hour grouping more than 50 anonymous notes after each retrospective.'],
    ['Employee guide','The example recommends Miro AI, shows how to request access and flags the need to check sources.'],
    ['AI team report','The same reference links the team to a use case with supporting research, effort, impact and compliance checks.']
   ],
   flow:[
    ['Employee','Describes the bottleneck','The employee records the task, tools and frequency once, without naming colleagues.'],
    ['Workflow','Checks what policy allows','Research is checked against internal tools and works council rules.','policy'],
    ['Reporting','Creates two reports','Both readers receive the same reference number.',[
     ['Employee','Tool, steps and access request.'],
     ['AI team','Evidence, risks and expected effort.']]],
    ['Governance board','Reviews red cases only','Employees get a safe alternative straight away. The board decides separately whether to pursue a red case.'],
    ['Employee','Checks the status','Use the reference number to follow up and report whether the fix helped.']
   ]
  }],
  ['ai-content-creator', {
   album:'canyon', field:'Content production', source:'Demo with a saved sample post', start:'pen', focus:1,
   summary:'Draft product copy for a specific channel and catch off-brand wording before export.',
   from:'Creative brief', to:'Approved copy',
   screens:[
    ['Brief','The marketer selects LinkedIn, gravel bikes and English for an autumn cycling post.'],
    ['Drafting','The request stays visible while the workbench prepares copy based on the product knowledge base.'],
    ['Review','The checker flags banned phrases. The editor asks to lead with tyre clearance and shorten the invitation.']
   ],
   flow:[
    ['Marketer','Sets the audience and channel','A short brief specifies product, topic, language and where the post will appear.'],
    ['Workbench','Drafts with product facts','The generator uses the knowledge base and brand guidance. Checks flag length, phrasing and emoji issues.'],
    ['Editor','Reviews the flagged wording','In the sample post, the editor asks for tyre clearance first and a shorter invitation.','rewrite'],
    ['Marketer','Takes the post to the channel','The approved Markdown file is ready to download. Publishing stays with the marketer.']
   ]
  }],
  ['doc_to_podcast', {
   album:'podcast', field:'Research access', source:'Sample summary and local audio', start:'audio', focus:2,
   summary:'Turn a research paper into three takeaways and an audio summary in one of eight languages.',
   from:'Research paper', to:'Audio summary',
   screens:[
    ['Article','The reader uploads a paper about AI coding agents and selects English with a serious tone.'],
    ['Takeaways','Three sample findings outline which code changes are more likely to pass review.'],
    ['Audio','The player offers playback, speed controls and a download alongside the written summary.']
   ],
   flow:[
    ['Reader','Provides the article','Upload a PDF or paste an accessible article link, then choose from eight languages and two tones.'],
    ['Text processing','Extracts the paper’s text','The app cleans the source text before preparing the summary.'],
    ['Summariser','Writes three takeaways','The reader can scan the findings while the voice track is prepared.'],
    ['Speech synthesis','Turns the script into audio','The voice reads the same summary in the selected language.','audio'],
    ['Listener','Takes the summary along','Play it now, repeat a passage or download the audio to listen later.']
   ]
  }],
  ['project4_silvertrust', {
   album:'silver', field:'Banking strategy', source:'Consulting exercise · Proposed pilot', start:'bank', focus:1,
   summary:'Design an eight-week banking pilot to trace sales back to the campaigns that generated them.',
   from:'Client interview', to:'Pilot decision',
   screens:[
    ['Diagnosis','The interview reveals three gaps across marketing, sales and leadership, including leads without owners.'],
    ['Service map','The proposal links data, campaign, capture, sales and results. Each stage separates what changes from what AI does.'],
    ['Pilot plan','The proposed eight weeks cover mapping, a baseline, a two-segment campaign and a decision on whether to expand.']
   ],
   flow:[
    ['Consultant + client','Trace where leads disappear','A 45-minute simulated interview reveals that sales cannot link deals back to campaigns.'],
    ['Marketing + sales','Design the campaign handoff','The proposal gives every lead an owner and carries the campaign ID from capture to close.'],
    ['Pilot team','Test one campaign with two segments','AI would flag missing data and draft copy. People retain approval over segments, copy and client decisions.','pilot'],
    ['Leadership · Week 8','Decide whether to expand','Compare deals linked to campaigns with the baseline. The recommendation is to scale, adjust or stop based on those results.']
   ]
  }],
  ['el-oido-plus', {
   album:'plus',field:'Salsa practice',source:'El Oído Plus · Demo library',start:'music',
   summary:'Choose from 20 salsa tracks. Solo or mute instruments, loop eight counts and tap a lyric to replay a phrase.',
   from:'Song map',to:'Listening practice',
   screens:[
    ['Song map','Choose the trumpet solo from the 19 sections in this example. Start an eight-count early to hear the cue.'],
    ['Instrument lanes','The eight-count display highlights 2 and 6. Solo the bass, then mute it and try to hold the pulse.']
   ],
   flow:[
    ['Audio preparation','Builds the arrangement','The owner prepares instrument tracks and timed lyrics on a Mac, checks the section cues and publishes the arrangement to the shared library.'],
    ['Dancer','Finds a musical cue','Choose a song, tap a lyric or section and use Tap “1” to correct the starting count for this profile.'],
    ['Practice','Rehearses the lead-in','Slow playback to 0.75×, solo the bass and loop eight counts. Mute the bass and try to hold the pulse through the trumpet entrance.','cue'],
    ['Dancer','Tests recognition','Identify a song from a ten-second clip in Quiz. Jump to the same point on the map and replay a missed cue.']
   ]
  }],
  ['net-worth-tracker', {
   album:'worth', field:'Personal finance', source:'Public demo · Sam Taylor, an invented person', start:'dial',
   summary:'See what every account and investment is worth today, what it earned and where the money goes.',
   from:'Excel files', to:'Net worth today',
   demo:['https://ayhandemir7-lssbb.github.io/net-worth-tracker/demo/','Try the demo'],
   screens:[
    ['Phone','Worth shows €68,488 on a dial, split into four groups. Spend sorts December by category, and Analysis shows the year as a clock.'],
    ['Invest','Each investment has its own profit scale. Buy or sell fills in the price of today.'],
    ['Laptop','The same data on a laptop. 2026 is compared with 2025 by month and by category.']
   ],
   flow:[
    ['Import','Proves the old numbers first','The import rebuilds each monthly total of the Excel files. All 95 months match to the cent before anything is corrected.'],
    ['Price service','Updates the values once a day','Requests name stocks and currencies, never an amount.'],
    ['Owner','Adds an expense or a trade','Money only moves from the account to the fund. Investing is not spending.',[
     ['Groceries for €50','The total falls and spending rises.'],
     ['4 fund shares','The total stays the same.']]],
    ['App','Shows five screens','Worth, Invest, Spend, Analysis and Settings, in euro or in dollars. No AI calculates a number.'],
    ['Owner','Decides what goes online','AI agents built the app step by step. A guard script stops private files, and only the owner pushes to GitHub.']
   ]
  }],
  ['careerdesk', {
   album:'desk', field:'Job search', source:'Demo workspace · Sample applications', start:'case', focus:1,
   summary:'Rank vacancies by Match, Fit and Win. An assistant then writes the CV and letter from verified experience.',
   from:'Job posting', to:'Recorded outcome',
   screens:[
    ['Today','Sam’s next action is to review the Cedar Works role. Match, Fit and Win appear beside the role.'],
    ['Assistant','One request writes the CV and the letter. Power BI has no evidence, so it stays out of the CV and the assistant asks about it.'],
    ['Analysis','The demo groups submissions by week and current status. Separate exports provide an application log and a caseworker report.']
   ],
   flow:[
    ['Job seeker','Finds a vacancy','Review daily results or add a posting by link, text or screenshot. The duplicate check marks roles with an earlier application.'],
    ['Career Desk','Checks the requirements','Language, location and seniority affect the ranking. The Cedar Works example clears all three score thresholds.','scores'],
    ['Assistant','Writes the first version','It gets the posting and the verified experience, never the name or contact details.',[
     ['Proven skill','Goes into the CV with its source.'],
     ['No evidence','Stays out. The assistant asks.']]],
    ['Applicant','Reviews and applies personally','The applicant edits both documents, downloads the PDFs and submits them on the employer’s site.'],
    ['Job seeker','Tracks replies and next steps','Submission dates, follow-ups and stages feed the application log and show where applications progress.']
   ]
  }]
 ]);
}
function projectGallery({api,e,icon,link,norm}) {
 const tours=projectTours();
 const symbols={
  mail:'M3 5h18v14H3z M3 6l9 7 9-7',
  notes:'M4 3h16v12l-6 6H4z M14 21v-6h6 M8 8h8 M8 12h5',
  pen:'M4 20l5-1L21 7l-4-4L5 15z M13 7l4 4 M5 15l4 4',
  audio:'M3 10v4 M7 6v12 M12 2v20 M17 6v12 M21 10v4',
  bank:'M2 9l10-6 10 6H2z M5 12v6 M12 12v6 M19 12v6 M2 21h20',
  music:'M9 17V6l11-3v12 M9 10l11-3 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0 M20 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0',
  case:'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M12 12v3',
  route:'M4 4h5v5H4z M15 15h5v5h-5z M9 6.5h8.5V12 M12 17.5H6.5V12 M15 10l2.5 2.5L20 10',
  dial:'M4 18a9 9 0 1 1 16 0 M12 14l4-5 M12 14h.01',
  check:'M5 12l5 5 10-10',fork:'M12 21V10 M12 16l-7-7V4 M12 16l7-7V4 M2 7l3-3 3 3 M16 7l3-3 3 3',
  zoom:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5', close:'M6 6l12 12 M6 18L18 6'
 };
 const mark=key=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[key]+'"/></svg>';
 // The maps use the same examples as their corresponding screens. The timing
 // comparison is the repo's self-timed synthetic test, not a production KPI.
 const visuals={
  timing:'<div class="ghTiming"><b>Minutes per email</b><div>Manual<span></span>8.8</div><div>With app<span></span>3.8</div><small>Synthetic test · 15 self-timed runs per method</small></div>',
  policy:'<div class="ghPolicy"><b>Green · Steps</b><b>Amber · Notice</b><b>Red · Review</b></div>',
  rewrite:'<div class="ghLoop"><div>Draft'+icon('arrow')+'Check'+icon('arrow')+'Approve</div><span>↶ &nbsp; Return flagged copy for revision</span></div>',
  audio:'<div class="ghAudio">'+icon('draft')+'Script'+icon('arrow')+mark('audio')+'Speech'+icon('arrow')+'MP3</div>',
  pilot:'<div class="ghPilot"><div>Wk 1–2<b>Map</b></div><div>Wk 3–4<b>Baseline</b></div><div>Wk 5–8<b>Pilot</b></div><div>Wk 8<b>Decide</b></div></div>',
  cue:'<div class="ghCue"><span>1:09<b>Percussion</b></span>'+icon('arrow')+'<span>1:18<b>Trumpet call</b></span>'+icon('arrow')+'<span>1:19<b>Solo</b></span></div>',
  scores:'<div class="ghScores"><b>Match 87</b><b>Fit 92</b><b>Win High</b></div>'
 };
 const stageIcons={cue:mark('music'),timing:icon('analysis'),audio:mark('audio'),policy:icon('find'),rewrite:mark('pen'),
  pilot:icon('follow'),scores:icon('analysis')};
 const cache=new Map();
 function album(name,t){
  if(!cache.has(name)){
   const request=name==='covers'?api('portfolio_covers'):t?.cover?api('career_images',{id:name}):api('portfolio_images',{album:name});
   const pending=request.then(({images})=>{
    if(!images||!Object.keys(images).length)throw Error('Missing images');
    return images;
   }).catch(err=>{cache.delete(name);throw err});
   cache.set(name,pending);
  }
  return cache.get(name);
 }
 function picture(src,alt){
  const img=document.createElement('img');
  img.alt=alt;
  img.src='data:image/webp;base64,'+src;
  img.decoding=alt?'async':'auto';
  return img;
 }
 const tags=list=>'<div class="tags">'+(list||[]).map(t=>'<span>'+e(t)+'</span>').join('')+'</div>';
 const title=(c,t)=>e(t?.title||c.name);
 const meta=c=>'<span class="ghRole">'+e([c.role,c.year].filter(Boolean).join(' · '))+'</span>';
 const colours=t=>t.cover?' style="--accent:'+e(t.accent)+';--wash:'+e(t.wash)+'"':'';
 function contribution(c,t){
  if(t.cover)return '<div class="ghWork"><h4>'+(t.flow?'My part':'Details')+'</h4><p>'+e(t.part)+'</p>'+tags(t.tags||c.tags)+
   '<p class="ghSource">Internal name · '+e(c.name)+'<br>Source · '+e(t.source)+'</p></div>';
  return '<details class="ghWork"><summary>My contribution</summary><p>'+e(c.process)+'</p>'+
   (c.result?'<p>'+e(c.result)+'</p>':'')+tags(c.tags)+'</details>';
 }
 function preview(t){
  return '<div class="ghCover'+(t.cover?' ghFull':'')+'" data-cover="'+t.album+'" aria-hidden="true">'+mark(t.start||'case')+'</div>';
 }
 function card({c,t},grid){
  if(!t)return '<article class="ghCard ghUnknown"><h3>'+e(c.name)+'</h3>'+meta(c)+
   '<p>'+e(c.process)+'</p>'+(c.result?'<p>'+e(c.result)+'</p>':'')+(c.repo?link(c):tags(c.tags))+'</article>';
  return '<article class="ghCard gh-'+t.album+'"'+colours(t)+'>'+(grid?preview(t):'')+
   '<div class="ghKicker">'+e(t.field)+meta(c)+'</div>'+
   '<h3><button type="button" class="ghExplore" aria-haspopup="dialog" aria-label="Open '+title(c,t)+'">'+
   title(c,t)+'<span aria-hidden="true">'+icon('next')+'</span></button></h3>'+
   '<p>'+e(t.summary)+'</p>'+
   (t.flow?'<div class="ghFoot">'+mark('route')+'Process map<span>·</span>'+t.screens.length+(t.cover?' pictures':' screens')+'</div>':'')+'</article>';
 }
 function processMap(t){
  const steps=t.flow.map(([who,action,detail,branches],i)=>{
   const end=i===t.flow.length-1;
   const node=i===0?mark(t.start||'case'):end?mark('check'):Array.isArray(branches)?mark('fork'):
    stageIcons[branches]||
    icon(({mapper:'stories',plus:'find',spreekorb:'find',fix:'active',canyon:'draft',podcast:i===1?'find':'draft',silver:'active',desk:'link',worth:i===1?'log':'stories'})[t.album]||['find','analysis','edit'][i-1]||'active');
   const fork=Array.isArray(branches)?'<div class="ghFork">'+branches.map(([name,body])=>'<div><b>'+e(name)+'</b>'+e(body)+'</div>').join('')+'</div>':visuals[branches]||'';
   return '<li><span class="ghNode" aria-hidden="true">'+node+'</span><div><div class="ghKicker">'+e(who)+'</div>'+
    '<h4>'+e(action)+'</h4><p>'+e(detail)+'</p>'+fork+'</div></li>';
  }).join('');
  return '<div class="ghFlow"><h3>'+mark('route')+'Process map</h3><ol role="list">'+steps+'</ol></div>';
 }
 function dialog(parent,kind,label,body){
  const el=document.createElement('dialog');
  el.className='ghDialog '+kind;
  el.setAttribute('aria-label',label);
  el.innerHTML=body;
  el.querySelector('.ghClose').onclick=()=>el.close();
  el.addEventListener('click',ev=>{
   if(ev.target!==el)return;
   const r=el.getBoundingClientRect();
   if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)el.close();
  });
  el.onclose=()=>el.remove();
  parent.append(el);
  el.showModal();
  return el;
 }
 const closeButton=label=>'<button type="button" class="ghClose" aria-label="'+label+'" autofocus>'+mark('close')+'</button>';
 function browseFrames(area,step){
  area.addEventListener('keydown',ev=>{
   if(ev.altKey||ev.ctrlKey||ev.metaKey||!['ArrowLeft','ArrowRight'].includes(ev.key))return;
   if(area.querySelector('.ghActual'))return;
   ev.preventDefault();
   step(ev.key==='ArrowRight'?1:-1);
  });
  let start;
  area.addEventListener('touchstart',ev=>{start=ev.touches.length===1?ev.touches[0]:null},{passive:true});
  area.addEventListener('touchend',ev=>{
   if(!start||area.querySelector('.ghActual'))return;
   const end=ev.changedTouches[0], dx=end.clientX-start.clientX;
   if(Math.abs(dx)>44&&Math.abs(dx)>1.5*Math.abs(end.clientY-start.clientY))step(dx<0?1:-1);
   start=null;
  },{passive:true});
 }
 function enlarge(parent,c,t,shots,index,choose){
  const el=dialog(parent,'ghLightbox',(t.title||c.name)+' pictures',
   '<div class="ghHead"><strong>'+title(c,t)+'</strong><button class="ghSize" type="button" aria-pressed="false">Zoom in</button>'+closeButton('Close image')+'</div>'+
   '<div class="ghPan" tabindex="0" role="region" aria-label="Picture"></div>'+
   '<div class="ghPaging"><button type="button" aria-label="Previous picture">'+icon('back')+'</button>'+
   '<span aria-live="polite"></span><button type="button" aria-label="Next picture">'+icon('next')+'</button></div>');
  const pan=el.querySelector('.ghPan'), control=el.querySelector('.ghSize');
  function size(large){
   pan.classList.toggle('ghActual',large);
   control.setAttribute('aria-pressed',String(large));
   control.textContent=large?'Fit image':'Zoom in';
   pan.scrollTop=pan.scrollLeft=0;
  }
  function move(delta){
   const n=t.screens.length;
   index=(index+delta+n)%n;
   const [label,caption]=t.screens[index];
   size(false);
   pan.replaceChildren(picture(shots[index+1],caption));
   el.querySelector('.ghPaging span').textContent=(index+1)+' / '+n+' · '+label;
   if(delta)choose(index);
  }
  control.onclick=()=>{
   size(!pan.classList.contains('ghActual'));
   pan.focus({preventScroll:true});
  };
  el.querySelector('.ghPaging button').onclick=()=>move(-1);
  el.querySelector('.ghPaging button:last-child').onclick=()=>move(1);
  browseFrames(el,move);
  move(0);
 }
 // A career project without a process map. One picture and the facts beside it.
 function showCase(parent,{c,t}){
  const el=dialog(parent,'ghTour',t.title,head(c,t)+
   '<div class="ghBody"><div class="ghCover ghFull"></div><div><p class="ghLead">'+e(t.summary)+'</p>'+contribution(c,t)+'</div></div>');
  el.setAttribute('style','--accent:'+t.accent+';--wash:'+t.wash);
  el.querySelector('.ghCover').append(picture(t.cover,t.title));
 }
 const head=(c,t)=>'<div class="ghHead"><div><div class="ghKicker">'+e(t.field)+meta(c)+'</div><h2>'+title(c,t)+'</h2></div>'+link(c)+closeButton('Close walkthrough')+'</div>';
 function showTour(parent,{c,t}){
  const route='<div class="ghRoute">'+e(t.from)+icon('arrow')+e(t.to)+'</div>';
  const el=dialog(parent,'ghTour gh-'+t.album,(t.title||c.name)+' walkthrough',head(c,t)+
   '<div class="ghBody"><div class="ghMedia"><button type="button" class="quiet ghJump">Process map ↓</button><div class="ghAlbum" aria-busy="true"></div>'+
   (t.cover?'':'<div class="ghSource">'+e(t.source)+'</div>')+route+
   (t.demo?'<a class="button quiet" target="_blank" rel="noopener noreferrer" href="'+t.demo[0]+'">'+t.demo[1]+icon('link')+'</a>':'')+
   contribution(c,t)+'</div>'+processMap(t)+'</div>');
  if(t.cover)el.setAttribute('style','--accent:'+t.accent+';--wash:'+t.wash);
  const box=el.querySelector('.ghAlbum');
  const flow=el.querySelector('.ghFlow');
  const jump=el.querySelector('.ghJump');
  const back=document.createElement('button');
  back.type='button';
  back.textContent='Pictures ↑';
  back.className='quiet ghReturn';
  flow.querySelector('h3').append(back);
  function showMap(){
   el.scrollTop=flow.offsetTop-el.querySelector('.ghHead').offsetHeight-12;
   back.focus({preventScroll:true});
  }
  jump.onclick=showMap;
  back.onclick=()=>{el.scrollTop=0;box.querySelector('button')?.focus({preventScroll:true})};
  async function load(){
   box.setAttribute('aria-busy','true');
   box.innerHTML='<div class="ghStage" role="status">Loading pictures…</div>';
   try{
    const shots=await album(t.album,t);
    if(!el.open)return;
    if(t.screens.some((_,i)=>!shots[i+1]))throw Error('Incomplete album');
    box.innerHTML='<button type="button" class="ghStage" aria-haspopup="dialog"></button>'+
     '<div class="ghShots" role="group" aria-label="Choose a picture"></div><p class="ghCaption" aria-live="polite"></p>';
    const stage=box.querySelector('.ghStage'), strip=box.querySelector('.ghShots');
    let active;
    const choose=i=>{
     active=i;
     const [label,caption]=t.screens[i];
     const image=picture(shots[i+1],caption);
     const zoom=document.createElement('span');
     zoom.innerHTML=mark('zoom')+'Enlarge';
     stage.replaceChildren(image,zoom);
     stage.setAttribute('aria-label','Enlarge '+label);
     stage.onclick=()=>enlarge(el,c,t,shots,i,choose);
     Array.from(strip.children).forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
     box.querySelector('.ghCaption').textContent=caption;
    };
    t.screens.forEach(([label],i)=>{
     const btn=document.createElement('button');
     btn.type='button';
     btn.append(picture(shots[i+1],''),label);
     btn.onclick=()=>choose(i);
     strip.append(btn);
    });
    browseFrames(box,delta=>{
     choose((active+delta+t.screens.length)%t.screens.length);
     if(strip.contains(document.activeElement))strip.children[active].focus({preventScroll:true});
    });
    choose(t.focus||0);
   }catch{
    if(!el.open)return;
    cache.delete(t.album);
    box.innerHTML='<div class="ghStage" role="status">Pictures unavailable.<button type="button">Retry</button></div>';
    box.querySelector('button').onclick=load;
   }finally{
    box.setAttribute('aria-busy','false');
    if(el.open&&document.activeElement===back)showMap();
   }
  }
  load();
 }
 // book holds the private texts and covers by project id. The GitHub tab passes none.
 return function renderGallery(parent,projects,key,view,book){
  const grid=view==='grid';
  parent.classList.toggle('ghGrid',grid);
  parent.classList.toggle('ghList',!grid);
  const compact=key.replaceAll(' ','');
  const found=projects.map(c=>({c,t:book?book[c.id]&&{...book[c.id],album:c.id}:tours.get(String(c.repo).toLowerCase())})).filter(({c,t})=>
   !key||norm(c.repo).replaceAll(' ','').includes(compact)||norm(c.name).replaceAll(' ','').includes(compact)||
   norm([c.id,c.name,c.process,c.year,c.group,c.role,c.repo,c.result,...(c.tags||[]),t?.title,t?.part,...(t?.tags||[]),
    t?.field,t?.summary,t?.from,t?.to,t?.screens?.flat(),t?.flow?.flat(Infinity)].join(' ')).includes(key));
  const lead=book?found.filter(({t})=>t?.flow):[],more=found.filter(row=>!lead.includes(row)),rows=[...lead,...more];
  const cards=list=>list.map(row=>card(row,grid)).join('');
  const group=name=>'<h2 class="ghGroup">'+name+'</h2>';
  parent.innerHTML=!rows.length?'<p class="summary" role="status">No matching projects. Try a project name or skill.</p>':
   lead.length?group('Signature projects')+cards(lead)+(more.length?group('More projects')+cards(more):''):cards(more);
  const covers=parent.querySelectorAll('[data-cover]');
  if(covers.length)(book?Promise.resolve(Object.fromEntries(rows.map(({c,t})=>[c.id,t?.cover]))):album('covers')).then(images=>{
   for(const cover of covers){
    const src=images[cover.dataset.cover];
    if(src&&cover.isConnected){
     const img=picture(src,'');
     const fallback=cover.firstElementChild;
     img.onerror=()=>cover.replaceChildren(fallback);
     cover.replaceChildren(img);
    }
   }
  }).catch(()=>{}); // The category icons are a usable offline fallback.
  parent.querySelectorAll('.ghCard').forEach((entry,i)=>{
   const open=entry.querySelector('.ghExplore');
   if(open)open.onclick=()=>(rows[i].t.flow?showTour:showCase)(parent,rows[i]);
  });
  return rows.length;
 };
}
