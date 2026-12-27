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
 const sparse=D.draft(job,profile);A.equal(sparse.bullets.length,4);A.ok(sparse.bullets.every(x=>profile.points.includes(x)));
 const custom=D.draft(job,profile,'Manufacturing',extra);A.equal(custom.focus,'Manufacturing');
 const gap={...job,title:'Lead',description:'No specific details available.'};
 A.equal(T.review(gap,profile,D.draft(gap,profile)).score,null);
 A.equal(T.display('🌐 Test — Role'),'Test - Role');
 evidenceRegression();
 console.log('Tailoring passed. Evidence, role swaps, optional skills, gaps, stale drafts, duplicate warnings, manual edits and locked figures.');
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
 A.equal(current.bullets.length,4);
 A.ok(current.letter.includes(detailed.story)&&current.letter.includes('MCP'));
 A.ok(!current.letter.includes('Celonis'));
 A.equal(current.bullets.filter(v=>v.includes('assistant')).length,1);
 A.deepEqual(T.review(role,p,current,extras).unknown,[]);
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
 A.ok(T.review(role,gap,blank).flags.some(s=>s.includes('Fewer than four')));
 D.personalise(profile);
}
if(require.main===module)run();
module.exports={profile,pack,job,other};
