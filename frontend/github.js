/* Ironhack and GitHub share one gallery and image cache. Repository names identify the demos.
   Each screen has a short label and a description. Each step names the actor,
   their action, what changes, and optional branches at a decision or handoff. */
function projectGallery({api,e,icon,link,norm}) {
 const tours = new Map([
  ['ecommerce_customersatisfaction_adiadoption', {
   album:'spreekorb', field:'Customer service', source:'Synthetic support emails', start:'mail', focus:1,
   summary:'Support agents compare a draft with the relevant policy before deciding how to handle a customer email.',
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
   summary:'One employee request produces a practical fix and a separate assessment for the AI team.',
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
   summary:'A marketer turns a product brief into channel-specific copy and reviews brand checks before export.',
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
  ['podcast-repo-final', {
   album:'podcast', field:'Research access', source:'Sample summary and local audio', start:'audio', focus:2,
   summary:'A reader can hear the main findings of a scientific paper in their preferred language and tone.',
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
   summary:'A simulated bank interview becomes a plan to measure which campaigns lead to closed deals.',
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
  ['el-oido', {
   album:'oido', field:'Music education', source:'Practice preview · Sample song data', start:'music',
   summary:'Salsa dancers isolate instruments and practise hearing a change before it happens.',
   from:'Salsa track', to:'Recognition drill',
   screens:[
    ['Instruments','The colourful lanes show when each instrument plays. The dancer can solo the timbal or mute the vocals.'],
    ['Song map','The overview places the current eight-count inside the song and marks where the next section starts.'],
    ['Practice','The music pauses before a transition. The dancer predicts the next event and gets feedback on the answer.']
   ],
   flow:[
    ['Dancer','Chooses a song','The player lines up instrument tracks, song sections and key musical changes.'],
    ['Dancer','Isolates a musical cue','Jump to a break or the start of the mambo. Solo the timbal, slow down and loop eight counts.','counts'],
    ['Practice mode','Pauses before the change','The dancer listens to the lead-in and predicts what comes next without seeing the answer.'],
    ['Dancer','Checks the prediction','Replay the cue after feedback, then try another moment to recognise the change by ear.']
   ]
  }],
  ['careerdesk', {
   album:'desk', field:'Job search', source:'Demo workspace · Sample applications', start:'case', focus:1,
   summary:'A job seeker compares requirements with their experience, prepares documents and tracks what happens after applying.',
   from:'Job posting', to:'Recorded outcome',
   screens:[
    ['Today','The demo workspace brings one unfinished application to the top of the queue.'],
    ['Role review','A sample role shows Match, Fit and Win alongside the requirements to check before preparing documents.'],
    ['Analysis','The demo dashboard shows application volume over time and the status of submitted applications.']
   ],
   flow:[
    ['Job seeker','Finds a vacancy','A daily search or pasted posting feeds the same review process. Duplicate checks keep repeated roles out.'],
    ['Career Desk','Checks requirements and evidence','The sample role shows three scores alongside language and location requirements.','scores'],
    ['Applicant','Decides what to pursue','Dismiss, save for later or shortlist a role and draft a CV and letter with relevant project evidence.'],
    ['Applicant','Reviews and applies personally','The applicant edits the documents, downloads the PDFs and submits them on the employer’s site.'],
    ['Job seeker','Tracks replies and next steps','Submission dates, follow-ups and stages feed the application log and show where applications progress.']
   ]
  }]
 ]);
 const symbols={
  mail:'M3 5h18v14H3z M3 6l9 7 9-7',
  notes:'M4 3h16v12l-6 6H4z M14 21v-6h6 M8 8h8 M8 12h5',
  pen:'M4 20l5-1L21 7l-4-4L5 15z M13 7l4 4 M5 15l4 4',
  audio:'M3 10v4 M7 6v12 M12 2v20 M17 6v12 M21 10v4',
  bank:'M2 9l10-6 10 6H2z M5 12v6 M12 12v6 M19 12v6 M2 21h20',
  music:'M9 17V6l11-3v12 M9 10l11-3 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0 M20 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0',
  case:'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M12 12v3',
  route:'M4 4h5v5H4z M15 15h5v5h-5z M9 6.5h8.5V12 M12 17.5H6.5V12 M15 10l2.5 2.5L20 10',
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
  counts:'<div class="ghCounts"><b>Practice loop · Bar 24</b><div>'+[1,2,3,4,5,6,7,8].map(n=>'<span>'+n+'</span>').join('')+'</div></div>',
  scores:'<div class="ghScores"><b>Match 89</b><b>Fit 86</b><b>Win 68</b></div>'
 };
 const stageIcons={timing:icon('analysis'),audio:mark('audio'),policy:icon('find'),rewrite:mark('pen'),
  pilot:icon('follow'),counts:mark('audio'),scores:icon('analysis')};
 const cache=new Map();
 function album(name){
  if(!cache.has(name)){
   const pending=api('portfolio_images',{album:name}).then(({images})=>{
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
 function contribution(c){
  return '<details class="ghWork"><summary>My contribution</summary><p>'+e(c.process)+'</p>'+
   (c.result?'<p>'+e(c.result)+'</p>':'')+'<div class="tags">'+(c.tags||[]).map(t=>'<span>'+e(t)+'</span>').join('')+'</div></details>';
 }
 function card({c,t},iron){
  const role=iron?[c.role,c.year].filter(Boolean).join(' · '):'';
  const heading='<h3>'+e(c.name)+'</h3>'+(role?'<div class="ghSource">'+e(role)+'</div>':'');
  if(!t)return '<article class="ghCard ghUnknown">'+heading+'<p>'+e(c.process)+'</p>'+
   (c.result?'<p>'+e(c.result)+'</p>':'')+link(c)+'</article>';
  return '<article class="ghCard gh-'+t.album+'">'+
   '<button type="button" class="ghCover" aria-haspopup="dialog" aria-label="Explore '+e(c.name)+' screenshots and process map">'+
   '<span class="ghWindow"><span class="ghPlaceholder">Loading preview…</span></span></button>'+
   '<div class="ghCopy"><div class="ghKicker">'+mark(t.start)+e(t.field)+'</div>'+heading+'<p>'+e(t.summary)+'</p>'+
   '<div class="ghRoute">'+e(t.from)+icon('arrow')+e(t.to)+'</div>'+
   '<div class="ghActions"><button type="button" class="ghExplore" aria-haspopup="dialog" aria-label="View '+e(c.name)+' process map">'+mark('route')+'View process map</button>'+link(c)+'</div></div></article>';
 }
 function processMap(t){
  const steps=t.flow.map(([who,action,detail,branches],i)=>{
   const end=i===t.flow.length-1;
   const node=i===0?mark(t.start):end?mark('check'):Array.isArray(branches)?mark('fork'):
    stageIcons[branches]||
    icon(({spreekorb:'find',fix:'active',canyon:'draft',podcast:i===1?'find':'draft',silver:'active',oido:'guide',desk:i===2?'draft':'link'})[t.album]);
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
 function enlarge(parent,src,caption,label){
  const el=dialog(parent,'ghLightbox',label,
   '<div class="ghHead"><strong>'+e(label)+'</strong><button class="ghSize" type="button" aria-pressed="false">Zoom in</button>'+closeButton('Close image')+'</div>'+
   '<div class="ghPan" tabindex="0" role="region" aria-label="Screenshot"></div>');
  const pan=el.querySelector('.ghPan'), control=el.querySelector('.ghSize');
  pan.append(picture(src,caption));
  control.onclick=()=>{
   const large=pan.classList.toggle('ghActual');
   control.setAttribute('aria-pressed',String(large));
   control.textContent=large?'Fit image':'Zoom in';
   pan.scrollTop=pan.scrollLeft=0;
   pan.focus({preventScroll:true});
  };
 }
 function showTour(parent,{c,t},openMap){
  const el=dialog(parent,'ghTour gh-'+t.album,c.name+' walkthrough',
   '<div class="ghHead"><div><div class="ghKicker">'+e(t.field)+'</div><h2>'+e(c.name)+'</h2></div>'+link(c)+closeButton('Close walkthrough')+'</div>'+
   '<div class="ghBody"><div class="ghMedia"><div class="ghAlbum" aria-busy="true"></div>'+
   '<div class="ghSource">'+e(t.source)+'</div>'+contribution(c)+'</div>'+processMap(t)+'</div>');
  const box=el.querySelector('.ghAlbum');
  const flow=el.querySelector('.ghFlow');
  const media=el.querySelector('.ghMedia');
  // On narrow screens the two columns stack. Keep the requested view in reach.
  const stacked=()=>flow.offsetTop>media.offsetTop+50;
  function showMap(){
   if(stacked())el.scrollTop=flow.offsetTop-el.querySelector('.ghHead').offsetHeight-12;
  }

  const back=document.createElement('button');
  back.type='button';
  back.textContent='Screenshots ↑';
  back.className='quiet ghReturn';
  back.onclick=()=>{openMap=false;el.scrollTop=0;box.querySelector('button')?.focus({preventScroll:true})};
  flow.querySelector('h3').append(back);
  async function load(){
   box.setAttribute('aria-busy','true');
   box.innerHTML='<div class="ghStage" role="status">Loading screenshots…</div>';
   try{
    const shots=await album(t.album);
    if(!el.open)return;
    if(t.screens.some((_,i)=>!shots[i+1]))throw Error('Incomplete album');
    box.innerHTML='<button type="button" class="ghStage" aria-haspopup="dialog"></button>'+
     '<div class="ghShots" role="group" aria-label="Choose a screenshot"></div><p class="ghCaption" aria-live="polite"></p>';
    const stage=box.querySelector('.ghStage'), strip=box.querySelector('.ghShots');
    const choose=i=>{
     const [label,caption]=t.screens[i];
     const image=picture(shots[i+1],caption);
     const zoom=document.createElement('span');
     zoom.innerHTML=mark('zoom')+'Enlarge';
     stage.replaceChildren(image,zoom);
     stage.setAttribute('aria-label','Enlarge '+label+' screenshot');
     stage.onclick=()=>enlarge(el,shots[i+1],caption,c.name+' · '+label);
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
    choose(t.focus||0);
   }catch{
    if(!el.open)return;
    cache.delete(t.album);
    box.innerHTML='<div class="ghStage" role="status">Screenshots unavailable.<button type="button">Retry</button></div>';
    box.querySelector('button').onclick=load;
   }finally{
    box.setAttribute('aria-busy','false');
    if(el.open&&openMap)showMap();
   }
  }
  load();
  if(openMap)showMap();
 }
 return function renderGallery(parent,projects,key,collection){
  const iron=collection==='iron';
  const rows=projects.map(c=>({c,t:tours.get(String(c.repo).toLowerCase())})).filter(({c,t})=>
   !key||norm([c.id,c.name,c.process,c.year,c.group,c.role,c.repo,c.result,...(c.tags||[]),
    t?.field,t?.summary,t?.from,t?.to,t?.screens.flat(),t?.flow.flat(Infinity)].join(' ')).includes(key));
  const empty=iron?'No matching Ironhack projects.':'No matching repositories.';
  parent.innerHTML=rows.length?rows.map(row=>card(row,iron)).join(''):'<p class="summary" role="status">'+empty+' Try a project name or skill.</p>';
  const entries=Array.from(parent.querySelectorAll('.ghCard'));
  entries.forEach((entry,i)=>{
   entry.querySelectorAll('button').forEach(button=>button.onclick=()=>showTour(parent,rows[i],button.classList.contains('ghExplore')));
  });
  if(!rows.some(r=>r.t))return;
  // A search or tab change can replace the grid while the covers are in flight.
  const paint=images=>entries.forEach((entry,i)=>{
   const win=entry.querySelector('.ghWindow');
   if(!entry.isConnected||!win)return;
   const src=images?.[rows[i].t.album];
   if(src)win.replaceChildren(picture(src,''));
   else win.querySelector('.ghPlaceholder').textContent='Open project walkthrough';
  });
  album('covers').then(paint,()=>paint(null));
 };
}
