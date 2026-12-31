/* node tests/test_tailoring.js. No private files or external services. */
const A=require('node:assert/strict'),D=require('../frontend/engine'),T=require('../frontend/tailoring');
const profile={
  head:['Sample Applicant','','City','Site'],intro:'Process improvement specialist with $5M in documented impact. I work on operations.',
  sections:Array.from({length:25},(_,i)=>['body',i===4?'Resolved a $2M control gap.':i===5?'The $3M figure is an opportunity.':i===6?'A synthetic pilot with three testers showed 15%.':'Experience']),
  points:['Managed sales operations across markets.','Removed a $2M control gap across five offices.',
    'Designed new ways to improve workflows.','Introduced quality checks for suppliers.'],
  rules:{total:'$5M',control:'$2M',opportunity:'$3M',test:'15%',money:['$5M','$2M','$3M'],language:'B1'},
  themes:D.themes.map(t=>({name:t.name,tag:t.name,ask:'goal',fact:'fact',action:'action'})),
  suffix:' leader',example:'Archived example.',cases:[],builds:[]
};
const pack={format:'career-evidence-v1',projects:[
  {id:'a',name:'Care',tags:['contact centre'],summary:'I help service teams solve customer issues.',claim:'Designed a customer service knowledge base to reduce repeat contacts.'},
  {id:'b',name:'Analysis',tags:['customer experience'],claim:'Used SQL and analytics to analyse customer experience survey scores.'},
  {id:'c',name:'Assembly',tags:['plant'],claim:'Introduced quality assurance on a manufacturing line and reduced rework.'},
  {id:'d',name:'Process',tags:['six sigma'],claim:'Led a Lean Six Sigma programme for continuous improvement.'},
  {id:'e',name:'Reference only',tags:['Celonis'],claim:''},
  {id:'f',name:'Unverified',tags:['Celonis'],claim:'Saved $800M in a Celonis programme.'},
  {id:'g',name:'Missing qualifier',tags:['AI'],claim:'Improved AI time savings by 15%.'}
]};
const extra=T.pack(pack);
const job={id:'a1',title:'Senior Operations Manager',company:'Cedar',location:'Berlin',source:'Employer',stage:'new',date:'',note:'',url:'https://example.org',
  description:'Your mission\nImprove the customer service knowledge base and customer experience for our service teams. Work with the contact centre.\nRequirements\nSQL required, Celonis preferred.\nPower BI is mandatory. French is a bonus.\nBenefits\nFree Python courses.'};
