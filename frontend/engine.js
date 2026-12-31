'use strict';
const Desk=(()=>{
 const themes=[
  {name:'Operations',re:/process excellence|operational excellence|continuous improvement|process improvement|operating model|standardisation|standardization|lean six sigma|kaizen|process owner|process management|process optim|process design|process mapping|lean management|standardise|standardize|change management|business transformation/gi,point:0},
  {name:'Customer experience',re:/customer (?:support|care|service|experience|operations)|partner support|contact cent(?:er|re)|voice of (?:the )?(?:customer|partner)|defect elimination|contact rate|support operations|customer journey|service quality|customer satisfaction|\bcx\b/gi,point:1},
  {name:'AI delivery',re:/\bai\b|artificial intelligence|generative ai|automation|workflow automation|\bgenai\b|agentic|\bllms?\b|ai adoption|enablement|\bn8n\b|\brag\b|machine learning|digital transformation/gi,point:2},
  {name:'Manufacturing',re:/production line|manufacturing|supplier quality|factory|quality management|quality assurance|quality control|supplier audit|plant |physical product|food safety|procurement|industrial engineering|production process|process capability|incoming quality/gi,point:3},
  {name:'Risk & controls',re:/fraud|abuse|access control|risk mitigation|trust (?:and|&) safety|internal control|governance|compliance|access management|permission|integrity/gi,point:1},
  {name:'Business planning',re:/business steering|business operations|annual planning|corporate planning|strategy execution|strategy.execution|planning cycle|strategic planning|investment priorities|business cases?|decision rights|steering committee|business planning|portfolio management|strategy (?:and|&) operations/gi,point:0}
 ];
 let rules={},profile;
 const writer=()=>typeof Tailoring!=='undefined'?Tailoring:require('./tailoring.js');
 function personalise(p){profile=p;rules=p.rules;for(const t of themes){let item=p.themes.find(r=>r.name===t.name);if(!item)throw Error('Missing evidence for '+t.name);for(const field of ['tag','ask','action','fact'])t[field]=item[field]}}
 const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').replace(/\b(?:m w d|f m d|all genders|gmbh|d f m)\b/g,'').trim().replace(/ +/g,' ');
 const key=j=>norm(j.company.split(' (')[0])+'|'+norm(j.title);
 const safe=x=>{try{let u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
 function assess(j){
   let full=j.title+'\n'+j.description, issues=[], checks=[];
   const ranking=themes.map(t=>{let terms=[...new Set((full.toLowerCase().match(t.re)||[]))];return {...t,terms,weight:Math.min(5,terms.length)+3*Number(!!j.title.match(t.re))}}).sort((a,b)=>b.weight-a.weight);
   const hard=(pat)=>full.split(/[.\n;!?]/).some(s=>pat.test(s)&&!/preferred|nice.to.have|bonus|advantage|optional|a plus|ideally|is a plus|not required|not necessary|or equivalent|wünschenswert/i.test(s));
   if(hard(/(?:fluent|business.level|native|professional fluency|c1|c2|b2|proficien\w*|excellent).{0,32}german\b|\bgerman\b.{0,32}(?:required|mandatory|fluency|c1|c2|b2|fluent|native)|verhandlungssicher\w* deutsch/i))issues.push('Check required German against '+rules.language);
   if(hard(/\bmaster[’']?s? (?:degree|abschluss)|\bm\.?sc\b|\bph\.?d\b/i))issues.push('Check degree requirement against B.Sc.');
   if(/\b(?:junior|working student|internship|trainee)\b/i.test(j.title))issues.push('Below target level');
   if(/\b(?:software engineer|machine learning engineer|account executive|sales representative)\b/i.test(j.title))issues.push('Different career track');
   if(j.location&&!/berlin|oranienburg|potsdam|remote|european union|europe|brandenburg/i.test(j.location))issues.push('Confirm Berlin or EU remote eligibility');
   if(/\bremote\b/i.test(j.location)&&!/Berlin|Germany|Deutschland/i.test(j.location))checks.push('Check whether remote work from Germany is allowed');
   if(/\b(?:director|vice president)\b/i.test(j.title))checks.push('Check the remit and keep the advertised title out of personal positioning');
   if(!j.location)checks.push('Location not confirmed');
   if(/\bsql\b|power bi|celonis|process mining|\bp&l\b/i.test(full))checks.push('Verify tool or budget ownership requirements');
   if(/^(?:manager|operations manager|process manager)\b/i.test(j.title))checks.push('Check seniority and scope');
   if(j.description.trim().length<180)checks.push('Add the full posting to draft documents');
   const evidence=ranking.filter(t=>t.weight>0);
   if(!evidence.length)checks.push('Pick a relevant focus and rewrite the opening before use');
   const senior=/\b(?:head|senior|lead|principal|sr|manager|consultant|owner)\b/i.test(j.title);
   const priority=Math.min(100,ranking[0].weight*6+ranking[1].weight*4+Number(senior)*10+Number(/berlin/i.test(j.location))*10);
   const verdict=issues.length?'Check first':!evidence.length?'Low overlap':priority>=48?'Prioritise':'Review';
   return {issues,checks,evidence,priority,verdict,ranking};
 }
 // needs: the must-haves of the AI reading, if there is one.
 function draft(j,p,choice,extra=[],needs=[],cv=null){
   const ranking=assess(j).ranking;
   const lead=themes.find(t=>t.name===choice)||ranking.find(t=>j.title.match(t.re))||ranking[0];
   const d=writer().create(j,p,extra,lead,choice,needs);
   if(cv){
     // The document master is independent of the scoring profile and of older drafts.
     d.tag=cv.head[1];d.intro=cv.intro;d.bullets=[...cv.bullets];
     Object.assign(d.tailoring,{layout:'portfolio-2027',head:[...cv.head],sections:cv.sections.map(row=>[...row]),
       refs:cv.bullets.map((_,i)=>'master-'+i)});
   }
   return d;
 }
 function pages(j,p,d){
   if(d.tailoring?.head)p={...p,head:d.tailoring.head};
   const header=[['name',p.head[0].toUpperCase()],['tag',d.tag],['contact',p.head[2]],['links',p.head[3]]];
   const rows=a=>a.map(([kind,text])=>({kind,text}));
   let sections=d.tailoring?.sections;
   if(!sections){
     // Legacy drafts retain their original section order.
     sections=p.sections.map(a=>[...a]);
     if(d.focus==='Business planning'&&sections.length>15) [sections[14],sections[15]]=[sections[15],sections[14]];
     if(d.focus==='AI delivery'&&sections.length>10) [sections[9],sections[10]]=[sections[10],sections[9]];
     let skill=sections.findIndex(([k])=>k==='skill'),offset={'AI delivery':2,'Manufacturing':3,'Customer experience':1,'Business planning':1}[d.focus]||0;
     if(skill>=0&&offset&&sections[skill+offset])sections.splice(skill,0,sections.splice(skill+offset,1)[0]);
   }
   const subject=d.tailoring?.version===2?writer().roleName(j):j.title;
   const documents={cv:rows([...header,['section','EXECUTIVE SUMMARY'],['body',d.intro],...d.bullets.map(t=>['lead',t]),...sections]),letter:rows([...header,['subject',writer().display(subject+' · '+j.company)],...d.letter.split(/\n\n+/).map(t=>['letter',t])])};
   if(d.tailoring?.version===2){
     if(d.tailoring.layout)documents.cv[0].layout=d.tailoring.layout;
     documents.cv[0].balanced=true;
     documents.letter[0].balanced=true;
   }
   return documents;
 }
 function validate(d){
  let t=[d.tag,d.intro,...d.bullets,d.letter].join('\n'),errors=[];
  if(!d.bullets.length||!d.tag.trim()||!d.intro.trim()||!d.letter.trim()||d.bullets.some(x=>!x.trim()))errors.push('Complete all document fields.');
  if(/\bL[4-7]\b|fully compliant|\$8B\b|—/i.test(t))errors.push('Remove internal levels, compliance guarantees, broad estimates or em dashes.');
  const sums=t.match(/\$[\d.,]+[kKMB]+\+?/g)||[];
  const r=writer().documentRules(rules,d);
  if(sums.some(v=>!r.money.includes(v)))errors.push('Review the amount against the approved figures.');
  if(r.total&&!d.intro.includes(r.total)||r.control&&![...d.bullets,...(d.tailoring?(d.tailoring.sections||profile.sections).map(x=>x[1]):[])].join(' ').includes(r.control))errors.push('Preserve the confirmed total and the control gap amount.');
  if(t.split('\n').some(s=>s.includes(rules.opportunity)&&!/opportunity/i.test(s)))errors.push('Label the packing gap as an opportunity.');
  if(t.split('\n').some(s=>s.includes(rules.test)&&(!/synthetic/i.test(s)||!/(?:3|three) (?:testers|people)/i.test(s))))errors.push('Include the synthetic data and three testers beside the result.');
  return errors;
 }
 function stories(j,p){
  const words=s=>' '+norm(s)+' ', title=words(j.title), desc=words(j.description), full=title+desc;
  const evidence=assess(j).evidence.slice(0,2);
  return [...(p.cases||[]), ...(p.builds||[])].map(c=>{
    const matched=c.tags.filter(tag=>norm(tag).length>1&&full.includes(words(tag)));
    let weight=matched.reduce((n,tag)=>n+(title.includes(words(tag))?4:1)*Math.min(3,norm(tag).split(' ').length),0);
    for(const lead of evidence){
      let ids=p.themes.find(t=>t.name===lead.name)?.stories||[];
      if(lead.name==='AI delivery') ids=['IH04','IH03',...ids];
      if(lead.name==='Customer experience' && evidence.some(x=>x.name==='AI delivery')) ids=['IH04',...ids];
      if(lead.name==='Operations' && evidence.some(x=>x.name==='AI delivery')) ids=['IH03',...ids];
      const i=ids.indexOf(c.id);
      if(i>=0){weight+=lead.weight*Math.max(1,3-i);matched.unshift(lead.name)}
    }
    return {...c,matched:[...new Set(matched)],weight};
  }).filter(c=>c.weight>=3).sort((a,b)=>b.weight-a.weight).slice(0,4)
 }
 function canonical(url){let u=safe(url);if(!u)return url;let a=new URL(u);return a.origin+a.pathname.replace(/(?:\/apply)?\/?$/,'')+'|'+(a.searchParams.get('gh_jid')||a.searchParams.get('jobId')||a.searchParams.get('jobid')||a.searchParams.get('id')||a.searchParams.get('jk')||a.searchParams.get('job')||a.searchParams.get('pid')||a.searchParams.get('currentJobId')||a.searchParams.get('jl')||'')}
 // Keep these rules in step with known_role() in backend/discovery.py.
 const once=f=>{const seen=new Map();return x=>{const k=String(x||'');if(!seen.has(k))seen.set(k,f(k));return seen.get(k)}};
 const plain=s=>s.toLowerCase().replace(/ß/g,'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const LEGAL=/\b(?:g?gmbh|mbh|se|ag|kg|kgaa|ug|ohg|co|e v|eg|inc|llc|plc|ltd|limited|bv|nv|sarl|sas|wpg|group|gruppe|deutschland|germany|dach|(?:korperschaft|anstalt|stiftung) des offentlichen rechts)\b/g;
 const JOB_BOARDS=/(?:^|\.)(?:arbeitsagentur|stepstone|linkedin|indeed|glassdoor|arbeitnow|berlinstartupjobs|remotive|jobicy|adzuna|xing)\.(?:de|com)$/;
 const squeeze=s=>s.trim().replace(/ +/g,' ');
 const employer=once(x=>{const n=plain(x.replace(/_\d{4}-\d\d-\d\d.*/,'').split(' (')[0]).replace('pricewaterhousecoopers','pwc');return (squeeze(n.replace(LEGAL,' ')).replace(/linkedin$/,'').trim()||n).replace(/ /g,'')});
 const roleName=once(x=>squeeze(plain(x).replace(/\b(?:[mfwdx] [mfwdx] (?:[mfwdx]|div)|[mfw] [mfwdx]|all genders?|gn|gnb)\b/g,' ')).replace(/\b(?:in|innen)$/,'').trim());
 const city=once(x=>{const n=plain(x);return /\bberlin\b/.test(n)?'berlin':['','not captured','unknown','tbd','remote'].includes(n)?'':n});
 const numbers=u=>String(u||'').toLowerCase().match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|\d{5,}/g)||[];
 function dedup(all,j){
   return all.find(r=>{
     if(j.id&&r.id===j.id)return false;
     if(r.url&&j.url&&canonical(r.url)===canonical(j.url))return true;
     if(!employer(j.company)||!roleName(j.title)||employer(r.company)!==employer(j.company)||roleName(r.title)!==roleName(j.title))return false;
     const here=city(j.location),there=city(r.location);
     if(here&&there&&here!==there)return false;
     const host=u=>safe(u)?new URL(u).hostname:'';
     if(host(r.url)&&host(r.url)===host(j.url)&&!JOB_BOARDS.test(host(j.url))){
       // One employer site can list two openings with the same title.
       const a=numbers(r.url),b=numbers(j.url);
       if(a.length&&b.length&&!a.some(n=>b.includes(n)))return false;
     }
     return true;
   })
 }
 function shortlist(js,all){
  let fresh=[];for(let j of js){if(!j.company||!j.title||!safe(j.url))continue;
    if(!/berlin|potsdam|oranienburg|remote|germany|deutschland|europe/i.test(j.location)||!/(?:operation|process|excellence|change management|quality|transformation|customer experience|support|continuous improvement|artificial intelligence|\bAI\b|improvement|program manager|programme manager|automation|strategy)/i.test(j.title))continue;
    if(!dedup([...all,...fresh],j))fresh.push(j);
  }const value=j=>{const a=assess(j);return a.priority-(a.issues.length?100:0)};
  return fresh.sort((a,b)=>value(b)-value(a))
 }
 return {themes,personalise,stories,assess,draft,pages,validate,dedup,shortlist,norm,key,safe}
})();
if(typeof module!=='undefined')module.exports=Desk;
