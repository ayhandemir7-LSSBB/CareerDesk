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
    ['use-case selection','use cases?|prioriti[sz]e initiatives|use case discovery|(?:buy and build|build (?:or|versus|vs) buy)','compare the cost of adapting an existing tool with the cost of buying or building one, including the time people spend reviewing exceptions'],
    ['workflow integration','workflow orchestration|low code|no code|system integrations?|model context protocol|mcp connectors?|workflow automation','prototype one handoff between systems and test how it handles incomplete requests and missing permissions'],
    ['AI adoption','ai (?:adoption|enablement|transformation|strategy)|ki transformation|ai champions','follow one team through its first AI pilot and measure repeat use, quality and time saved'],
    ['agentic AI','agentic|ai agents?|ai assistants?|n8n agent|ki agent\\w*','test an agent on real exceptions and define when it needs to hand a decision back to a person'],
    ['generative AI','generative ai|genai|llms?|large language models?|generative ki','build a representative evaluation set and agree what an acceptable answer looks like with domain experts'],
    ['automation','automations?|automatisierung\\w*|automate\\w*','compare manual effort and exception rates across workflows and pilot the one with the strongest case for automation'],
    ['AI delivery','ai|artificial intelligence|machine learning|kunstliche intelligenz|ki','pick one use case with a measurable outcome and agree with users how to compare it with the current process'],
    ['quality assurance','quality (?:assurance|control|management|systems?)|supplier quality|qualitat\\w*','review defects with those responsible for the process and introduce a check where failures first arise'],
    ['manufacturing','manufacturing|production (?:line|process)|factory|plant|fertigung\\w*|produktion\\w*','observe a production cycle and test how variation at each step affects output and rework'],
    ['fraud prevention','fraud|abuse|loss prevention|betrug\\w*','compare abuse patterns with legitimate customer behaviour before tightening controls'],
    ['access controls','access (?:management|control\\w*)|permissions?|berechtigung\\w*','compare access rights with actual tasks and prioritise exceptions by exposure'],
    ['governance','governance|internal controls?|access controls?|permission groups|data privacy|auditability|audit\\w*|compliance|risk management|risikomanagement','trace a high-risk decision from request to approval and agree what evidence reviewers need'],
    ['change management','change management|adoption playbooks?|organisational change|organizational change|transformation|veranderungsmanagement','work with a pilot team to identify barriers to adoption and measure what changes in day-to-day use'],
    ['process ownership','process owner\\w*|end to end processes|process governance|process owners?|prozessverantwort\\w*','trace a recurring exception to the person who can change the underlying process and agree when the fix will be reviewed'],
    ['performance management','performance management|performance improvement|operational performance|service performance|performance metrics','agree which measure best represents the customer outcome and test it against a sample of recent cases'],
    ['digital transformation','digital(?:is|iz)ation|digital transformation|digitisation|digitization|digitalisierung\\w*','compare the current process with a small digital pilot and measure whether staff can complete it with fewer handoffs'],
    ['programme delivery','program(?:me)? management|program(?:me)? manager|project management|projektmanagement|projektleiter\\w*|pmo|roadmap\\w*','map the dependencies that could delay delivery and agree on owners and decision dates'],
    ['cross-market rollout','across markets|cross market|rollouts?|roll out|multi market|eu[5-9]|across \\w+ markets','compare two markets with different constraints and use their feedback to plan the rollout'],
    ['stakeholder management','stakeholder\\w*|cross functional|bereichsubergreifend\\w*','bring the teams responsible for one shared outcome together to settle ownership and decision rights'],
    ['business planning','strategy and operations|strategy operations|strategic operations|business cases?|portfolio management|strategic planning|investment priorities|business operations|annual planning|business strategy|strategische planung','compare priorities by expected benefit, effort and risk and identify the assumptions most worth testing'],
    ['analytics','analytics|data analysis|data driven|reporting|data analytics|dashboards?|metrics?|kpis?|datenanalyse\\w*','work backwards from a decision the team needs to make and check whether its current measures support that decision'],
    ['training','staff training|trainings?|training and coaching|coaching|learning excellence|learning and development|schulung\\w*','observe where new colleagues need help and test whether a change to training improves performance on the job'],
    ['supply chain','supply chain|logistics|shipping|transportation|logistik\\w*|procurement|einkauf','trace a recurring supply issue to the first point where a team could have prevented it'],
    ['partnerships','partnerships?|partner management|partner operations','review handoffs with partners and agree on a service measure both sides can influence'],
    ['commercial operations','commercial operations|sales operations|revenue operations|go to market|gtm','follow a recent opportunity across teams to find where decisions slowed down'],
    ['maintenance','maintenance|instandhaltung\\w*|wartungs\\w*','compare recurring faults with the maintenance schedule and quantify avoidable downtime'],
    ['transport operations','transport operations|betriebsleiter\\w*|schienenverkehr|eisenbahn\\w*','review one recurring operational disruption with frontline teams and trace how they restore service'],
    ['service delivery','service delivery|service quality|service levels?|sla\\w*','separate demand changes from process delays and agree on a service baseline with the delivery team'],
  ];
  const specifics = ['SQL','Python','Power BI','Tableau','Looker','Excel','Salesforce','SAP','Celonis','process mining','n8n','MCP','RAG','LangChain','LangGraph','AWS','Azure','Jira','ServiceNow','CRM','GDPR','EU AI Act','P&L','PMP','Scrum','API','machine learning','Black Belt','MBA','PhD','Workday','Snowflake','Java','Kubernetes','Databricks','BigQuery','HubSpot','Zendesk','Figma','Minitab'];
  const dictionary = [...concepts,...specifics.map(n=>[n,n==='API'?'apis?':norm(n)]),
    ["master's degree",'master s degree|masters degree|masterabschluss'],["bachelor's degree",'bachelor s degree|bachelors degree|bachelorabschluss']]
    .map(([name,re,action])=>({name,re:new RegExp('\\b(?:'+re+')\\b'),action}));
  const optional = /\b(?:preferred|ideally|bonus|advantage\w*|optional|nice to have|good to have|a plus|an asset|not (?:a )?(?:must|required|mandatory|necessary)|von vorteil|wunschenswert|kein muss|idealerweise)\b/;
  const required = /\b(?:required|must|mandatory|essential|minimum|at least|you need|erforderlich|zwingend|voraussetzung\w*|mindestens)\b/;
  const headings = [
    [/^(?:nice to haves?|preferred(?: qualifications| skills)?|bonus(?: points)?|desirable|optional|good to have|wunschenswert)$/,'optional'],
    [/^(?:must haves?|requirements|minimum qualifications|required (?:skills|qualifications)|what you need|anforderungen|voraussetzungen)$/,'required'],
    [/^(?:responsibilities|your mission|what you ll do.*|your role|your tasks|deine aufgaben|aufgaben|the role.*|what you will do.*|your impact|what we d love you to do.*)$/,'duties'],
    [/^(?:qualifications|your profile|dein profil|your toolkit|what you ll bring.*|about you|we d love to meet you if|what you bring.*|what we re looking for.*)$/,'skills'],
    [/^(?:about us|about the company|benefits.*|perks.*|what we offer.*|equal opportunit.*|our benefits.*|why join.*|wir bieten.*|das bieten wir.*|our offer|inclusive by design|how to apply.*)$/,'skip']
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
        (row.summary!=null&&(typeof row.summary!=='string'||row.summary.length>410))||
        (row.story!=null&&(typeof row.story!=='string'||row.story.length>410)))throw Error('Check project IDs, names, claims and tags in the evidence file.');
      for(const [key,max] of Object.entries({anchor:100,detail:410,skill:140})){
        if(row[key]!=null&&(typeof row[key]!=='string'||row[key].length>max))throw Error('Check the experience or skill text for '+row.id+'.');
      }
      if(!!clean(row.anchor)!==!!clean(row.detail)||(row.detail&&norm(row.anchor).length<10))
        throw Error('A longer example needs a distinctive phrase from the original experience bullet.');
      ids.add(row.id);
      return {id:row.id,name:clean(row.name),tags:row.tags.map(clean),claim:clean(row.claim),story:clean(row.story),summary:clean(row.summary),anchor:clean(row.anchor),detail:clean(row.detail),skill:clean(row.skill)};
    });
  }
  function safeClaim(text,rules){
    return text.length>=22 && text.length<=410 && !/—|\bL[4-7]\b|fully compliant|\$8B\b|\[.+?\]|https?:|[<>]/i.test(text)
      && (text.match(/\$[\d.,]+[kKMB]+\+?/g)||[]).every(v=>rules.money?.includes(v))
      && (!rules.opportunity||!text.includes(rules.opportunity)||/opportunity/i.test(text))
      && (!rules.test||!text.includes(rules.test)||(/synthetic/i.test(text)&&/(?:3|three) (?:testers|people)/i.test(text)));
  }
  // Topic tags and portfolio headings help retrieval but are not achievements.
  const verb=/^(?:built|saved|launched|developed|created|designed|reduced|improved|implemented|led|drove|delivered|introduced|trained|cut|owned|managed|established|closed|co-led|wrote|ran|raised|mapped|analysed|validated|standardised|used|removed|redesigned|founded|brought|architected|took|achieved|grew|automated|increased|scaled|shipped|deployed|tested|identified|resolved|aligned|facilitated|coached|coordinated|directed|negotiated|secured|transformed|partnered|mentored|restructured|replaced|reached|evaluated|worked|integrated|streamlined|oversaw|set up|recovered|re-engineered)\b/i;
  const stripLabel=s=>s.replace(/^[^:.!?]{2,45}:\s+/,'');
  function complete(s){
    // Portfolio taxonomies may resemble verbs, e.g. "Managed Services / Delivery".
    if(/\s\/\s/.test(s)&&!/[.!?] .+/.test(s))return false;
    if(/^[A-Z][a-z]+(?: [A-Z][\w-]+){2,}\.?$/.test(s))return false;
    return verb.test(stripLabel(s))||verb.test(s)||
      /^(?:I|We)\s+[a-z]+\s/i.test(s)||
      /^(?:In|At|As|For|With|Working|During)\b.{2,85},? (?:I|we) [a-z]+ /i.test(s)||
      /\b(?:rose|fell|grew|dropped|increased|decreased|improved|declined|saved|reduced|reached|cut)\b.{0,70}\d/i.test(s);
  }
  function sources(p,extra=[]) {
    const rows=[], ids=new Set(), claims=new Set();
    function add(id,name,tags,claim,story='',kind='Project',summary='',fields={}){
      claim=clean(claim);
      const approved=t=>safeClaim(t,p.rules)&&complete(t);
      if(!approved(claim)||claim.length>(kind==='Experience'?300:235)||ids.has(id)||claims.has(norm(claim)))return;
      ids.add(id);claims.add(norm(claim));
      const {anchor='',detail='',skill=''}=fields;
      // A reference can elaborate exactly one existing bullet. Never create a job
      // or attach an achievement to an ambiguous employer or date.
      let section=-1;
      if(anchor&&norm(anchor).length>=10&&approved(detail)){
        const matches=p.sections.flatMap(([k,v],i)=>k==='bullet'&&norm(v).includes(norm(anchor))?[i]:[]);
        if(matches.length===1)section=matches[0];
      }
      rows.push({id,name,kind,claim:sentence(claim),summary:summary&&safeClaim(summary,p.rules)&&/^(I |My )/.test(summary)?sentence(summary):'',
        story:story&&approved(story)?sentence(story):'',tags:tags||[],section,detail:section<0?'':detail,
        skill:skill&&safeClaim(skill,p.rules)&&/^[^:]{2,35}: .+/.test(skill)?skill:''});
    }
    for(const c of extra)add(c.id,c.name,c.tags,c.claim,c.story,'Project',c.summary,c);
    for(const c of [...(p.cases||[]),...(p.builds||[])]){
      const process=clean(c.process), result=clean(c.result);
      const combined=complete(process)&&result?sentence(process)+' '+result:'';
      // Do not separate a pilot result from its test population or caveats.
      const claim=[c.claim,combined,!result?process:''].map(clean).find(t=>complete(t)&&t.length<=235&&safeClaim(t,p.rules));
      if(claim)add(c.id,c.name,c.tags,claim,combined);
    }
    p.sections.forEach(([kind,v],i)=>{
      if(kind==='bullet')add('experience-'+i,'Experience · '+clean(v).split(' ').slice(0,5).join(' '),[],v,'','Experience');
    });
    p.points.forEach((v,i)=>add('profile-'+i,'Profile highlight '+(i+1),[],v,'','Profile'));
    return rows;
  }
  // Business model abbreviations are not amounts. Keep standalone 2B and $2B subject to review.
  const metrics=s=>s.replace(/\b(?:B2B2C|B2B|B2C|B2G|C2C|C2B|D2C)\b/gi,' ').match(/(?:[$€£]\s*)?\d+(?:[.,]\d+)*(?:%|[KMB]+\b)?\+?/gi)||[];
  function sameExample(a,b){
    if(a.section>=0&&a.section===b.section)return true;
    if(a.section>=0&&b.id==='experience-'+a.section||b.section>=0&&a.id==='experience-'+b.section)return true;
    const numbers=metrics(a.claim).filter(n=>/[%$€,\.]/.test(n));
    return numbers.some(n=>metrics(b.claim).includes(n))||similarity(a.claim,b.claim)>.54;
  }
  const capital=s=>s.charAt(0).toUpperCase()+s.slice(1);

  // The findings of the AI reading: the must-haves of the posting and, for each one, the CV line that proves it.
  // The examples that tell the same story as this line answer the must-have. This needs no new request.
  // The draft keeps the list, so a later reading never changes a saved draft.
  const told=x=>[x.claim,x.story,x.detail].join(' ');
  const longWords=s=>new Set(norm(s).split(' ').filter(w=>w.length>4||/\d/.test(w)));
  const retells=(line,x)=>{const words=longWords(line), own=longWords(told(x)), n=[...words].filter(w=>own.has(w)).length;return n>4&&n>=.35*Math.min(words.size,own.size)};
  function twins(p,line,evidence){
    const at=p.sections.findIndex(([kind,text])=>kind==='bullet'&&sentence(clean(text))===sentence(clean(line)));
    const found=at<0?[]:evidence.filter(x=>x.section===at||x.id==='experience-'+at||retells(line,x)), projects=found.filter(x=>x.kind==='Project');
    return projects.length?projects:found; // a project tells the story better than the CV line itself
  }
  const answers=(needs,p,evidence)=>needs.filter(n=>n.status!=='unread')
    .map(n=>n.ids?n:{label:clean(n.label),status:n.status,ids:twins(p,n.proof,evidence).map(x=>x.id)});
  // The AI proposes, the code checks. Without a CV line, only a common topic connects a must-have with an example.
  // It becomes the label of a highlight only if the example contains every topic and tool in it.
  const paper=/\b(?:degree|qualification|certificat\w*|diploma|belt|english|german|french)\b/; // no example proves these
  const everyday=/^(?:experience|knowledge|skills?|expertise|understanding|strong|proven|relevant|related|practical|across|with|from|through|complex|environments?|professional|successful|significant|deep|solid)$/;
  function connect(need,x){
    const plain=norm(need.label), linked=need.ids.includes(x.id);
    if(need.status==='missing'||paper.test(plain)||!linked&&(need.ids.length||/\byears?\b/.test(plain)))return [];
    const topics=dictionary.filter(t=>t.re.test(plain)), words=plain.split(' ').filter(w=>w.length>3&&!everyday.test(w));
    const claim=norm(x.claim), own=norm([told(x),...x.tags].join(' '));
    const inTopics=text=>topics.filter(t=>t.re.test(text)).length, inWords=text=>words.filter(w=>(' '+text).includes(' '+w.slice(0,5))).length;
    const common=linked?inTopics(own)+inWords(own):inTopics(claim)&&inTopics(claim)+inTopics(norm(x.story));
    if(!linked&&!common)return [];
    return [{...need,linked,common,fits:need.status==='met'&&inTopics(claim)+inWords(claim)>0&&inTopics(own)===topics.length&&
      need.label.length<=60&&!/[\d:;—]| or /.test(need.label)&&!person.test(need.label)&&!task.test(need.label)&&!!wanted(need.label)}];
  }
  const strongest=(a,b)=>(b.status==='met')-(a.status==='met')||b.linked-a.linked||b.common-a.common;
  // "Turn insights into plans" is a task, "Scaling programmes" an activity and "Lean methods" a thing. Each needs its own sentence.
  const task=/^(?:turn|own|build|question|lead|influence|present|translate|structure|use|apply|develop|drive|manage|define|create|maintain|take|identify|improve|analy[sz]e|work|run|deliver|coach|communicate|track|write|shape|scale|stay|establish|ensure|guide|connect|make|set|bring|oversee|coordinate|implement|optimi[sz]e|facilitate|prioriti[sz]e|balance)\b(?!-| (?:records?|generation|qualification|experience|cases?|management)\b)/i;
  const activity=/^(?!engineering|consulting|learning|marketing|manufacturing|operating|training|coaching|reporting|planning|buying|pricing|sourcing|understanding|outstanding|convincing)[a-z-]+ing\b(?!.* (?:skills|experience|knowledge|expertise)$)/i;
  const person=/\b(?:professional|advis[eo]r|builder|leader|consultant)$/i;
  const single=/\b(?:model|degree|qualification|certification|certificate|background|toolkit|mindset|approach|environment)$/i;
  const proper=/^(?:English|German|French|Turkish|Lean|Kaizen|Agile|Scrum|Microsoft)$/;
  // A must-have inside a sentence, or nothing if it does not fit into one. The figures of the posting
  // stay out of the letter, because every figure there must be the applicant's own.
  function wanted(label){
    let s=label.replace(/^(?:\S*\d\S*(?: (?:to|-|–) \S+)?|(\w+)) years?[’']? (?!and |or )(?:(in|of) )?/i,(_,number,word)=>(number||'several')+' years '+(word||'of')+' ');
    const [first,second='']=s.split(/[\s,]+/), tail=s.split(/ (?:into|to) /)[1], name=/^[A-Z][a-z]/.test(second)&&!proper.test(second);
    if(/^(?:interest|willing|ability|passion|curiosity)/i.test(s)||/[\d:;—]/.test(s)||tail&&!task.test(s)&&!task.test(tail))return '';
    if(!name&&!proper.test(first)&&!/[A-Z].*[A-Z]|\d/.test(first)&&!specifics.some(n=>s.startsWith(n)))s=s[0].toLowerCase()+s.slice(1);
    if(task.test(s))return 'someone to '+s;
    if(activity.test(s))return 'experience in '+s;
    const head=s.split(/ (?:in|of|with|for|across|on|beyond|and|or) /)[0], article=/^(?:[aeio]|u(?!ni))/i.test(s)?'an ':'a ';
    return person.test(head)||person.test(s)||single.test(head)||single.test(s)?article+s:s;
  }
  function highlight(x,used){
    if(x.answer&&!(x.kind==='Experience'&&x.claim.includes(':'))){
      const text=stripLabel(x.claim);
      return capital(x.answer)+': '+(verb.test(text)?text[0].toLowerCase()+text.slice(1):text);
    }
    if(x.kind==='Profile'||x.claim.includes(':'))return x.claim;
    const topic=x.keywords.find(k=>!used.has(k)&&concepts.some(c=>c[0]===k));
    if(!topic)return x.claim;
    used.add(topic);
    const text=verb.test(x.claim)?x.claim[0].toLowerCase()+x.claim.slice(1):x.claim;
    return capital(topic)+': '+text;
  }
  function rank(j,p,evidence,analysis,lead,chosen,needs=[]) {
    const title=tokenSet(j.title), description=tokenSet(j.description), ids=p.themes.find(t=>t.name===lead.name)?.stories||[];
    const rows=needs.length?evidence.filter(x=>x.kind!=='Experience'||twins(p,x.claim,evidence).includes(x)):[...evidence];
    const titleText=norm(j.title);
    const vocabulary=rows.map(x=>tokenSet(x.claim));
    const frequency=new Map();
    for(const words of vocabulary)for(const word of words)frequency.set(word,1+(frequency.get(word)||0));
    const core=analysis.items.filter(t=>t.kind!=='optional');
    for(const source of rows){
      const plain=norm(source.claim), searchable=norm([source.name,source.claim,...source.tags].join(' '));
      const direct=core.filter(t=>t.re.test(plain));
      const titleHits=direct.filter(t=>t.re.test(titleText)).length;
      const common=[...tokenSet(plain)].filter(w=>description.has(w)||title.has(w));
      // Rare words in the posting distinguish similar roles. Repeated generic
      // terms have less influence than shared technical or industry terms.
      const overlap=common.reduce((n,w)=>n+(title.has(w)?6:2)/Math.sqrt(frequency.get(w)),0);
      const focus=ids.includes(source.id)||source.id==='profile-'+lead.point;
      source.keywords=direct.map(t=>t.name);
      source.relevance=direct.reduce((n,t)=>n+t.score,0)+Math.min(overlap,16);
      const context=core.filter(t=>t.re.test(searchable)&&!direct.includes(t));
      // Prefer direct title matches and measured real-world results. A tag
      // alone never makes a project relevant or verifies a skill.
      const quality=(source.story?3:0)+(metrics(source.claim).length?3:0)+
        (source.section>=0?2:0)+(/\b(?:in production|into production|to production|adopted worldwide)\b/i.test(source.claim)?4:0);
      const supporting=context.reduce((n,t)=>n+(t.re.test(titleText)?4:1),0);
      const aligned=ids.includes(source.id)?6:focus?1:0;
      source.score=source.relevance+titleHits*9+quality+Math.min(8,supporting)+(chosen&&focus?28:aligned);
      if(!direct.length&&overlap<2.8)source.relevance=0;
      source.needs=needs.flatMap(n=>connect(n,source)).sort(strongest);
      if(source.needs.length)source.relevance=Math.max(1,source.relevance);
    }
    const selected=[], covered=new Set(), answered=new Set();
    while(rows.length&&selected.length<3){
      const value=x=>{
        const fallback=!x.relevance&&!(chosen&&ids.includes(x.id));
        const fresh=core.filter(t=>x.keywords.includes(t.name)&&!covered.has(t.name));
        const bonus=fresh.reduce((n,t)=>n+(t.kind==='required'?18:t.score+4),0);
        // A must-have that no earlier example answers counts most. The AI saw the proof for it in this example.
        const proven=x.needs.filter(n=>!answered.has(n.label)).reduce((n,t)=>n+(t.status!=='met'||!t.linked?6:t.common?20:10),0);
        return x.score+(selected.length?bonus:0)+Math.min(40,proven)-(fallback?50:0);
      };
      rows.sort((a,b)=>value(b)-value(a));
      const next=rows.shift();
      if(selected.some(x=>sameExample(x,next)))continue;
      if(!next.relevance&&next.kind!=='Profile'&&!(chosen&&ids.includes(next.id)))continue;
      selected.push(next);
      next.keywords.forEach(k=>covered.add(k));
      next.answer=next.needs.find(n=>n.fits&&!answered.has(n.label))?.label;
      next.needs.forEach(n=>answered.add(n.label));
    }
    if(needs.length)selected.sort((a,b)=>!!b.answer-!!a.answer);
    // Preserve a protected figure when its only source is a profile highlight.
    const fixed=p.sections.map(x=>x[1]).join(' ');
    const locked=new Set();
    for(const key of [p.rules.control,p.rules.opportunity,p.rules.test]){
      if(!key||fixed.includes(key))continue;
      let index=selected.findIndex(x=>x.claim.includes(key));
      if(index<0){
        const i=p.points.findIndex(x=>x.includes(key)&&complete(x)&&safeClaim(x,p.rules));
        if(i<0)continue;
        index=selected.length<3?selected.length:selected.findLastIndex((_,i)=>!locked.has(i));
        if(index<0)continue;
        selected[index]={id:'profile-'+i,name:'Protected profile figure',kind:'Profile',claim:p.points[i],keywords:[],relevance:0};
      }
      locked.add(index);
    }
    return selected;
  }
  function stamp(value) {
    // Change detection only. Verification compares the current text with its sources.
    let n=0;
    for(const c of JSON.stringify(value))n=(Math.imul(n,31)+c.codePointAt(0))|0;
    return String(n);
  }
  const roleName=j=>display(j.title).replace(/\s*[\[(](?:[mfwdx][/-][mfwdx][/-][mfwdx]|all genders|all genders welcome)[\])]/gi,'');
  const signature=j=>stamp([j.company,j.title,j.location,j.description]);
  const voice = x=>{
    if(!x)return '';
    const raw=x.story||x.claim;
    if(verb.test(raw))return 'I '+raw[0].toLowerCase()+raw.slice(1);
    const phrase=raw.includes(',')&&raw.indexOf(',')<raw.indexOf(':')?raw:stripLabel(raw);
    if(verb.test(phrase))return 'I '+phrase[0].toLowerCase()+phrase.slice(1);
    return /^(?:I |We |My |At |In |As |For |With |During )/.test(phrase)?phrase:raw;
  };

  // Sort within a single job only. Keep the approved wording with the draft so
  // a later evidence import cannot silently change a saved application.
  function sectionsFor(p,analysis,selected,alternates){
    const rows=p.sections.map(a=>[...a]);
    const relevance=text=>{
      const plain=norm(text);
      return analysis.items.reduce((n,t)=>n+(t.kind!=='optional'&&t.re.test(plain)?t.score:0),0);
    };
    const locked=[p.rules.control,p.rules.test,p.rules.opportunity].filter(Boolean);
    const skills=distinct(selected.filter(x=>x.relevance&&x.skill&&relevance(x.skill)).map(x=>x.skill));
    const updated=new Set(),preferred=new Set();
    for(const x of [...selected,...alternates]){
      if(x.section<0||!x.detail||updated.has(x.section))continue;
      if(!selected.includes(x)&&!analysis.items.some(t=>t.kind!=='optional'&&t.score>=4&&t.re.test(norm(x.detail))))continue;
      updated.add(x.section);
      const original=rows[x.section][1];
      if(locked.every(k=>!original.includes(k)||x.detail.includes(k))){
        rows[x.section][1]=x.detail;
        if(selected.includes(x)&&x.relevance)preferred.add(x.detail);
      }
    }
    let inSkills=false;
    for(let i=0;i<rows.length;){
      const [kind,text]=rows[i];
      if(kind==='section')inSkills=/skills|competenc/i.test(text);
      if(kind!=='bullet'&&!(inSkills&&kind==='skill')){i++;continue}
      let end=i+1;
      while(rows[end]?.[0]===kind)end++;
      const value=([,text])=>relevance(text)+(preferred.has(text)?20:0);
      let group=rows.slice(i,end).sort((a,b)=>value(b)-value(a));
      if(kind==='skill'){
        // Lines of matching projects come first. A line such as "Data & Tools" stays in every CV.
        const labels=new Set(), tools=group.filter(([,s])=>/\btools\b/i.test(s.split(':')[0]));
        group=[...skills.map(s=>['skill',s]),...group.filter(row=>!tools.includes(row))].filter(([,s])=>{
          const key=norm(s.split(':')[0]);
          if(labels.has(key))return false;
          labels.add(key);return true;
        }).slice(0,end-i-tools.length).concat(tools);
      }
      rows.splice(i,end-i,...group);
      i+=group.length;
    }
    // Move the entire earlier-career block together, never a partial job.
    const page=rows.findIndex(([k])=>k==='page');
    const earlier=rows.findIndex(([k,s])=>k==='role'&&/^earlier\b/i.test(s));
    if(earlier>0&&earlier<page)rows.splice(earlier,0,...rows.splice(page,1));
    return rows;
  }

  // The posting selects a business decision. Only the private sources below
  // supply the applicant's experience, tools, credentials or measured results.
  function argument(top,second,topics,company,j,readable){
    const has=name=>topics.some(t=>t.name===name&&t.kind!=='optional');
    const brief=norm(j.title+' '+j.description);
    const role='the '+readable+' role at '+company;
    if(has('AI adoption')&&has('governance')&&['AI adoption','governance','AI delivery'].includes(top?.name)){
      const team=/\bcorporate governance\b/.test(brief)?'Corporate Governance':'your team';
      const champion=/\bai champions\b/.test(brief)?'one of your AI Champions':'a colleague who handles those requests';
      const workflow=/\bintake\b/.test(brief)?'intake':'review';
      const connection=has('MCP')&&has('workflow integration')?' A small MCP prototype could show how the handoff works when a permission is missing.':'';
      const choice=has('use-case selection')?' We could then compare the cost of adapting an existing tool with buying or building a new one.':'';
      return ['A colleague in '+team+' reviewing an AI recommendation needs to see which rule applied and when to step in. Making that possible is what draws me to '+role+'.',
        'At '+company+', I would start by mapping a single '+workflow+' process with '+champion+'.'+choice+connection,
        'To decide whether to expand, I would '+top.action+'. I would welcome a conversation about the exceptions your team most needs to catch.'];
    }
    const openings={
      'AI adoption':'A pilot can look promising in a demonstration and still go unused. I would judge it by the work people choose to do differently once the pilot team steps away.',
      'workflow integration':'The hardest part of connecting two systems is often deciding what happens when a request arrives incomplete.',
      'use-case selection':'I would start with the cost of the problem, including the time people spend checking or correcting the output.',
      'knowledge management':'A change in policy should reach a customer in the next answer they receive, whichever channel they choose.',
      'operating model':'An operating model earns its place when two teams can resolve a disputed handoff without escalating it.',
      'customer experience':'A repeat contact gives a team two chances to learn. It shows where the customer first ran into trouble and why the first response failed to fix it.',
      'customer service':'The customer contacts I would examine first are the ones a better process could have prevented.',
      'governance':'A useful control makes the safe decision easy to take and leaves a clear record when an exception is needed.',
      'manufacturing':'A change on the line has to hold through the next shift. That is why I would involve the operators who see the variation first.',
      'process improvement':'The first place I look for wasted effort is the work that has to be done twice.',
      'programme delivery':'When a programme stalls between teams, the first decision I look for is the one nobody has clear authority to make.',
      'automation':'Before automating a workflow, I would look at its exceptions. They often determine how much work the automation will really save.',
      'change management':'I would judge the success of a change by what colleagues can do on their own once the rollout team leaves.'
    };
    if(!top)return ['I am applying for '+role+'.','',''];
    const opening=openings[top.name]||'';
    const reason=second?'What interests me about '+role+' is the connection between '+top.name+' and '+second.name+'.':'I am applying for '+role+'.';
    return [opening?opening+' That is what drew me to '+role+'.':reason,
      'At '+company+', I would '+top.action+'.'+(second?' From there, I would '+second.action+'.':''),
      'I would welcome the chance to discuss how your team measures success in '+top.name+'.'];
  }
  // The middle of the letter with an AI reading: up to three must-haves by name, each with its example, then what the CV
  // proves in another place, such as a degree or the years in an area. A must-have without proof is never mentioned.
  function middle(selected,linked,others){
    const used=new Set(), rows=[];
    for(const {x,need} of selected.flatMap(x=>x.needs.map(need=>({x,need}))).sort((a,b)=>strongest(a.need,b.need))){
      const what=wanted(need.label), met=need.status==='met', someone=person.test(what)||what.startsWith('someone');
      if(!what||rows.length>2||used.has(need.label)||rows.some(r=>r.x===x||!r.met))continue; // one partly proven must-have is enough
      used.add(need.label);
      const start=someone?['You need ','You also need ','Finally, you need ']:['You ask for ','You also ask for ','The third point is '];
      rows.push({x,met,text:start[rows.length]+what+'. '+(met?'':'The closest work I can show is this. ')+voice(x)});
    }
    const more=others.filter(x=>x&&!rows.some(r=>r.x===x)).map(voice), met=rows.filter(r=>r.met).length;
    const facts=distinct(linked.filter(n=>n.status==='met'&&!n.ids.length&&!used.has(n.label)).map(n=>wanted(n.label)))
      .filter(s=>s&&!/^someone|^(?:several years of )?(?:(?:relevant|related|professional|practical|progressive) )+experience$/.test(s)).slice(0,3);
    return [met>1?capital(counts[met])+' points in your posting match work I have already done.':'',
      ...[...rows.map(r=>r.text),...more].slice(0,Math.max(2,rows.length)),
      facts.length?'Your posting '+(rows.length?'also ':'')+'names '+(facts.length>1?facts.slice(0,-1).join(', ')+', and ':'')+facts.at(-1)+
        '. I meet '+(facts.length>1?'these points':'this point')+(rows.length?' as well.':'.'):''];
  }
  function create(j,p,extra,lead,chosen,needs=[]) {
    const analysis=analyse(j);
    const evidence=sources(p,extra);
    const linked=answers(needs,p,evidence);
    const selected=rank(j,p,evidence,analysis,lead,chosen,linked);
    const actions=analysis.items.filter(t=>t.action&&t.kind!=='optional');
    // The first steps come from the title, then from the must-haves, then from the rest of the posting.
    const first=t=>t.kind==='title'?2:Number(linked.some(n=>t.re.test(norm(n.label))));
    if(linked.length)actions.sort((a,b)=>first(b)-first(a));
    const aims=actions.filter(t=>!['AI delivery','stakeholder management'].includes(t.name)||actions.length<3);
    const top=aims[0]||actions[0], second=aims[1]||actions.find(a=>a!==top);
    const focus=list([top,second].filter(Boolean).map(t=>t.name));
    const proof=selected.filter(x=>x.relevance>0);
    const has=name=>proof.some(x=>x.keywords.includes(name));
    const dual=lead.name==='AI delivery'&&has('AI adoption')&&has('governance');
    const credentials=p.suffix.split(' · ');
    if(lead.name==='AI delivery'&&credentials[0]===''){
      credentials.shift();
      credentials.sort((a,b)=>Number(/\bAI\b/.test(b))-Number(/\bAI\b/.test(a)));
      credentials.unshift('');
    }
    const tag=(dual?'AI Adoption & Governance'+(/\bleader\b/i.test(lead.tag)?' Leader':''):lead.tag)+credentials.join(' · ');
    const subjects=distinct(proof.flatMap(x=>x.keywords)).filter(n=>actions.some(t=>t.name===n))
      .filter(n=>n!=='AI delivery'||actions.length===1).slice(0,2);
    const opener=proof[0]?.summary;
    const focusSentence=!opener&&subjects.length?'My experience includes '+list(subjects)+'.':'';
    const intro=opener&&p.rules.total&&opener.includes(p.rules.total)?opener:
      [opener,clean(p.intro),focusSentence].filter(Boolean).join(' ');
    const company=display(j.company),title=display(j.title),readable=roleName(j);
    const [opening,plan,close]=argument(top,second,analysis.items,company,j,readable);
    const example=proof[0]||selected[0];
    const other=proof.filter(x=>x!==example&&similarity(voice(example),voice(x))<.38);
    const next=other.find(x=>x.story&&dual&&x.keywords.includes('change management'))||
      other.find(x=>x.story&&second&&x.keywords.includes(second.name)&&!example.keywords.includes(second.name))||
      other.find(x=>x.story&&x.keywords.some(k=>!example.keywords.includes(k)))||other.find(x=>x.story)||other[0];
    const greeting=company.length<=30&&/^[\p{L}\d .&'-]+$/u.test(company)?'Dear '+company+' Hiring Team,':'Dear Hiring Team,';
    const [match,...stories]=linked.length?middle(selected,linked,[example,next]):['',voice(example),voice(next)];
    const letter=[greeting,[opening,match].filter(Boolean).join(' '),...stories,plan,close,'Best regards,\n'+p.head[0]].filter(Boolean).join('\n\n');
    const used=new Set();
    return {tag,intro,letter,bullets:selected.map(x=>highlight(x,used)),focus:lead.name,
      tailoring:{version:2,posting:signature(j),point:lead.point,chosen:!!chosen,refs:selected.map(x=>x.id),...(linked.length?{needs:linked}:{}),
        sections:sectionsFor(p,analysis,selected,evidence.filter(x=>x.detail))}};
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
    return text.split(/\n\n+/).filter(v=>!/^Dear |^Best regards|^Sincerely/i.test(v)).join(' ');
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
  // For the assistant. It may reword the evidence, but it must not add to it.
  const sourceText=x=>distinct([x.claim,x.detail,x.story,x.summary,x.skill]).filter(Boolean).join(' ');
  // One highlight can combine up to three examples. Their IDs are joined with a plus sign.
  function sourceOf(id,evidence){
    const parts=String(id||'').split('+').map(k=>evidence.find(x=>x.id===k));
    if(parts.includes(undefined))return;
    return parts.length===1?parts[0]:{id,name:parts.map(x=>x.name).join(' + '),claim:parts.map(sourceText).join(' ')};
  }
  const counts='zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const countWord=new RegExp('\\b(?:'+counts.slice(2).join('|')+')\\b','gi');
  const figures=text=>metrics(text.replace(/\s?per ?cent\b/gi,'%').replace(countWord,w=>counts.indexOf(w.toLowerCase())))
    .map(n=>n.replace(/\+$/,''));
  const tools=dictionary.filter(t=>!t.action);
  // Figures and tools in a text that its source does not contain.
  function missing(text,source){
    const known=figures(source), plain=norm(text), base=norm(source);
    return distinct([...figures(text).filter(n=>!known.includes(n)),
      ...tools.filter(t=>t.re.test(plain)&&!t.re.test(base)).map(t=>t.name)]);
  }
  // Reworded text stays linked if nothing is new and at least half of its words come from the source.
  function linked(text,x){
    const source=sourceText(x), base=norm(source), words=[...tokenSet(stripLabel(text))];
    return words.length>2&&!missing(text,source).length&&words.filter(w=>base.includes(w.slice(0,5))).length*2>=words.length;
  }
  // The skill lines, without certificates and languages.
  function skillRows(sections){
    let skills=false;
    return sections.filter(([kind,text])=>{
      if(kind==='section')skills=/skills|competenc/i.test(text);
      return kind==='skill'&&skills;
    });
  }
  // The assistant gets the closest examples, not the whole profile.
  function closest(j,p,d,extra=[],needs=[],limit=20){
    const rows=sources(p,extra), lead=p.themes.find(t=>t.name===d.focus)||p.themes[0], used=(d.tailoring.refs||[]).flatMap(id=>id.split('+'));
    rank(j,p,rows,analyse(j),{...lead,point:d.tailoring.point},d.tailoring.chosen,needs);
    const proves=x=>x.needs.some(n=>n.linked); // the examples behind the must-haves are always among them
    return rows.filter(x=>x.needs).sort((a,b)=>used.includes(b.id)-used.includes(a.id)||proves(b)-proves(a)||b.score-a.score).slice(0,limit);
  }
  // Private sources are available to the verifier, never to the scoring or AI evidence picker.
  let library=[];
  function setLibrary(rows){library=rows}
  function references(d){
    const ids=new Set([...(d.tailoring?.refs||[]),...(d.tailoring?.letterRefs||[])]);
    return library.filter(x=>ids.has(x.id)||d.tailoring?.layout&&x.id.startsWith('master-'));
  }
  function documentRules(r,d){
    const facts=references(d).map(x=>x.claim).join('\n');
    const money=[...new Set([...r.money,...(facts.match(/\$[\d.,]+[kKMB]+\+?/g)||[])])];
    if(!d.tailoring?.layout)return {...r,money};
    const intro=library.find(x=>x.id==='master-intro')?.claim||'';
    const total=intro.match(/\$[\d.,]+[kKMB]+\+?/)?.[0]||r.total;
    const control=money.find(v=>v.replace('MM','M')===r.control?.replace('MM','M')&&facts.includes(v));
    return {...r,money,total,control};
  }
  // The draft that the app would write for this posting without an imported CV.
  function fresh(j,p,d,extra){
    const lead=p.themes.find(t=>t.name===d.focus);
    return d.tailoring&&lead?create(j,p,extra,{...lead,point:d.tailoring.point},d.tailoring.chosen,d.tailoring.needs):null;
  }
  // Its highlights in the style of the imported CV: a label, then a sentence with a capital letter.
  const offered=(d,original)=>original&&d.tailoring.layout?original.bullets.map((t,k)=>({id:original.tailoring.refs[k],
    text:t.replace(/^([^:]{2,80}: )(\p{Ll})/u,(_,label,c)=>label+c.toUpperCase())})).filter(x=>/^[^:]{2,80}: /.test(x.text)):[];
  // The must-haves that a highlight answers. A text of the imported CV or of the private chat has no link to an example
  // of the profile. There the examples that tell the same story decide.
  function meets(needs,text,id,evidence){
    if(!id)return [];
    const ids=id.split('+'), short=s=>s.replace(/MM\b/g,'M');
    const own=ids.some(k=>evidence.some(x=>x.id===k))?ids:evidence.filter(x=>retells(text,x)||sameExample({claim:short(x.claim)},{claim:short(text)})).map(x=>x.id);
    return needs.filter(n=>n.status!=='missing'&&own.some(k=>n.ids.includes(k)));
  }
  // An imported CV has the same highlights for every posting. An example is better if it answers must-haves that they do
  // not answer. It takes the place of the highlight that this posting needs least. Locked highlights stay.
  function better(j,p,d,extra=[],locks=new Set()){
    const needs=d.tailoring?.needs||[], offers=needs.length?offered(d,fresh(j,p,d,extra)):[];
    if(!offers.length)return [];
    const evidence=sources(p,extra), topics=analyse(j).items.filter(t=>t.kind!=='optional'), control=documentRules(p.rules,d).control;
    const value=rows=>[...new Set(rows.flat())].reduce((n,x)=>n+(x.status==='met'?2:1),0);
    const now=d.bullets.map((t,i)=>meets(needs,t,d.tailoring.refs[i],evidence)), without=i=>now.filter((_,n)=>n!==i);
    const fits=i=>topics.filter(t=>t.re.test(norm(d.bullets[i]))).length;
    // The PDF needs the protected figure, so its only source stays.
    const free=i=>!locks.has(i)&&(!control||[...d.bullets.filter((_,n)=>n!==i),...d.tailoring.sections.map(x=>x[1])].join(' ').includes(control));
    const at=d.bullets.map((_,i)=>i).filter(free).sort((a,b)=>value(without(b))-value(without(a))||fits(a)-fits(b)||b-a)[0];
    if(at===undefined)return [];
    const rest=without(at).flat(), names=rows=>rows.map(n=>n.label);
    return offers.map(x=>({...x,at,needs:meets(needs,x.text,x.id,evidence)})).filter(x=>value([rest,x.needs])>value(now))
      .map(x=>({...x,needs:names(x.needs.filter(n=>!now.flat().includes(n))),lost:names(now[at].filter(n=>!rest.includes(n)&&!x.needs.includes(n)))}));
  }
  function review(j,p,d,extra=[],history=[],cv=null) {
    const front=[d.intro,...d.bullets].join(' ');
    const sections=d.tailoring?.sections||p.sections;
    const full=[d.tag,front,...sections.map(x=>x[1])].join(' ');
    const profile=sources(p,extra), evidence=[...profile,...references(d)];
    const analysis=analyse(j);
    const current=coverage(j,full);
    // Compare manual edits with the current evidence, never a self-asserted approval flag.
    const original=fresh(j,p,d,extra), offers=offered(d,original);
    // A draft from an imported CV starts with the texts of that CV. An example that the app offered is no edit either.
    const start=original&&d.tailoring.layout&&cv?{...original,tag:cv.head[1],intro:cv.intro,tailoring:{sections:cv.sections},
      bullets:d.bullets.map((t,i)=>offers.some(x=>x.text===t)?t:cv.bullets[i])}:original;
    const edited=!!start&&(d.intro!==start.intro||d.tag!==start.tag||d.letter!==start.letter||JSON.stringify(d.bullets)!==JSON.stringify(start.bullets)||JSON.stringify(sections)!==JSON.stringify(start.tailoring.sections));
    const refs=d.bullets.map((claim,i)=>{
      const ref=sourceOf(d.tailoring?.refs?.[i],evidence)||evidence.find(x=>x.claim===claim);
      const generated=!!original&&original.tailoring.refs[i]===ref?.id&&original.bullets[i]===claim||offers.some(x=>x.id===ref?.id&&x.text===claim);
      const verified=!!ref&&(ref.claim===claim||generated||!!d.tailoring?.ai&&linked(claim,ref));
      const answering=meets(d.tailoring?.needs||[],claim,ref?.id,profile).map(n=>n.label);
      const matching=[...answering,...analysis.items.filter(t=>t.re.test(norm(claim))).map(t=>t.name)];
      return {id:ref?.id,name:ref?.name||'Manual text',verified,matching,answering};
    });
    const overlap=nearest(j,d,history);
    const stale=!!d.tailoring&&d.tailoring.posting!==signature(j);
    const flags=[];
    if(d.bullets.length<3)flags.push('Fewer than three supported examples. Check your project evidence before export.');
    if(d.tailoring&&d.tailoring.version!==2)flags.push('Earlier draft. Preview the updated highlights and letter before you save or download.');
    const facts=[p.intro,...p.points,...p.sections.map(x=>x[1]),...evidence.flatMap(x=>[x.claim,x.story,x.summary,x.detail,x.skill])].join('\n');
    const known=new Set(metrics(facts));
    const unknown=distinct(metrics([d.tag,front,body(j,d),...sections.map(x=>x[1])].join(' ')).filter(n=>!known.has(n)&&!p.themes.some(t=>t.tag&&metrics(t.tag+p.suffix).includes(n))));
    if(edited)flags.push('The wording differs from the current evidence draft. Verify all edits before export.');
    if(unknown.length)flags.push('Verify new figures against a source: '+unknown.join(', ')+'.');
    if(stale)flags.push('The posting changed. Review your edits or rebuild the drafts.');
    if(!d.tailoring)flags.push('Saved earlier. Rebuild to use project selection, or keep your edits.');
    if(clean(j.description).length<180)flags.push('Limited posting detail. Add the full responsibilities before using this draft.');
    if(!analysis.items.some(t=>t.action&&t.kind!=='optional'))flags.push('No clear responsibility recognised. Write the opening and proposal before applying.');
    if(!refs.some(x=>x.matching.length))flags.push('No direct skill match in the highlights. Check the original requirements.');
    if(refs.some(x=>!x.verified))flags.push('Review edited or unlinked highlights against the original evidence.');
    if(overlap.letter>=75)flags.push('Cover letter shares '+overlap.letter+'% of its phrasing with '+overlap.letterRole+'.');
    if(overlap.cv>=85)flags.push('Summary and highlights share '+overlap.cv+'% of their phrasing with '+overlap.cvRole+'.');
    // The assistant's letter has its own wording. Look for sentences that trace to the evidence. The PDF names the role in the subject line.
    const own=!!d.tailoring?.aiLetter, sentences=own?d.letter.split(/(?<=[.!?])\s+|\n\n+/):[];
    const matched=evidence.filter(x=>d.letter.includes(voice(x))||sentences.some(s=>linked(s,x)));
    const relevant=analysis.items.filter(t=>t.action&&t.kind!=='optional');
    const topics=relevant.filter(t=>t.re.test(norm(body(j,d))));
    const checks=[d.letter.includes(display(j.company))&&(own||d.letter.includes(roleName(j))),topics.length>0,matched.length>0,
      relevant.some(t=>d.letter.includes(t.action))||own&&/\bI would (?!welcome|like)/.test(d.letter)];
    const fraction=({hits,total})=>total?hits/total:null;
    const dimensions=[
      ['Required skills',fraction(current.required),30],
      ['Core CV coverage',fraction(current.core),25],
      ['Relevant highlights',refs.filter(x=>x.verified&&x.matching.length).length/Math.max(1,refs.length),15],
      ['Letter specificity',checks.filter(Boolean).length/4,15],
      ['Linked highlights',refs.filter(x=>x.verified).length/Math.max(1,refs.length),15]
    ].filter(x=>x[1]!=null);
    const score=current.core.total?Math.round(100*dimensions.reduce((n,x)=>n+x[1]*x[2],0)/dimensions.reduce((n,x)=>n+x[2],0)):null;
    // Where the draft answers each must-have of the AI reading. The letter names it or tells its example.
    const needs=(d.tailoring?.needs||[]).map(n=>({...n,where:n.status==='missing'?[]:[...refs.flatMap((r,i)=>r.answering.includes(n.label)?['Highlight '+(i+1)]:[]),
      ...(wanted(n.label)&&d.letter.includes(wanted(n.label))||matched.some(x=>n.ids.includes(x.id))?['Letter']:[]),...(n.ids.length?[]:['Rest of the CV'])]}));
    return {score,dimensions,refs,overlap,flags,unknown,stale,edited,needs,matched:matched.map(x=>x.name),...current};
  }
  // Only text already present in this private installation. No URLs, images or remote lookups.
  function portfolio(p,builds,details,extra,pack,tours=new Map()){
    const rows=[];
    function add(id,group,name,claim,tags=[],unit=id){
      if(typeof claim!=='string'||!claim.trim())return;
      rows.push({id,group,name,claim:claim.trim().replace(/\s*—\s*/g,", "),unit,tags});
    }
    const cv=pack?.cv;
    if(cv){
      add('master-intro','CV','Executive summary',cv.intro);
      cv.bullets.forEach((v,i)=>add('master-'+i,'CV','Highlight '+(i+1),v));
      let label='Experience';
      cv.sections.forEach(([k,v],i)=>{
        if(['role','firm','section'].includes(k))label=v;
        if(k!=='page')add('master-row-'+i,'CV',label,v,[k]);
      });
    }
    for(const [group,list] of [['GitHub',builds],['Career',p.cases||[]]]){
      list.forEach((x,i)=>{
        const id='local-'+group+'-'+(x.id||i), info=group==='Career'?details[x.id]:null;
        const tour=group==='GitHub'?tours.get(String(x.repo).toLowerCase()):null;
        // A demo screen may show fictional results. Match on its vocabulary only.
        const context=tour?[tour.summary,tour.field,...(tour.screens||[]).flat(),...(tour.flow||[]).flat(Infinity)]:[];
        const name=info?.title||x.name, tags=[...(x.tags||[]),x.role,x.group,x.repo,info?.field,...context,...(info?.tags||[])];
        const description=[x.process,x.result].filter(Boolean).map(sentence).join(' ');
        const text=[info?.summary,info?.part].filter(Boolean).map(sentence).join(' ');
        const descriptions=[info?.screens,info?.flow].filter(Array.isArray).flat().map(item=>
          typeof item==='string'?item:Array.isArray(item)?item.slice(0,3).join(' '):[item?.title,item?.description,item?.text,item?.caption].filter(Boolean).join(' '));
        distinct([description,x.claim,text,...descriptions]).forEach((v,k)=>add(id+'-'+k,group,name,v,tags,id));
      });
    }
    (extra||[]).forEach((x,i)=>distinct([x.claim,x.story,x.detail,x.summary]).forEach((v,k)=>
      add('local-proof-'+i+'-'+k,'Evidence',x.name,v,x.tags,'proof-'+i)));
    (pack?.studies||[]).forEach((x,i)=>x.passages.forEach((v,k)=>
      add('local-case-'+i+'-'+k,'Study',x.title,v,[x.source],'case-'+i)));
    return rows;
  }
  function suggest(rows,query,j){
    const q=norm(query), terms=s=>new Set(norm(s).split(' ').filter(t=>t.length>=2&&
      !/^(my|me|an|in|to|on|is|it|at|as|by|of|or|and|for|from|with|the|this|that|about|give|bring|show|use|find|please|can|you|what|which|your|more|focus|add|some|only|best|top|strongest|highlights?|cover|letters?|draft|portfolio|projects?|examples?|jobs?|roles?|posting|matches?|relevant|studies|case|github|career|cv|evidence|experience|sources?)$/.test(t)));
    const wanted=terms(q), posting=terms(j.title+' '+j.description);
    const group=/\bgithub\b/.test(q)?'GitHub':/\b(case stud(y|ies)|phase 1[ab])\b/.test(q)?'Study':
      /\bcareer projects?\b/.test(q)?'Career':/\b(from (my )?cv|master cv)\b/.test(q)?'CV':'';
    const aliases=[['ai','automation','llm','agentic','rag','artificial intelligence'],['cx','customer service','customer experience','support'],
      ['leadership','stakeholders','strategy','governance','team'],['savings','impact','cost','efficiency'],['lean','dmaic','six sigma','process excellence']];
    const related=aliases.filter(a=>a.some(x=>(' '+q+' ').includes(' '+x+' '))).flat();
    const ranked=[];
    for(const row of rows){
      if(group&&row.group!==group||row.claim.length<28||row.claim.length>520)continue;
      if(row.group==='CV'&&['firm','role','section','foot'].includes(row.tags[0]))continue;
      if(/^(year|level|pillar|evidence|awards)\s*·|\bL[4-7]\b|fully compliant|\$8B\b/i.test(row.claim))continue;
      const title=norm(row.name), words=terms([title,row.claim,...row.tags].join(' '));
      const hits=[...wanted].filter(t=>words.has(t)||title.includes(t)&&t.length>3);
      const near=related.filter(t=>words.has(t)||norm(row.claim).includes(t)&&t.includes(' '));
      if(wanted.size&&!hits.length&&!near.length)continue;
      const fit=[...words].filter(t=>posting.has(t)).length;
      if(!wanted.size&&!group&&!fit)continue;
      const proof=/\b(I |we |led |designed |delivered |built |achieved |reduced |improved |implemented )/i.test(row.claim);
      const score=(proof?8:0)+(row.group==='CV'&&row.tags.includes('skill')?-10:0)+hits.length*20+hits.filter(t=>title.includes(t)).length*8+near.length*2+Math.min(8,fit)+
        (row.group==='CV'?4:0)+(/\d/.test(row.claim)?3:0)+(row.claim.length>=80&&row.claim.length<=330?3:0);
      ranked.push({...row,score});
    }
    const result=[];
    for(const row of ranked.sort((a,b)=>b.score-a.score)){
      if(!result.some(r=>r.unit===row.unit||r.claim===row.claim))result.push(row);
      if(result.length===5)break;
    }
    return result;
  }
  return {voice,sameExample,portfolio,suggest,better,setLibrary,references,documentRules,create,analyse,answers,review,coverage,similarity,body,sources,pack,signature,display,roleName,norm,sourceText,sourceOf,missing,linked,skillRows,closest};
})();
if(typeof module!=='undefined')module.exports=Tailoring;