const other={...job,id:'b2',description:'Your mission\nImprove manufacturing by reducing rework at the plant. Lean Six Sigma is mandatory. Lead quality assurance and continuous improvement for the entire production line, partnering with factory managers.'};
D.personalise(profile);
function run(){
 const first=D.draft(job,profile,'',extra), second=D.draft(other,profile,'',extra);
 A.notEqual(first.intro,second.intro);A.notEqual(first.letter,second.letter);
 A.notDeepEqual([...first.bullets].sort(),[...second.bullets].sort());
 A.ok(first.bullets.some(x=>x.includes('knowledge base')));A.ok(second.bullets[0].includes('manufacturing'));
 A.ok(!first.letter.includes('Celonis'));A.ok(!first.letter.includes('800M'));
 A.ok(!first.letter.includes('Power BI'));A.deepEqual(D.validate(first),[]);
 A.ok(!T.sources(profile,extra).some(x=>['e','f','g'].includes(x.id)));
 A.deepEqual(first,D.draft(job,profile,'',extra));
 const facts=T.review(job,profile,first,extra);
 const related=name=>facts.rows.find(x=>x.name===name);
 A.equal(related('SQL').kind,'required');A.equal(related('Celonis').kind,'optional');
 A.equal(related('Power BI').found,false);A.equal(related('Python'),undefined);
 A.equal(facts.required.total,2);A.equal(facts.required.hits,1);
 A.ok(facts.refs.every(r=>r.verified));A.ok(facts.matched.length);A.equal(facts.edited,false);
 A.equal(T.review(job,profile,first,extra,[{...job,draft:first}]).overlap.letter,0);
 const clone={...job,id:'x',company:'Elm',title:'Operations Manager'};
 const previous={...clone,draft:{...first,letter:first.letter.replaceAll(job.company,clone.company).replaceAll(job.title,clone.title)}};
 const repeated=T.review(job,profile,first,extra,[previous]);
 A.equal(repeated.overlap.letter,100);A.equal(repeated.overlap.cv,100);
 A.ok(repeated.flags.some(msg=>msg.includes('Elm')));
 const edit=structuredClone(first);edit.bullets[0]='Achieved 999% efficiency.';edit.letter+=' Extra.';
 const check=T.review(other,profile,edit,extra);
 A.ok(check.stale&&check.edited);A.deepEqual(check.unknown,['999%']);A.equal(check.refs[0].verified,false);
 const legacy={...first};delete legacy.tailoring;
 A.ok(T.review(job,profile,legacy).flags.some(s=>s.includes('Saved earlier')));
 A.throws(()=>T.pack({format:pack.format,projects:[extra[0],extra[0]]}));
 A.throws(()=>T.pack({projects:[]}));
 const subset={...profile,sections:profile.sections.map(()=>['body','History'])};
 const safe=D.draft(job,subset,'',extra);
 A.ok(safe.bullets.some(s=>s.includes('$2M')));
 const sparse=D.draft(job,profile);A.equal(sparse.bullets.length,3);A.ok(sparse.bullets.every(x=>profile.points.includes(x)));
 const custom=D.draft(job,profile,'Manufacturing',extra);A.equal(custom.focus,'Manufacturing');
 const gap={...job,title:'Lead',description:'No specific details available.'};
 A.equal(T.review(gap,profile,D.draft(gap,profile)).score,null);
 A.equal(T.display('🌐 Test — Role'),'Test - Role');
 evidenceRegression();
 findings();
 console.log('Tailoring passed. Evidence, role swaps, optional skills, gaps, stale drafts, duplicate warnings, manual edits, locked figures and the findings of the AI reading.');
}
function evidenceRegression(){
 const p=structuredClone(profile);
 p.intro='I spent 12 years in manufacturing and service. '+p.intro;
 p.cases=[
   {id:'label',name:'QA',tags:['AI'],process:'Quality Review / Assistant Evaluation'},
   {id:'noun',name:'IT',tags:['AI'],process:'AI agent design and document automation.'},
   {id:'heading',name:'Service',tags:['AI'],process:'Managed Services / Delivery'},
   {id:'mixed',name:'Pilot',tags:['AI'],process:'AI test / Service Quality',result:'We improved accuracy in a small test.'}
 ];
 p.sections=[
   ['section','PROFESSIONAL EXPERIENCE'],['role','Quality lead'],
   ['bullet','Led a manufacturing programme involving eight factories.'],
   ['bullet','Built a policy assistant for AI adoption and governance.'],
   ['role','Earlier roles'],['bullet','Led a team running internal controls for three years.'],
   ['page',''],['section','CAREER TRAJECTORY'],...p.sections.slice(4,7),
   ['section','CORE SKILLS'],['skill','Operations: Manufacturing · Quality'],
   ['skill','Technology: AI · SQL'],['section','CERTIFICATIONS'],['skill','Training: Controls']
 ];
 const role={...job,title:'AI Adoption and Governance Lead',description:'Your mission\nWork with AI Champions on enterprise intake. Integrate systems with MCP connectors. Define governance for workflow automation.\nBenefits\nFree courses in Celonis.'};
 const alt={...role,title:'Manufacturing Manager',description:'Lead manufacturing and quality assurance in factories.'};
 const detailed={id:'proof',name:'Policy assistant',tags:['AI'],
   claim:'AI adoption: built an assistant for governance reviews and cut waiting time by 40%.',
   anchor:'Built a policy assistant',
   detail:'Built an AI governance assistant. Reviewers checked exceptions and cut waiting time by 40%.',
   story:'I built an assistant that checked a request against our policy. Reviewers handled exceptions and cut waiting time by 40%.',
   skill:'Governance: Access controls · Review procedures'};
 const original=structuredClone(p);
 D.personalise(p);
 const base=T.sources(p);
 A.ok(!base.some(x=>p.cases.some(c=>c.id===x.id)));
 const fallback=D.draft(role,p);
 A.match(fallback.bullets[0],/policy assistant/);
 A.match(fallback.intro,/12 years/);
 A.ok(!fallback.letter.includes('Assistant Evaluation'));
 const extras=T.pack({format:'career-evidence-v1',projects:[detailed]});
 const current=D.draft(role,p,'',extras);
 A.equal(current.tailoring.version,2);
 A.equal(current.bullets.length,3);
 A.ok(current.letter.includes(detailed.story)&&current.letter.includes('MCP'));
 A.ok(!current.letter.includes('Celonis'));
 A.equal(current.bullets.filter(v=>v.includes('assistant')).length,1);
 A.deepEqual(T.review(role,p,current,extras).unknown,[]);
 // The assistant and the export review must agree, including when a letter accompanies a CV.
 const terms='B2B, b2c / B2B2C, B2G, C2C, C2B and D2C';
 A.deepEqual(T.missing(terms,''),[]);
 A.deepEqual(T.missing('B2B $2.1B, 2B, $2B and 99%', '$2.1B'),['2B','$2B','99%']);
 A.deepEqual(T.missing('2B','B2B'),['2B']);
 const business={...current,intro:current.intro+' B2B.',letter:current.letter+'\n\n'+terms};
 A.deepEqual(T.review(role,p,business,extras).unknown,[]);
 A.deepEqual(T.review(role,p,{...business,letter:business.letter+' $2B'},extras).unknown,['$2B']);
 A.ok(T.review(role,p,current,extras).refs.every(x=>x.verified));
 const rows=D.pages(role,p,current).cv, text=rows.map(r=>r.text);
 A.equal(rows.find(r=>r.kind==='bullet').text,detailed.detail);
 A.equal(rows.find(r=>r.kind==='skill').text,detailed.skill);
 A.equal(rows[text.indexOf('Earlier roles')-1].kind,'page');
 A.equal(text.at(-1),'Training: Controls');
 const updated=D.draft(alt,p,'',extras);
 A.match(D.pages(alt,p,updated).cv.find(r=>r.kind==='bullet').text,/manufacturing/);
 A.ok(!updated.letter.includes('MCP'));
 A.deepEqual(p,original);
 A.deepEqual(D.pages(alt,p,current).cv,rows);
 // A line for tools is added to the lines that a CV has today. It never takes their place.
 const kit=structuredClone(p), tools=['skill','Data & Tools: SQL · Excel'];
 kit.sections.splice(kit.sections.findIndex(([,s])=>s==='CORE SKILLS')+1,0,tools);
 const lines=(who,r)=>T.skillRows(D.draft(r,who,'',extras).tailoring.sections).map(x=>x[1]);
 for(const r of [role,alt])A.deepEqual(lines(kit,r),[...lines(p,r),tools[1]]);
 A.equal(lines(kit,role)[0],detailed.skill);
 A.throws(()=>T.pack({format:'career-evidence-v1',projects:[{...detailed,anchor:''}]}));
 const other=structuredClone(p);
 other.sections.push(['bullet','Built a policy assistant for another firm.']);
 A.equal(T.sources(other,extras).find(x=>x.id==='proof').detail,'');
 const gap=structuredClone(p);gap.points=['Technology and Data Governance'];gap.sections=[];
 const blank=D.draft(role,gap);
 A.equal(blank.bullets.length,0);
 A.ok(D.validate(blank).length);
 A.ok(T.review(role,gap,blank).flags.some(s=>s.includes('Fewer than three')));
 D.personalise(profile);
}
// The findings of the AI reading, in the form that the server sends. Everything is fictional.
function findings(){
 const lines=['Designed a customer service knowledge base with twelve team leads, which reduced repeat contacts in two markets.',
  'Led a Lean Six Sigma programme for continuous improvement in four warehouses.'];
 const p=structuredClone(profile);
 p.sections=[...lines.map(text=>['bullet',text]),['section','CORE SKILLS'],['skill','Analysis: SQL · Excel'],['section','EDUCATION'],['body','B.Eng. Industrial Engineering'],...p.sections];
 const story='I designed one knowledge base with the team leads, because two teams gave different answers. We measured repeat contacts every week.';
 const extras=T.pack({format:'career-evidence-v1',projects:[...pack.projects.filter(x=>'bc'.includes(x.id)),
  {id:'base',name:'Knowledge base',tags:['customer service'],claim:'Service content: designed a knowledge base with the team leads for customer service in two markets.',story,
   anchor:'Designed a customer service knowledge base',detail:'Designed a customer service knowledge base with twelve team leads. Repeat contacts fell in two markets.'}]});
 const need=(label,status='met',proof=lines[0])=>({kind:'reading',label,quote:'- '+label,status,proof:status==='missing'?'':proof});
 const needs=[need('Knowledge base design for service teams'),need('5+ years in continuous improvement','met','Process improvement: 9 years'),need('Lean or Six Sigma methods','unclear',lines[1]),
  need('Engineering degree','met','B.Eng. Industrial Engineering'),need('Salesforce administration','missing'),need('Willingness to travel','unread','')];
 D.personalise(p);
 const plain=D.draft(job,p,'',extras), draft=D.draft(job,p,'',extras,needs), letter=draft.letter;
 // Without a reading nothing changes.
 A.ok(!('needs' in plain.tailoring));A.ok(!/You ask for|Your posting/.test(plain.letter));A.deepEqual(D.draft(job,p,'',extras,[]),plain);
 A.equal(draft.bullets[0],'Knowledge base design for service teams: designed a knowledge base with the team leads for customer service in two markets.');
 A.ok(letter.includes('You ask for knowledge base design for service teams. '+story));
 A.ok(letter.includes('You also ask for Lean or Six Sigma methods. The closest work I can show is this. I led a Lean Six Sigma programme'));
 A.ok(letter.includes('Your posting also names several years in continuous improvement, and an engineering degree. I meet these points as well.'));
 // A gap is never claimed, and no figure of the posting gets into the letter.
 for(const word of ['Salesforce','travel','5+'])A.ok(!JSON.stringify([draft.bullets,letter]).includes(word),word);
 // The draft keeps the names and the examples, so it stays valid when the reading changes or AI is off.
 A.deepEqual(draft.tailoring.needs.map(n=>[n.status,n.ids.join()]),[['met','base'],['met',''],['unclear','experience-1'],['met',''],['missing','']]);
 A.ok(!JSON.stringify(draft.tailoring.needs).includes('repeat contacts'));
 const report=T.review(job,p,draft,extras);
 A.equal(report.edited,false);A.deepEqual(report.unknown,[]);A.ok(report.refs.every(x=>x.verified));A.deepEqual(report.refs[0].answering,['Knowledge base design for service teams']);
 A.deepEqual(report.needs.map(n=>n.where.map(x=>x.replace(/ \d/,'')).join()),['Highlight,Letter','Letter,Rest of the CV','Highlight,Letter','Letter,Rest of the CV','']);
 A.deepEqual(T.review(job,p,plain,extras).needs,[]);
 // Each kind of must-have gets a correct sentence, or none.
 const says=(label,proof)=>D.draft(job,p,'',extras,[need(label,'met',proof)]).letter;
 for(const [label,text] of [['Turn customer signals into fixes','You need someone to turn customer signals into fixes.'],['Scaling service operations','You ask for experience in scaling service operations.'],
  ['Automation operating model','You ask for an automation operating model.'],['Trusted service advisor','You need a trusted service advisor.'],['Customer Service KPI management','You ask for Customer Service KPI management.'],
  ['3–5 years in customer service','You ask for several years in customer service.'],['Track record in service design','You ask for track record in service design.']])A.ok(says(label).includes(text),label+' · '+says(label));
 A.ok(says('Fluent English','English (C1)').includes('Your posting names fluent English. I meet this point.'));
 for(const label of ['Service challenges to scalable solutions','Interest in customer service'])A.ok(!says(label).toLowerCase().includes(label.toLowerCase().slice(1)),label);
 // The label of a highlight needs its topics and tools in the example itself.
 for(const label of ['Salesforce for customer service','Manufacturing service design','Trusted service advisor','Customer service or sales'])A.ok(!D.draft(job,p,'',extras,[need(label)]).bullets.some(x=>x.startsWith(label)),label);
 // Three must-haves with an example at most, the rest follows in one sentence. Of the partly proven ones, only one.
 const four=D.draft(job,p,'',extras,[need('Knowledge base design'),need('Lean Six Sigma programmes','met',lines[1]),need('SQL reports','met','Analysis: SQL · Excel'),need('Quality assurance','met','Quality: 4 years')]).letter;
 A.equal(four.match(/You ask for|You also ask for|The third point is/g).length,3);A.match(four,/^.*Three points in your posting match work I have already done\.$/m);A.match(four,/Your posting also names (?:SQL reports|quality assurance)\. I meet this point as well\./);
 const half=D.draft(job,p,'',extras,[need('Knowledge base design','unclear'),need('Lean Six Sigma programmes','unclear',lines[1])]).letter;
 A.equal(half.match(/The closest work I can show is this\./g).length,1);A.ok(!half.includes('points in your posting'));
 fixedHighlights(p,extras,needs,draft);
 // Without a project the CV line itself is the example.
 A.ok(D.draft(job,p,'',[],needs).letter.includes('You ask for knowledge base design for service teams. I designed a customer service knowledge base with twelve team leads'));
 D.personalise(profile);
}
// An imported CV has the same three highlights for every posting. The app links them to the must-haves by their content
// and offers better examples of the profile. Without such a CV nothing changes.
function fixedHighlights(p,extras,needs,standard){
 const wanted='Knowledge base design for service teams', lean='Lean or Six Sigma methods';
 const cv={head:['Sample Applicant','Master headline'],intro:p.intro,sections:p.sections.map(x=>[...x]),bullets:[
  'Process work | Lean Six Sigma: Led the Lean Six Sigma programme that brought continuous improvement to four warehouses.',
  'Analysis: Used SQL and analytics to analyse customer experience survey scores.',
  'Quality: Introduced quality assurance on a manufacturing line and reduced rework.']};
 const start=cv=>{T.setLibrary(T.portfolio(p,[],{},extras,{cv,studies:[]}));return D.draft(job,p,'',extras,needs,cv)};
 const fixed=start(cv), read=d=>T.review(job,p,d,extras,[],cv), offers=(...locks)=>T.better(job,p,fixed,extras,new Set(locks));
 A.deepEqual(fixed.bullets,cv.bullets);
 // Highlight 1 tells the example of a must-have. An untouched draft is no edit, a real edit is one.
 A.deepEqual(read(fixed).refs.map(x=>x.answering),[[lean],[],[]]);A.equal(read(fixed).edited,false);A.ok(read(fixed).refs.every(x=>x.verified));
 for(const edit of [d=>{d.tag+=' x'},d=>{d.intro+=' x'},d=>{d.letter+=' x'},d=>{d.bullets[1]+=' x'},d=>{d.tailoring.sections[0][1]+=' x'}]){const d=structuredClone(fixed);edit(d);A.ok(read(d).edited)}
 // The offer takes the place of the highlight that this posting needs least. It says which answer would go.
 A.deepEqual(offers(),[{id:'base',at:2,needs:[wanted],lost:[],text:wanted+': Designed a knowledge base with the team leads for customer service in two markets.'}]);
 A.equal(offers(2)[0].at,1);A.deepEqual(offers(1,2).map(x=>[x.at,x.lost]),[[0,[lean]]]);A.deepEqual(offers(0,1,2),[]);
 const [x]=offers(), swapped=structuredClone(fixed);swapped.bullets[x.at]=x.text;swapped.tailoring.refs[x.at]=x.id;
 const after=read(swapped);
 A.deepEqual(after.refs[2].answering,[wanted]);A.ok(!after.edited&&after.refs.every(r=>r.verified));A.deepEqual([after.unknown,D.validate(swapped),T.better(job,p,swapped,extras)],[[],[],[]]);
 // No offer without the AI reading or without an imported CV.
 A.deepEqual(T.better(job,p,D.draft(job,p,'',extras,[],cv),extras),[]);A.deepEqual(T.better(job,p,standard,extras),[]);
 // The protected figure stays in the CV: its only highlight is never replaced.
 const guarded={...cv,sections:cv.sections.filter(r=>!r[1].includes('$2M')),bullets:[...cv.bullets.slice(0,2),cv.bullets[2]+' It closed a $2M control gap.']};
 A.equal(T.better(job,p,start(guarded),extras)[0].at,1);
 T.setLibrary([]);
}
if(require.main===module)run();
module.exports={profile,pack,job,other};
