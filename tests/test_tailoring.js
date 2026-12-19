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
 console.log('Tailoring passed. Evidence, role swaps, optional skills, gaps, stale drafts, duplicate warnings, manual edits and locked figures.');
}
if(require.main===module)run();
module.exports={profile,pack,job,other};
