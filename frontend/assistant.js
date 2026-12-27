/* The assistant: what is sent, what comes back, what is checked and how it looks.
   Without an OpenAI key only the duplicate list is used. */
const Assistant=(()=>{
 const writer=()=>typeof Tailoring!=='undefined'?Tailoring:require('./tailoring.js');
 const engine=()=>typeof Desk!=='undefined'?Desk:require('./engine.js');
 const start='Create the CV and the cover letter for this posting.';
 const ats='Raise the ATS match of my CV. Keep the structure and the layout.';
 const outreach='Write the outreach message for this posting.';
 const fix='The app checked your text. Correct only these points and keep everything else:\n- ';
 const names={cv:'CV',letter:'cover letter',contact:'outreach message'};
 const newChat=()=>({messages:[],before:{},after:{},text:'',problems:0,last:[]});

 // What the assistant can change. In the CV: headline, summary, highlights and skill lines. Everything else stays as it is.
 const copy={
  cv:d=>({tag:d.tag,intro:d.intro,bullets:[...d.bullets],refs:[...d.tailoring.refs],sections:d.tailoring.sections.map(r=>[...r]),ai:!!d.tailoring.ai}),
  letter:d=>({letter:d.letter,ai:!!d.tailoring.aiLetter}),
  contact:d=>({contact:d.contact,ai:!!d.tailoring.aiContact})
 };
 const versions=d=>({cv:copy.cv(d),letter:copy.letter(d),contact:copy.contact(d)});
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function restore(d,kind,old){
  if(kind==='letter'){d.letter=old.letter;d.tailoring.aiLetter=old.ai;return}
  if(kind==='contact'){d.contact=old.contact;d.tailoring.aiContact=old.ai;return}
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

 // The outreach message starts with the recipient and ends with the first name. Neither is sent.
 const recipient=d=>d.contact.match(/^Hi (.+?),/)?.[1]||'[name]';
 const hidden=(p,d)=>{
  const lines=d.contact.replace(/^Hi .+?,/,'Hi [recipient],').trimEnd().split('\n');
  if(lines.at(-1)===p.head[0].split(' ')[0])lines[lines.length-1]='[name]';
  return lines.join('\n');
 };

 // 1. What is sent. The server also removes the name, email addresses, phone numbers and links.
 function request(j,p,d,extra,messages,open,create,needs=[]){
  const T=writer(), r=p.rules, k=keywords(j,p,d,extra), elsewhere=d.tailoring.sections.map(x=>x[1]).join(' ');
  const found=T.answers(needs,p,T.sources(p,extra)); // the findings of the AI reading
  return {
   posting:['Company: '+j.company,'Title: '+j.title,'Location: '+j.location,'',j.description].join('\n'),
   career:[p.intro,...p.sections.filter(([kind])=>!['bullet','page','foot'].includes(kind)).map(x=>x[1])].join('\n'),
   evidence:T.closest(j,p,d,extra,found).map(x=>'['+x.id+'] '+x.name+': '+T.sourceText(x)).join('\n'),
   must_haves:found.map(n=>'- '+n.label+': '+({met:'proven',missing:'not proven'}[n.status]||'partly proven')+
    (n.status==='missing'?'':' by '+(n.ids.map(id=>'['+id+']').join(' ')||'career'))).join('\n'),
   fixed:[r.total&&'The summary must contain '+r.total+'.',
    r.control&&!elsewhere.includes(r.control)&&'One highlight must contain '+r.control+'.',
    r.opportunity&&r.opportunity+' is an opportunity, not a result. Use the word "opportunity" in the same sentence.',
    r.test&&r.test+' comes from a test with synthetic data and three testers. Say both in the same sentence.',
    'The only dollar amounts allowed are '+r.money.join(', ')+'.'].filter(Boolean).join('\n'),
   create:!!create, open:names[open],
   draft:['Headline: '+d.tag,'Summary: '+d.intro,
    ...d.bullets.map((text,i)=>'Highlight '+(i+1)+' ['+(d.tailoring.refs[i]||'no source')+']: '+text),
    ...skills(d).map((text,i)=>'Skill line '+(i+1)+': '+text),'Letter:',d.letter,'Outreach message:',hidden(p,d)].join('\n'),
   keywords:['In the CV: '+k.covered.join(', '),'Missing but proven: '+(k.possible.join(', ')||'none'),'Missing without proof: '+(k.gaps.join(', ')||'none')].join('\n'),
   checks:checks(j,p,d,extra).join('\n'),
   messages:messages.map(({role,text})=>({role,text}))
  };
 }

 // 2. What comes back. Returns what could not be used.
 function apply(d,reply){
  const before=versions(d), list=reply.highlights.slice(0,4), notes=[];
  const label=text=>text.includes(':')?writer().norm(text.split(':')[0]):'', old=skills(d);
  if(reply.headline)d.tag=reply.headline;
  if(reply.summary)d.intro=reply.summary;
  if(reply.letter)d.letter=reply.letter;
  if(reply.outreach)d.contact=reply.outreach.replace('[recipient]',recipient(d));
  if(list.length&&list.length<d.bullets.length)notes.push('Only '+list.length+' of '+d.bullets.length+' highlights came back, so the highlights stay as they were.');
  // A highlight starts with a capital letter. Names such as "n8n" or "iPhone" keep their spelling.
  else if(list.length){d.bullets=list.map(h=>h.text.replace(/^\p{Ll}(?=\p{Ll}*(?:[\s:,-]|$))/u,c=>c.toUpperCase()));d.tailoring.refs=list.map(h=>h.sources.slice(0,3).join('+'))}
  // The same number of lines, the same labels and a similar length, or nothing changes. This keeps the layout.
  const fits=reply.skills.length===old.length&&old.every((text,i)=>label(text)===label(reply.skills[i])&&reply.skills[i].length<=text.length+90);
  if(reply.skills.length&&!fits)notes.push('The skill lines came back in another structure, so they stay as they were.');
  else if(reply.skills.length){
   d.tailoring.sections=d.tailoring.sections.map(r=>[...r]);
   writer().skillRows(d.tailoring.sections).forEach((row,i)=>{row[1]=reply.skills[i]});
  }
  for(const [kind,flag] of [['cv','ai'],['letter','aiLetter'],['contact','aiContact']])if(!same(before[kind],copy[kind](d)))d.tailoring[flag]=true;
  return notes;
 }

 // 3. What is checked. The usual mistake of a language model is a figure, tool or name that is not in the evidence.
 // Capitalised words inside a sentence. The first word of a sentence or label does not count.
 const capitals=text=>text.split(/[.!?:;\n"“”()]+/).flatMap(s=>s.trim().split(/\s+/).slice(1))
  .map(w=>w.replace(/['’]s$|[^\p{L}\p{N}]+$/gu,'')).filter(w=>/^\p{Lu}[\p{L}\p{N}]/u.test(w));
 // The employer's name with one letter too many, missing or wrong, as in "Ceddar" for "Cedar".
 // shortcut: a slip in the first or last letter is not found, because every plural would raise a false alarm.
 const slip=(a,b)=>{
  let start=0, end=0;
  while(start<a.length&&a[start]===b[start])start++;
  while(end<Math.min(a.length,b.length)-start&&a.at(-1-end)===b.at(-1-end))end++;
  return start>0&&end>0&&Math.max(a.length,b.length)-start-end===1;
 };
 // Every note names its document, or the assistant corrects just one of them.
 const texts=d=>({cv:[d.tag,d.intro,...d.bullets].join('\n'),letter:d.letter,contact:d.contact});
 function misspelled(j,text,facts){
  const words=t=>[...new Set(t.match(/[\p{L}\p{N}]{4,}/gu))], own=words(facts.toLowerCase()), usual=[...own,...words([j.company,j.title,j.description].join(' ').toLowerCase())];
  // Ordinary words in a company name, such as "Contact" or "Services", are not compared.
  return words(j.company).filter(name=>name.length>4&&!own.includes(name.toLowerCase())).flatMap(name=>words(text)
   .filter(w=>/^\p{Lu}/u.test(w)&&!usual.includes(w.toLowerCase())&&slip(w.toLowerCase(),name.toLowerCase()))
   .map(w=>'“'+w+'”. The employer is “'+name+'”.'));
 }
 // Internal names: a project title from the evidence that reads like a name, such as "ReturnsBot" or "Care in a Box".
 // Only the changed documents count.
 // shortcut: a name inside a longer title is not found, because ordinary words would raise a false alarm.
 function internal(j,p,d,extra,kinds,open){
  const known=[open,j.company,j.title,j.description,...skills(d)].join('\n');
  const titles=[...new Set(writer().sources(p,extra).map(x=>x.name.split(/ · | \(/)[0]))].filter(name=>/\p{Ll}/u.test(name)&&/.\p{Lu}/u.test(name)&&!known.includes(name));
  return kinds.flatMap(kind=>titles.filter(name=>texts(d)[kind].includes(name))
   .map(name=>({name,note:'The '+names[kind]+' says “'+name+'”. This is an internal project name. Say what it is or does instead.'})));
 }
 const letterOf=(j,d)=>writer().body(j,d)+'\n'+writer().body(j,{letter:d.contact.replace(/^Hi .+?,/,'')});
 // Problems that the assistant can correct. Most of them also block the PDF.
 function checks(j,p,d,extra){
  const T=writer(), evidence=T.sources(p,extra), notes=[];
  d.bullets.forEach((text,i)=>{
   const source=T.sourceOf(d.tailoring.refs[i],evidence);
   const added=source?T.missing(text,T.sourceText(source)):[];
   if(!source)notes.push('Highlight '+(i+1)+' has no source. Check it against your records.');
   else if(added.length)notes.push('Highlight '+(i+1)+' says '+added.join(', ')+'. Its source “'+source.name+'” does not.');
  });
  const figures=T.missing([d.tag,d.intro,...skills(d),letterOf(j,d)].join('\n'),factsOf(p,extra)).filter(x=>/\d/.test(x));
  if(figures.length)notes.push('Not in your evidence · '+figures.join(', ')+'.');
  if(!d.letter.includes(p.head[0]))notes.push('The letter does not end with your name.');
  for(const [kind,text] of Object.entries(texts(d))){
   const own=text.match(/\bmy evidence\b|\bevidence does(?: not|n['’]t)\b/i);
   notes.push(...[...misspelled(j,text,factsOf(p,extra)),...(own?['“'+own[0]+'”. The employer does not know this app. Say directly what you have or have not done.']:[])].map(x=>'The '+names[kind]+' says '+x));
  }
  return [...notes,...engine().validate(d)];
 }
 // Tools and names that the evidence does not contain. A letter may name one as an honest gap, so only the applicant can judge this.
 function mentions(j,p,d,extra){
  const T=writer(), facts=factsOf(p,extra), letter=letterOf(j,d), known=new Set(T.norm([facts,p.head[0],j.company,j.title,j.location,j.description].join(' ')).split(' '));
  let unknown=capitals([d.intro,...d.bullets,...skills(d),letter].join('\n')).filter(w=>!T.norm(w).split(' ').every(x=>known.has(x)));
  // German capitalises every noun, so a long list only shows that the text is German.
  if(unknown.length>12)unknown=[];
  unknown=[...new Set([...T.missing([d.tag,d.intro,...skills(d),letter].join('\n'),facts).filter(x=>!/\d/.test(x)),...unknown])];
  return unknown.length?['Not in your evidence · '+unknown.join(', ')+'. Check how the text uses it.']:[];
 }
 // The word counts of a new CV and letter. The limits come from the table in assistant_prompt.md. 10% more or less is fine.
 function format(d,limits){
  const notes=[], count=t=>t.trim().split(/\s+/).length;
  const test=(name,text,key)=>{const [from,to]=limits[key]||[0,Infinity], n=count(text);if(n<from*.9||n>to*1.1)notes.push(name+' has '+n+' words. The format asks for '+from+' to '+to+'.')};
  test('The summary',d.intro,'Summary');
  d.bullets.forEach((text,i)=>{const at=text.indexOf(':');test('The label of highlight '+(i+1),text.slice(0,at),'Highlight label');test('The text of highlight '+(i+1),text.slice(at+1),'Highlight text')});
  test('The letter',d.letter,'Letter');
  return notes;
 }

 // The change in numbers and the changed skill lines, calculated by the app and not by the model.
 function progress(a,b,old,d){
  const step=(x,y)=>x===y?y:x+' → '+y, was=writer().skillRows(old.sections).map(r=>r[1]);
  return ['CV keywords '+step(a.hits,b.hits)+' of '+b.total+(b.score==null?'':' · Document readiness '+step(a.score,b.score)),
   ...(b.possible.length?['Proven but still missing · '+b.possible.join(', ')]:[]),
   ...(b.gaps.length?['Missing without evidence, so not added · '+b.gaps.join(', ')]:[]),
   ...skills(d).filter((text,i)=>text!==was[i]).map(text=>'New skill line · '+text)];
 }

 // The answer of the ATS button when no proven term is missing. A model would only reword the CV.
 const complete=k=>k.total&&!k.possible.length&&({role:'assistant',text:'Every term that your evidence proves is already in your CV: '+k.hits+' of '+k.total+'. I changed nothing.',
  info:k.gaps.length?['Missing without evidence, so not added · '+k.gaps.join(', '),'Do you have this experience? Describe it in a comment.']:[],notes:[]});

 // 4. How it looks: one chat below the tabs, for the document that is open.
 const finish={cv:['pdf','Download CV PDF'],letter:['pdf','Download letter PDF'],contact:['copy','Copy message']};
 const example={cv:'focus more on AI projects',letter:'make the letter shorter',contact:'ask for a short call'};
 function panel(chat,d,tab,{e,btn}){
  if(d.tailoring?.version!==2)return '<div id="draftChat"><p>This draft has an older format. Choose Preview updated drafts above, then ask for changes here.</p></div>';
  const old=(kind,v)=>kind==='letter'?v.letter:kind==='contact'?v.contact:[v.tag,v.intro,...v.bullets,...writer().skillRows(v.sections).map(r=>r[1])].join('\n\n');
  const log=chat.messages.map(m=>'<div class="chatMessage '+m.role+'"><p>'+e(m.text)+'</p>'+(m.info?.length?'<p class="chatInfo">'+m.info.map(e).join('<br>')+'</p>':'')+
   (m.notes?.length?'<ul>'+m.notes.map(n=>'<li>'+e(n)+'</li>').join('')+'</ul>':'')+'</div>').join('');
  // Each finished document offers its own PDF: the ones of the last reply and the open one.
  const ready=Object.keys(finish).filter(kind=>chat.before[kind]&&(kind===tab||chat.last.includes(kind))).map(kind=>'<div class="chatChange"><p><b>Your '+names[kind]+' is '+(chat.problems?'changed':'ready')+'.</b> '+
   (chat.problems?'Check the points above first.':kind==='contact'?'Copy it and add the name.':'Download it as a PDF?')+'</p>'+
   btn(...finish[kind],'primary',kind)+btn('chatUndo','Undo','outline',kind)+
   '<details><summary>Previous version</summary><p>'+e(old(kind,chat.before[kind]))+'</p></details></div>').join('');
  return '<div id="draftChat">'+(log?'<div class="chatLog" role="log" aria-label="Chat with the assistant">'+log+'</div>':'')+ready+
   '<label>Ask the assistant<textarea id="chatText" rows="2" maxlength="2000" placeholder="For example: '+example[tab]+'">'+e(chat.text)+'</textarea></label>'+
   '<div class="actions">'+btn('chatSend','Send',ready?'outline':'primary')+
   (tab==='contact'?btn('chatOutreach','Write message','outline'):chat.messages.some(m=>m.text===start)?'':btn('chatStart','Create CV and letter','outline'))+
   (tab==='cv'?btn('chatAts','Improve ATS match','outline'):'')+'</div>'+
   '<p class="hint">Sends the posting, your CV text and matching evidence to OpenAI. Your name and contact details stay here.</p></div>';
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
    '<p class="hint">Checked with the written rules only. With AI, translated titles, short forms and recruiter ads are found too.</p>')+
   (marks.length?'<ul>'+marks.map(line).join('')+'</ul><div class="actions">'+btn('trashDuplicates','Move selected to Trash','danger')+btn('tickDuplicates','Tick all','quiet')+'</div>':'')+'</section>';
 }
 return {start,ats,outreach,fix,newChat,copy,versions,same,restore,keywords,request,apply,misspelled,internal,checks,mentions,format,progress,complete,panel,duplicates};
})();
if(typeof module!=='undefined')module.exports=Assistant;
