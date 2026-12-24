/* The assistant: what is sent, what comes back, what is checked and how it looks.
   Without an OpenAI key only the duplicate list is used. */
const Assistant=(()=>{
 const writer=()=>typeof Tailoring!=='undefined'?Tailoring:require('./tailoring.js');
 const engine=()=>typeof Desk!=='undefined'?Desk:require('./engine.js');
 const start='Create the CV and the cover letter for this posting.';
 const ats='Raise the ATS match of my CV. Keep the structure and the layout.';
 const names={cv:'CV',letter:'cover letter'};
 const newChat=()=>({messages:[],before:{},after:{},text:''});

 // What the assistant can change. In the CV: headline, summary, highlights and skill lines. Everything else stays as it is.
 const copy={
  cv:d=>({tag:d.tag,intro:d.intro,bullets:[...d.bullets],refs:[...d.tailoring.refs],sections:d.tailoring.sections.map(r=>[...r]),ai:!!d.tailoring.ai}),
  letter:d=>({letter:d.letter,ai:!!d.tailoring.aiLetter})
 };
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function restore(d,kind,old){
  if(kind==='letter'){d.letter=old.letter;d.tailoring.aiLetter=old.ai;return}
  d.tag=old.tag;d.intro=old.intro;d.bullets=[...old.bullets];
  Object.assign(d.tailoring,{refs:[...old.refs],sections:old.sections.map(r=>[...r]),ai:old.ai});
 }

 const skills=d=>writer().skillRows(d.tailoring.sections).map(r=>r[1]);
 const factsOf=(p,extra)=>[p.intro,p.suffix,...p.points,...p.sections.map(x=>x[1]),...p.themes.map(t=>t.tag),...writer().sources(p,extra).map(writer().sourceText)].join('\n');

 // The posting's terms for the ATS match: in the CV, missing but proven by the evidence, missing without proof.
 function keywords(j,p,d,extra){
  const T=writer(), cv=[d.tag,d.intro,...d.bullets,...d.tailoring.sections.map(x=>x[1])].join('\n');
  const proven=new Set(T.coverage(j,factsOf(p,extra)).rows.filter(x=>x.found).map(x=>x.name)), {rows,core}=T.coverage(j,cv);
  const pick=test=>rows.filter(test).map(x=>x.name+(['required','optional'].includes(x.kind)?' ('+x.kind+')':''));
  return {hits:core.hits,total:core.total,score:T.review(j,p,d,extra).score,
   covered:pick(x=>x.found),possible:pick(x=>!x.found&&proven.has(x.name)),gaps:pick(x=>!x.found&&!proven.has(x.name))};
 }

 // 1. What is sent. The server also removes the name, email addresses, phone numbers and links.
 function request(j,p,d,extra,messages){
  const T=writer(), r=p.rules, k=keywords(j,p,d,extra), elsewhere=d.tailoring.sections.map(x=>x[1]).join(' ');
  return {
   posting:['Company: '+j.company,'Title: '+j.title,'Location: '+j.location,'',j.description].join('\n'),
   career:[p.intro,...p.sections.filter(([kind])=>!['bullet','page','foot'].includes(kind)).map(x=>x[1])].join('\n'),
   evidence:T.closest(j,p,d,extra).map(x=>'['+x.id+'] '+x.name+': '+T.sourceText(x)).join('\n'),
   fixed:[r.total&&'The summary must contain '+r.total+'.',
    r.control&&!elsewhere.includes(r.control)&&'One highlight must contain '+r.control+'.',
    r.opportunity&&r.opportunity+' is an opportunity, not a result. Use the word "opportunity" in the same sentence.',
    r.test&&r.test+' comes from a test with synthetic data and three testers. Say both in the same sentence.',
    'The only dollar amounts allowed are '+r.money.join(', ')+'.'].filter(Boolean).join('\n'),
   draft:['Headline: '+d.tag,'Summary: '+d.intro,
    ...d.bullets.map((text,i)=>'Highlight '+(i+1)+' ['+(d.tailoring.refs[i]||'no source')+']: '+text),
    ...skills(d).map((text,i)=>'Skill line '+(i+1)+': '+text),'Letter:',d.letter].join('\n'),
   keywords:['In the CV: '+k.covered.join(', '),'Missing but proven: '+(k.possible.join(', ')||'none'),'Missing without proof: '+(k.gaps.join(', ')||'none')].join('\n'),
   checks:checks(j,p,d,extra).join('\n'),
   messages:messages.map(({role,text})=>({role,text}))
  };
 }

 // 2. What comes back. Returns the previous version of each document that changed.
 function apply(d,reply){
  const before={}, cv=copy.cv(d), letter=copy.letter(d), list=reply.highlights.slice(0,4), notes=[];
  const label=text=>text.includes(':')?writer().norm(text.split(':')[0]):'', old=skills(d);
  if(reply.headline)d.tag=reply.headline;
  if(reply.summary)d.intro=reply.summary;
  if(reply.letter)d.letter=reply.letter;
  if(list.length&&list.length<d.bullets.length)notes.push('Only '+list.length+' of '+d.bullets.length+' highlights came back, so the highlights stay as they were.');
  else if(list.length){d.bullets=list.map(h=>h.text);d.tailoring.refs=list.map(h=>h.sources.slice(0,3).join('+'))}
  // The same number of lines, the same labels and a similar length, or nothing changes. This keeps the layout.
  const fits=reply.skills.length===old.length&&old.every((text,i)=>label(text)===label(reply.skills[i])&&reply.skills[i].length<=text.length+90);
  if(reply.skills.length&&!fits)notes.push('The skill lines came back in another structure, so they stay as they were.');
  else if(reply.skills.length){
   d.tailoring.sections=d.tailoring.sections.map(r=>[...r]);
   writer().skillRows(d.tailoring.sections).forEach((row,i)=>{row[1]=reply.skills[i]});
  }
  if(!same(cv,copy.cv(d))){before.cv=cv;d.tailoring.ai=true}
  if(!same(letter,copy.letter(d))){before.letter=letter;d.tailoring.aiLetter=true}
  return {before,notes};
 }

 // 3. What is checked. The usual mistake of a language model is a figure, tool or name that is not in the evidence.
 // Capitalised words inside a sentence. The first word of a sentence or label does not count.
 const capitals=text=>text.split(/[.!?:;\n"“”()]+/).flatMap(s=>s.trim().split(/\s+/).slice(1))
  .map(w=>w.replace(/['’]s$|[^\p{L}\p{N}]+$/gu,'')).filter(w=>/^\p{Lu}[\p{L}\p{N}]/u.test(w));
 function checks(j,p,d,extra){
  const T=writer(), evidence=T.sources(p,extra), notes=[];
  d.bullets.forEach((text,i)=>{
   const source=T.sourceOf(d.tailoring.refs[i],evidence);
   const added=source?T.missing(text,T.sourceText(source)):[];
   if(!source)notes.push('Highlight '+(i+1)+' has no source. Check it against your records.');
   else if(added.length)notes.push('Highlight '+(i+1)+' says '+added.join(', ')+'. Its source “'+source.name+'” does not.');
  });
  const facts=factsOf(p,extra), letter=T.body(j,d), known=new Set(T.norm([facts,j.company,j.title,j.location,j.description].join(' ')).split(' '));
  let unknown=capitals([d.intro,...d.bullets,...skills(d),letter].join('\n')).filter(w=>!T.norm(w).split(' ').every(x=>known.has(x)));
  // German capitalises every noun, so a long list only shows that the text is German.
  if(unknown.length>12)unknown=[];
  unknown=[...new Set([...T.missing([d.tag,d.intro,...skills(d),letter].join('\n'),facts),...unknown])];
  if(unknown.length)notes.push('Not in your evidence · '+unknown.join(', ')+'. Check how the text uses it.');
  if(!d.letter.includes(p.head[0]))notes.push('The letter does not end with your name.');
  return [...notes,...engine().validate(d)];
 }

 // The change in numbers and the changed skill lines, calculated by the app and not by the model.
 function progress(a,b,old,d){
  const step=(x,y)=>x===y?y:x+' → '+y, was=writer().skillRows(old.sections).map(r=>r[1]);
  return ['CV keywords '+step(a.hits,b.hits)+' of '+b.total+(b.score==null?'':' · Document readiness '+step(a.score,b.score)),
   ...(b.possible.length?['Proven but still missing · '+b.possible.join(', ')]:[]),
   ...(b.gaps.length?['Missing without evidence, so not added · '+b.gaps.join(', ')]:[]),
   ...skills(d).filter((text,i)=>text!==was[i]).map(text=>'New skill line · '+text)];
 }

 // 4. How it looks.
 function panel(chat,d,{e,btn}){
  const head='<section id="draftChat"><h3>Assistant</h3>';
  if(d.tailoring?.version!==2)return head+'<p>This draft has an older format. Choose Preview updated drafts above, then ask for changes here.</p></section>';
  const old=(kind,v)=>kind==='letter'?v.letter:[v.tag,v.intro,...v.bullets,...writer().skillRows(v.sections).map(r=>r[1])].join('\n\n');
  const log=chat.messages.map(m=>'<div class="chatMessage '+m.role+'"><p>'+e(m.text)+'</p>'+(m.info?.length?'<p class="chatInfo">'+m.info.map(e).join('<br>')+'</p>':'')+
   (m.notes?.length?'<ul>'+m.notes.map(n=>'<li>'+e(n)+'</li>').join('')+'</ul>':'')+'</div>').join('');
  // Each changed document waits here until it is kept or undone.
  const change=kind=>'<div class="chatChange"><b>New '+names[kind]+'</b>'+btn('chatKeep','Keep','outline',kind)+btn('chatUndo','Undo','outline',kind)+
   '<details><summary>Previous version</summary><p>'+e(old(kind,chat.before[kind]))+'</p></details></div>';
  return head+'<p>One chat for your CV and cover letter. Tell me what to write or change. Nothing is saved until you choose Save drafts.</p>'+
   (log?'<div class="chatLog" role="log" aria-label="Chat with the assistant">'+log+'</div>':'')+Object.keys(chat.before).map(change).join('')+
   '<label>Your comment<textarea id="chatText" rows="3" maxlength="2000" placeholder="For example: make the letter shorter">'+e(chat.text)+'</textarea></label>'+
   '<div class="actions">'+btn('chatSend','Send','primary')+(log?'':btn('chatStart','Create CV and letter','outline'))+btn('chatAts','Improve ATS match','outline')+
   '<span class="hint">Sends the posting, your CV text and matching evidence to OpenAI. Your name and contact details stay here.</span></div></section>';
 }
 function duplicates(found,ticked,jobs,{e,btn,when,stages}){
  const job=id=>jobs.find(j=>j.id===id), marks=found.marks.filter(m=>['new','shortlisted'].includes(job(m.id)?.stage)&&job(m.other));
  const line=m=>{
   const a=job(m.id), b=job(m.other);
   return '<li><label><input type="checkbox" data-duplicate="'+e(a.id)+'"'+(ticked.has(a.id)?' checked':'')+'><span><strong>'+e(a.company)+'</strong> · '+e(a.title)+'</span></label>'+
    '<span class="badge '+(m.applied?'warn':'')+'">'+(m.applied?'Already applied':'Duplicate')+'</span>'+
    '<p>Same as '+e(b.title)+' at '+e(b.company)+' · '+e(stages[b.stage])+(b.date?' · '+e(when(b.date)):'')+'<br>'+e(m.reason)+'</p>'+
    btn('select','Open the other entry','quiet',b.id)+'</li>';
  };
  return '<section id="duplicates"><div class="between"><h3>'+(marks.length?marks.length+' role'+(marks.length===1?'':'s')+' marked':'No duplicates found')+'</h3>'+btn('closeDuplicates','Close','quiet')+'</div>'+
   '<p>'+(marks.length?'Tick what you want to remove. Trash can be restored under Your data.':'Compared '+found.checked+' saved roles with your whole board.')+'</p>'+
   (found.warning?'<p class="check">'+e(found.warning)+' The written rules were used.</p>':found.assistant?
    '<p class="hint">OpenAI compared company, title, city, date, status and the start of each posting. It received no CV and no notes.</p>':found.assistant===false?'':
    '<p class="hint">Checked with the written rules only. With an OpenAI key, translated titles, short forms and recruiter ads are found too.</p>')+
   (marks.length?'<ul>'+marks.map(line).join('')+'</ul><div class="actions">'+btn('trashDuplicates','Move selected to Trash','danger')+btn('tickDuplicates','Tick all','quiet')+'</div>':'')+'</section>';
 }
 return {start,ats,newChat,copy,same,restore,keywords,request,apply,checks,progress,panel,duplicates};
})();
if(typeof module!=='undefined')module.exports=Assistant;
