'use strict';
// Local drafting. The posting determines priorities and proposed actions only.
// Every assertion about prior work comes from a separate private evidence source.
const Tailoring = (() => {
  const clean = text => String(text || '').replace(/\s+/g,' ').trim();
  const display = text => clean(String(text||'').replace(/—/g,'-').replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D]/gu,''));
  const norm = text => clean(String(text || '').normalize('NFKD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' '));
  const distinct = xs => [...new Set(xs)];
  const sentence = text => /[.!?]$/.test(text) ? text : text + '.';
  const list = names => names.length > 1 ? names.slice(0,-1).join(', ')+' and '+names.at(-1) : names[0] || '';
  const tokenSet = s => new Set(norm(s).split(' ').filter(x=>x.length>3 &&
    !/^(?:team|teams|work|from|into|through|business|experience|this|that|with|across|operations|have|role|company|their|your|will|more|including|other|about|years|service|people|global|process|manager|lead|senior|working|support|project|management|customer|build|strong|year|technical|based|responsible|using|leadership|program|drive|delivery|ability|data|over|help|make|deliver|well|within|what|these|which|must|different|also|services|ensure|where|expert|strategy|needs|position)$/.test(x)));
  // Each proposed first step is phrased as an intention, never a claim of experience.
  const concepts = [
    ['knowledge management','knowledge (?:bases?|management|content|articles?)|wissensmanagement|knowledge and process','compare the answers agents and AI give to the same customer questions and trace discrepancies back to the source articles'],
    ['process standardisation','standardis\\w*|standardiz\\w*|sops?|standard operating procedures?|process frameworks?|process standards?|prozessstandard\\w*','compare local procedures and agree which steps every market should follow and where exceptions are justified'],
    ['product operations','product (?:ops|operations)|physical product','trace a product change from the central team to a local launch and find where teams lose time'],
    ['operating model','operating models?|betriebsmodell\\w*|ways of working','map where decisions are made and agree who owns the handoffs between central and local teams'],
    ['customer experience','customer (?:experience|journey|satisfaction)|cx|kundenerlebnis\\w*|kundenzufriedenheit','trace repeat contacts to the points in the customer journey where the original problem went unresolved'],
    ['customer service','customer (?:operations|care|service|support)|care ops|support operations|contact cent(?:er|re)s?|kundenservice|kundensupport','review a sample of repeat contacts with frontline colleagues and test one change against resolution time'],
    ['process improvement','continuous improvement|process (?:improvement|optim\\w*|excellence|mapping|design|management)|operational excellence|operations excellence|prozess\\w*|kontinuierliche verbesserung','map the highest-volume workflow with the people who run it and measure where delays and rework occur'],
    ['root cause analysis','root causes?|defect elimination|ursachenanalyse','separate recurring defects from isolated cases and test the largest cause against operational data'],
    ['Lean Six Sigma','lean six sigma|six sigma|dmaic|kaizen|lean management','agree on the defect definition and establish a baseline before testing a countermeasure'],
    ['AI adoption','ai (?:adoption|enablement|transformation|strategy)|ki transformation|ai champions','follow one team through its first AI pilot and measure repeat use, quality and time saved before expanding it'],
    ['agentic AI','agentic|ai agents?|ki agent\\w*','test an agent on real exceptions and define when it needs to hand a decision back to a person'],
    ['generative AI','generative ai|genai|llms?|large language models?|generative ki','build a representative evaluation set and agree what an acceptable answer looks like with domain experts'],
    ['automation','automation|automatisierung\\w*|automate\\w*','compare manual effort and exception rates across workflows and pilot the one with the strongest case for automation'],
    ['AI delivery','ai|artificial intelligence|machine learning|kunstliche intelligenz|ki','pick one use case with a measurable outcome and agree with users how to compare it with the current process'],
    ['quality assurance','quality (?:assurance|control|management|systems?)|supplier quality|qualitat\\w*','review defects with those responsible for the process and introduce a check where failures first arise'],
    ['manufacturing','manufacturing|production (?:line|process)|factory|plant|fertigung\\w*|produktion\\w*','observe a production cycle and test how variation at each step affects output and rework'],
    ['fraud prevention','fraud|abuse|loss prevention|betrug\\w*','compare abuse patterns with legitimate customer behaviour before tightening controls'],
    ['access controls','access (?:management|control\\w*)|permissions?|berechtigung\\w*','compare access rights with actual tasks and prioritise exceptions by exposure'],
    ['governance','governance|internal controls?|audit\\w*|compliance|risk management|risikomanagement','trace a high-risk decision from request to approval and agree what evidence reviewers need'],
    ['change management','change management|organisational change|organizational change|transformation|veranderungsmanagement','work with a pilot team to identify barriers to adoption and measure what changes in day-to-day use'],
    ['programme delivery','program(?:me)? management|program(?:me)? manager|project management|projektmanagement|projektleiter\\w*|pmo|roadmap\\w*','map the dependencies that could delay delivery and agree on owners and decision dates'],
    ['cross-market rollout','across markets|cross market|rollouts?|roll out|multi market|eu[5-9]|across \\w+ markets','compare two markets with different constraints and use their feedback to plan the rollout'],
    ['stakeholder management','stakeholder\\w*|cross functional|bereichsubergreifend\\w*','bring the teams responsible for one shared outcome together to settle ownership and decision rights'],
    ['business planning','business cases?|portfolio management|strategic planning|investment priorities|business operations|annual planning|business strategy|strategische planung','compare priorities by expected benefit, effort and risk and identify the assumptions most worth testing'],
    ['analytics','analytics|data analysis|data driven|reporting|data analytics|dashboards?|metrics?|kpis?|datenanalyse\\w*','work backwards from a decision the team needs to make and check whether its current measures support that decision'],
    ['training','staff training|training and coaching|coaching|learning and development|schulung\\w*','observe where new colleagues need help and test whether a change to training improves performance on the job'],
    ['supply chain','supply chain|logistics|logistik\\w*|procurement|einkauf','trace a recurring supply issue to the first point where a team could have prevented it'],
    ['partnerships','partnerships?|partner management|partner operations','review handoffs with partners and agree on a service measure both sides can influence'],
    ['commercial operations','commercial operations|sales operations|revenue operations|go to market|gtm','follow a recent opportunity across teams to find where decisions slowed down'],
    ['maintenance','maintenance|instandhaltung\\w*|wartungs\\w*','compare recurring faults with the maintenance schedule and quantify avoidable downtime'],
    ['transport operations','transport operations|betriebsleiter\\w*|schienenverkehr|eisenbahn\\w*','review one recurring operational disruption with frontline teams and trace how they restore service'],
    ['service delivery','service delivery|service quality|service levels?|sla\\w*','separate demand changes from process delays and agree on a service baseline with the delivery team'],
  ];
  const specifics = ['SQL','Python','Power BI','Tableau','Looker','Excel','Salesforce','SAP','Celonis','process mining','n8n','RAG','LangChain','LangGraph','AWS','Azure','Jira','ServiceNow','CRM','GDPR','EU AI Act','P&L','PMP','Scrum','API','machine learning','Black Belt','MBA','PhD','Workday','Snowflake','Java','Kubernetes','Databricks','BigQuery','HubSpot','Zendesk','Figma','Minitab'];
  const dictionary = [...concepts,...specifics.map(n=>[n,norm(n)]),
    ["master's degree",'master s degree|masters degree|masterabschluss'],["bachelor's degree",'bachelor s degree|bachelors degree|bachelorabschluss']]
    .map(([name,re,action])=>({name,re:new RegExp('\\b(?:'+re+')\\b'),action}));
  const optional = /\b(?:preferred|ideally|bonus|advantage\w*|optional|nice to have|good to have|a plus|an asset|not (?:a )?(?:must|required|mandatory|necessary)|von vorteil|wunschenswert|kein muss|idealerweise)\b/;
  const required = /\b(?:required|must|mandatory|essential|minimum|at least|you need|erforderlich|zwingend|voraussetzung\w*|mindestens)\b/;
  const headings = [
    [/^(?:nice to haves?|preferred(?: qualifications| skills)?|bonus(?: points)?|desirable|optional|good to have|wunschenswert)$/,'optional'],
    [/^(?:must haves?|requirements|minimum qualifications|required (?:skills|qualifications)|what you need|anforderungen|voraussetzungen)$/,'required'],
    [/^(?:responsibilities|your mission|what you ll do.*|your role|your tasks|deine aufgaben|aufgaben|the role.*|what you will do.*|your impact)$/,'duties'],
    [/^(?:qualifications|your profile|dein profil|your toolkit|what you ll bring.*|about you|what you bring.*|what we re looking for.*)$/,'skills'],
    [/^(?:about us|about the company|benefits.*|perks.*|what we offer.*|equal opportunit.*|our benefits.*|why join.*|wir bieten.*|das bieten wir.*|our offer|how to apply.*)$/,'skip']
  ];
  function analyse(j) {
    const found=new Map(), samples={required:[],optional:[],duties:[],skills:[]};
    let section='context';
    const record=(raw,kind)=>{
      const s=norm(raw);
      if(!s || kind==='skip' || /^(?:we are an equal|we do not discriminate|apply now|privacy notice|we welcome applications)/.test(s))return;
      const priority=kind==='title'?'title':optional.test(s)?'optional':required.test(s)?'required':kind;
      if(samples[priority] && samples[priority].length<6) samples[priority].push(raw.slice(0,225));
      for(const entry of dictionary) {
        if(!entry.re.test(s))continue;
        const old=found.get(entry.name);
        const weight={title:8,required:6,duties:4,skills:3,context:2,optional:1}[priority];
        const item=old || {...entry,weight:0,hits:0,kind:priority,quote:raw.slice(0,225)};
        if(priority==='required'||(item.kind!=='required'&&weight>item.weight)){
          item.kind=priority;item.quote=raw.slice(0,225);
        }
        item.weight=Math.max(item.weight,weight);
        item.hits+=1;
        found.set(entry.name,item);
      }
    };
    record(j.title,'title');
    for(let row of (j.description||'').slice(0,45000).split(/\n|[•;]|(?<=[.!?])\s+|,\s*(?=(?:but |and )?(?:ideally|optional|prefer\w*|(?:\w+ ){1,3}(?:is |are )?(?:a plus|optional|preferred|required|mandatory)))/i)){
      row=clean(row.replace(/^[*#–-]+\s*/,''));
      const h=headings.find(([re])=>re.test(norm(row.split(':')[0])));
      if(h){section=h[1];row=row.includes(':')?clean(row.slice(row.indexOf(':')+1)):''}
      if(row)record(row,section);
    }
    const items=[...found.values()].map(t=>({...t,score:t.weight+Math.min(3,t.hits-1)})).sort((a,b)=>b.score-a.score);
    return {items,samples};
  }

  function pack(data) {
    if(data?.format!=='career-evidence-v1'||!Array.isArray(data.projects)||!data.projects.length||data.projects.length>500)
      throw Error('Choose a Career Desk evidence file containing up to 500 projects.');
    const ids=new Set();
    return data.projects.map(row=>{
      if(!row||!/^[-A-Za-z0-9_]{1,35}$/.test(row.id)||typeof row.id!=='string'||ids.has(row.id)||!clean(row.name)||
        typeof row.name!=='string'||row.name.length>150||!Array.isArray(row.tags)||row.tags.length>35||
        row.tags.some(t=>typeof t!=='string'||t.length>80)||typeof row.claim!=='string'||row.claim.length>235||
        (row.summary!=null&&(typeof row.summary!=='string'||row.summary.length>125))||
        (row.story!=null&&(typeof row.story!=='string'||row.story.length>410)))throw Error('Check project IDs, names, claims and tags in the evidence file.');
      ids.add(row.id);
      return {id:row.id,name:clean(row.name),tags:row.tags.map(clean),claim:clean(row.claim),story:clean(row.story),summary:clean(row.summary)};
    });
  }
  function safeClaim(text,rules){
    return text.length>=22 && text.length<=410 && !/—|\bL[4-7]\b|fully compliant|\$8B\b|\[.+?\]|https?:|[<>]/i.test(text)
      && (text.match(/\$[\d.,]+[kKMB]+\+?/g)||[]).every(v=>rules.money?.includes(v))
      && (!rules.opportunity||!text.includes(rules.opportunity)||/opportunity/i.test(text))
      && (!rules.test||!text.includes(rules.test)||(/synthetic/i.test(text)&&/(?:3|three) (?:testers|people)/i.test(text)));
  }
  // Accept complete sentences only. Never truncate a figure or its caveat.
  function sources(p,extra=[]) {
    const rows=[], ids=new Set(), claims=new Set();
    function add(id,name,tags,claim,story='',kind='Project',summary=''){
      claim=clean(claim);
      if(!safeClaim(claim,p.rules)||claim.length>235||ids.has(id)||claims.has(norm(claim)))return;
      ids.add(id);claims.add(norm(claim));
      rows.push({id,name,kind,claim:sentence(claim),summary:safeClaim(summary,p.rules)?sentence(summary):'',story:safeClaim(story,p.rules)?sentence(story):'',tags:tags||[]});
    }
    for(const c of extra)add(c.id,c.name,c.tags,c.claim,c.story,'Project',c.summary);
    for(const c of [...(p.cases||[]),...(p.builds||[])]){
      const combined=clean([c.process,c.result].filter(Boolean).join(' '));
      const claim=[c.claim,combined,c.process,c.result].map(clean).find(t=>t.length<=235 && safeClaim(t,p.rules));
      if(claim)add(c.id,c.name,c.tags,claim,combined);
    }
    p.points.forEach((v,i)=>add('profile-'+i,'Profile highlight '+(i+1),[],v,'','Profile'));
    // Existing profile statements remain available even for a sparse portfolio.
    return rows;
  }
  function rank(j,p,extra,analysis,lead,chosen) {
    const title=tokenSet(j.title), description=tokenSet(j.description), ids=p.themes.find(t=>t.name===lead.name)?.stories||[];
    const rows=sources(p,extra);
    for(const source of rows){
      const plain=norm(source.claim), searchable=norm([source.name,source.claim,...source.tags].join(' '));
      const hits=analysis.items.filter(t=>t.re.test(searchable));
      source.matches=hits.map(t=>t.name);
      source.keywords=hits.filter(t=>t.re.test(plain)).map(t=>t.name);
      const common=[...tokenSet(searchable)].filter(w=>description.has(w)||title.has(w));
      const overlap=common.reduce((n,w)=>n+(title.has(w)?4:1),0);
      const focus=ids.includes(source.id)||source.id==='profile-'+lead.point;
      source.relevance=hits.reduce((n,t)=>n+t.score*(t.re.test(plain)?2:1),0)+Math.min(overlap,14);
      source.score=source.relevance+(focus?(chosen?15:2):0)+(source.kind==='Project'?5:0);
      source.why=distinct([...source.matches,...common]).slice(0,5);
    }
    const selected=[], covered=new Set();
    // Reward additional requirements rather than picking four variants of one success.
    while(rows.length && selected.length<4){
      const value=x=>x.score+(selected.length===0?0:x.matches.filter(k=>!covered.has(k)).length*3+
        x.keywords.filter(k=>!covered.has(k)).reduce((n,k)=>{
          const type=analysis.items.find(t=>t.name===k)?.kind;
          return n+(type==='required'?36:type==='optional'?0:22);
        },0));
      rows.sort((a,b)=>value(b)-value(a));
      const next=rows.shift();
      if(selected.some(x=>similarity(x.claim,next.claim)>.64))continue;
      if(!next.relevance&&next.kind!=='Profile')continue;
      selected.push(next);
      next.keywords.forEach(k=>covered.add(k));
    }
    // Prioritise the strongest role-specific evidence before broader profile points.
    selected.sort((a,b)=>(b.score+(b.story?5:0))-(a.score+(a.story?5:0)));
    for(const [i,claim] of p.points.entries()){
      if(selected.length>=4)break;
      if(!selected.some(x=>norm(x.claim)===norm(claim)))selected.push({id:'profile-'+i,kind:'Profile',name:'Profile highlight '+(i+1),claim,why:[],matches:[],keywords:[],relevance:0});
    }
    // Preserve locked facts in their existing experience sections; carry forward
    // an original highlight only if it is the sole source of a required figure.
    const fixed=p.sections.map(x=>x[1]).join(' ');
    const locked=new Set();
    for(const key of [p.rules.control,p.rules.opportunity,p.rules.test]){
      if(!key||fixed.includes(key))continue;
      let index=selected.findIndex(x=>x.claim.includes(key));
      if(index<0){
        const i=p.points.findIndex(x=>x.includes(key));
        if(i<0)continue;
        index=selected.findLastIndex((_,i)=>!locked.has(i));
        if(index<0)continue;
        selected[index]={id:'profile-'+i,name:'Protected profile figure',kind:'Profile',claim:p.points[i],why:[],matches:[],keywords:[],relevance:0};
      }
      locked.add(index);
    }
    return selected;
  }
  const questions = {
    'knowledge management':'How can support teams and AI agents give the same reliable answer when a policy changes?',
    'process standardisation':'Which steps should every team follow, and where does a local exception improve the outcome?',
    'product operations':'How can a central product decision become a workable change in each local market?',
    'operating model':'Where does ownership become unclear when work passes from one team to another?',
    'customer experience':'What brings customers back for a second contact after the first appeared to resolve the issue?',
    'customer service':'What would help frontline colleagues solve more problems on the first contact?',
    'process improvement':'Which part of the current process creates the most avoidable work for the next team?',
    'Lean Six Sigma':'Which source of variation accounts for the most rework?',
    'AI adoption':'What would make a team keep using an AI tool once the pilot is over?',
    'agentic AI':'Which decisions can an agent handle reliably, and when should a person take over?',
    'generative AI':'How will the team know whether a model is reliable enough for everyday use?',
    'automation':'Where would automation save the most time without making exceptions harder to resolve?',
    'AI delivery':'What would a successful AI implementation change for the people doing the work?',
    'quality assurance':'Where could a defect be caught earlier, while it is still inexpensive to fix?',
    'manufacturing':'Which changes on the line would improve output without compromising quality?',
    'fraud prevention':'How can a control prevent abuse without disrupting legitimate customers?',
    'governance':'How can a team make decisions quickly while leaving a clear record of the risks it considered?',
    'change management':'What needs to change in daily routines for a new approach to last?',
    'programme delivery':'Which dependencies need a decision now to keep delivery on track?',
    'cross-market rollout':'What can one market teach the next before a rollout begins?',
    'business planning':'Which assumption matters most to the investment decision?',
    'analytics':'Which measure would actually change the decision the team makes?',
    'training':'How can the team see whether training changes what happens on the job?',
    'stakeholder management':'How can teams with different priorities reach a decision they can all implement?'
  };
  function stamp(value) {
    // Change detection only. Verification compares the current text with its sources.
    let n=0;
    for(const c of JSON.stringify(value))n=(Math.imul(n,31)+c.codePointAt(0))|0;
    return String(n);
  }
  const roleName=j=>display(j.title).replace(/\s*[\[(](?:[mfwdx][/-][mfwdx][/-][mfwdx]|all genders|all genders welcome)[\])]/gi,'');
  const signature=j=>stamp([j.company,j.title,j.location,j.description]);
  const voice = x=>{
    if(x.story)return x.story;
    const phrase=x.claim.replace(/^[^:.]{2,36}:\s*/,'');
    if(/^(?:I |We |My |At |In |As )/.test(phrase))return phrase;
    if(/^(?:built|saved|launched|developed|created|designed|reduced|improved|implemented|led|drove|delivered|introduced|trained|cut|owned|managed|established|closed|co-led|wrote|ran|raised|mapped|analysed|validated|standardised)\b/i.test(phrase))
      return 'I '+phrase[0].toLowerCase()+phrase.slice(1);
    return x.claim;
  };
  function create(j,p,extra,lead,chosen) {
    const analysis=analyse(j);
    const selected=rank(j,p,extra,analysis,lead,chosen);
    const actions=analysis.items.filter(t=>t.action&&t.kind!=='optional');
    const aims=actions.filter(t=>!['AI delivery','stakeholder management'].includes(t.name)||actions.length<3);
    const top=aims[0]||actions[0], second=aims[1]||actions.find(a=>a!==top);
    const focus=list([top,second].filter(Boolean).map(t=>t.name));
    const spine=clean(p.intro).match(/[^.!?]*(?:\.\d+[^.!?]*)*[.!?]+(?:\s|$)|[^.!?]+$/g)||[];
    const anchor=clean(spine.find(s=>p.rules.total&&s.includes(p.rules.total))||p.intro);
    const proof=selected.filter(x=>x.relevance>0);
    // Mention demonstrated capabilities, not skills copied from the advert.
    const labels={'operating model':'operating model design','cross-market rollout':'cross-market rollouts','AI delivery':'applied AI',
      'governance':'governance and controls','programme delivery':'programme management','training':'team development'};
    const strengths=distinct(proof.flatMap(x=>x.keywords)).filter(n=>analysis.items.some(t=>t.action&&t.name===n&&t.kind!=='optional'))
      .map(n=>labels[n]||n).slice(0,3);
    const bridge=strengths.length?(strengths.length>1?'My work spans ':'My experience includes ')+list(strengths)+'.':'';
    const openingFact=proof[0]?.summary;
    const background=anchor.replace(/^([A-Z][a-zA-Z ]{2,48}) with (\d+ years of experience)/,(_,role,years)=>
      'As '+(/^[aeiou]/i.test(role)?'an ':'a ')+role[0].toLowerCase()+role.slice(1)+', I have '+years);
    const intro=bridge&&anchor.includes(p.rules.total)?
      [openingFact,sentence(background),bridge].filter(Boolean).join(' '):p.intro;
    const company=display(j.company),title=display(j.title);
    const readable=roleName(j);
    const question=top&&questions[top.name];
    const opening=question?question+' That question drew me to the '+readable+' role at '+company+'.':
      'I am applying for the '+readable+' role at '+company+'.';
    const example=proof[0]||selected[0];
    const narrative=[voice(example)];
    if(proof.length>1&&similarity(voice(proof[0]),voice(proof[1]))<.38)narrative.push(voice(proof[1]));
    if(narrative.length>1&&narrative[0].split(' ').slice(0,2).join(' ')===narrative[1].split(' ').slice(0,2).join(' ')&&narrative[1].startsWith('I ')){
      narrative[1]='In another project, '+narrative[1];
    }
    const plan=top?'At '+company+', I would '+top.action+'.'+(second?' I would then '+second.action+'.':''):
      'I would welcome a conversation about the outcomes your team needs most from this role.';
    const close=top?'I would welcome a conversation about your priorities for the first few months.':'';
    // Lead with the business problem, a relevant result, or the implementation plan.
    const leadIn='I am applying for the '+readable+' role at '+company+'.';
    const proposal=leadIn+' '+plan.replace('At '+company+', I would ','I would start by working with your team to ');
    let paragraphs=[opening,...narrative,plan,close];
    if(top && !question)paragraphs=[proposal,...narrative,close];
    else if(top && ['AI adoption','governance','customer experience','manufacturing','automation','process improvement'].includes(top.name))
      paragraphs=[leadIn+' '+narrative[0],...narrative.slice(1),plan,close];
    else if(top && ['product operations','programme delivery','cross-market rollout','operating model','stakeholder management'].includes(top.name))
      paragraphs=[proposal,...narrative,'I would be interested in your perspective on the challenge behind this role. '+question];
    const letter=['Dear Hiring Team,',...paragraphs,'Best regards,\n'+p.head[0]].filter(Boolean).join('\n\n');
    const contact=['Hi [name],','I saw the '+title+' role at '+company+'. '+voice(example),
      'Would you be open to a short conversation about '+(focus||'the team’s priorities')+'?',
      'Best,\n'+p.head[0].split(' ')[0]].join('\n\n');
    return {tag:lead.tag+p.suffix,intro,letter,contact,bullets:selected.map(x=>x.claim),focus:lead.name,
      tailoring:{version:1,posting:signature(j),point:lead.point,chosen:!!chosen,refs:selected.map(x=>x.id)}};
  }
  const grams = text=>{
    const tokens=norm(text).split(' ');
    return new Set(tokens.slice(3).map((_,i)=>tokens.slice(i,i+4).join(' ')));
  };
  function similarity(a,b) {
    const x=grams(a),y=grams(b);
    if(!x.size||!y.size)return Number(!!a&&a===b);
    return 2*[...x].filter(k=>y.has(k)).length/(x.size+y.size);
  }
  function body(j,d) {
    let text=d.letter||'';
    for(const raw of [j.company,j.title,display(j.title),display(j.company),roleName(j)].filter(Boolean).sort((a,b)=>b.length-a.length))text=text.replaceAll(raw,'');
    return text.split(/\n\n+/).filter(v=>!/^Dear |^Best regards/i.test(v)).join(' ');
  }
  function nearest(job,d,history) {
    let letter=0,cv=0,letterRole='',cvRole='';
    const current=body(job,d),summary=x=>[x.intro,...(x.bullets||[]).slice().sort()].join(' ');
    for(const j of history){
      if(!j.draft||j===job||(job.id&&job.id===j.id))continue;
      const a=similarity(current,body(j,j.draft)), b=similarity(summary(d),summary(j.draft));
      const name=j.title+' at '+j.company;
      if(a>letter){letter=a;letterRole=name}
      if(b>cv){cv=b;cvRole=name}
    }
    return {letter:Math.round(letter*100),letterRole,cv:Math.round(cv*100),cvRole};
  }
  function coverage(j,cvText) {
    const {items,samples}=analyse(j), cv=norm(cvText);
    const rows=items.map(({name,re,kind,quote})=>({name,kind,quote,found:re.test(cv)}));
    const count=a=>({total:a.length,hits:a.filter(x=>x.found).length});
    return {rows,samples,required:count(rows.filter(t=>t.kind==='required')),
      core:count(rows.filter(t=>t.kind!=='optional')),optional:count(rows.filter(t=>t.kind==='optional'))};
  }
  function review(j,p,d,extra=[],history=[]) {
    const front=[d.intro,...d.bullets].join(' ');
    const full=[front,...p.sections.map(x=>x[1])].join(' ');
    const evidence=sources(p,extra), byId=new Map(evidence.map(x=>[x.id,x]));
    const analysis=analyse(j);
    const current=coverage(j,full);
    // Compare manual edits with the current evidence, never a self-asserted approval flag.
    const lead=p.themes.find(t=>t.name===d.focus);
    const original=d.tailoring&&lead?create(j,p,extra,{...lead,point:d.tailoring.point},d.tailoring.chosen):null;
    const edited=!!original&&(d.intro!==original.intro||d.tag!==original.tag||d.letter!==original.letter||d.bullets.some((v,i)=>original.bullets[i]!==v));
    const refs=d.bullets.map((claim,i)=>{
      const ref=byId.get(d.tailoring?.refs?.[i])||evidence.find(x=>x.claim===claim);
      const verified=!!ref&&ref.claim===claim;
      const matching=analysis.items.filter(t=>t.re.test(norm(claim))).map(t=>t.name);
      return {id:ref?.id,name:ref?.name||'Manual text',verified,matching};
    });
    const overlap=nearest(j,d,history);
    const stale=!!d.tailoring&&d.tailoring.posting!==signature(j);
    const flags=[];
    const facts=[p.intro,...p.points,...p.sections.map(x=>x[1]),...evidence.flatMap(x=>[x.claim,x.story,x.summary])].join('\n');
    const figures=s=>s.match(/(?:[$€£]\s*)?\d+(?:[.,]\d+)*(?:%|[KMB]+\b)?\+?/gi)||[];
    const known=new Set(figures(facts));
    const unknown=distinct(figures([d.tag,front,body(j,d)].join(' ')).filter(n=>!known.has(n)&&!p.themes.some(t=>t.tag&&figures(t.tag+p.suffix).includes(n))));
    if(edited)flags.push('The wording differs from the current evidence draft. Verify all edits before export.');
    if(unknown.length)flags.push('Verify new figures against a source: '+unknown.join(', ')+'.');
    if(stale)flags.push('The posting changed. Review your edits or rebuild the drafts.');
    if(!d.tailoring)flags.push('Saved earlier. Rebuild to use project selection, or keep your edits.');
    if(!analysis.items.some(t=>t.action&&t.kind!=='optional'))flags.push('No clear responsibility recognised. Write the opening and proposal before applying.');
    if(!refs.some(x=>x.matching.length))flags.push('No direct skill match in the highlights. Check the original requirements.');
    if(refs.some(x=>!x.verified))flags.push('Review edited or unlinked highlights against the original evidence.');
    if(overlap.letter>=75)flags.push('Cover letter shares '+overlap.letter+'% of its phrasing with '+overlap.letterRole+'.');
    if(overlap.cv>=85)flags.push('Summary and highlights share '+overlap.cv+'% of their phrasing with '+overlap.cvRole+'.');
    const matched=evidence.filter(x=>d.letter.includes(voice(x)));
    const topics=analysis.items.filter(t=>t.action&&t.kind!=='optional'&&t.re.test(norm(body(j,d))));
    const checks=[d.letter.includes(display(j.company))&&d.letter.includes(roleName(j)),topics.length>0,matched.length>0,topics.some(t=>d.letter.includes(t.action))];
    const fraction=({hits,total})=>total?hits/total:null;
    const dimensions=[
      ['Required skills',fraction(current.required),30],
      ['Core CV coverage',fraction(current.core),25],
      ['Relevant highlights',refs.filter(x=>x.verified&&x.matching.length).length/refs.length,15],
      ['Letter specificity',checks.filter(Boolean).length/4,15],
      ['Linked highlights',refs.filter(x=>x.verified).length/refs.length,15]
    ].filter(x=>x[1]!=null);
    const score=current.core.total?Math.round(100*dimensions.reduce((n,x)=>n+x[1]*x[2],0)/dimensions.reduce((n,x)=>n+x[2],0)):null;
    return {score,dimensions,refs,overlap,flags,unknown,stale,edited,matched:matched.map(x=>x.name),...current};
  }
  return {create,analyse,review,coverage,similarity,body,sources,pack,signature,display};
})();
if(typeof module!=='undefined')module.exports=Tailoring;
