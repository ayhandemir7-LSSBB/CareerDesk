"""Public vacancies. Network destinations are fixed, never taken from posting URLs."""
from concurrent.futures import ThreadPoolExecutor, wait, FIRST_COMPLETED
from datetime import datetime, timezone
import hashlib
import json
import re
import time
import unicodedata
from urllib.parse import urlsplit, parse_qs, urljoin
from urllib.robotparser import RobotFileParser

import requests
from io import BytesIO
from backend.jobs import plain, BOARD
from backend import screening, providers, german_boards, requirements, career_sources, targeting

# Only the adapter needs to know a company's board identifier.
BOARDS = {
    'N26':('Greenhouse','n26'), 'SumUp':('Greenhouse','sumup'), 'Wolt':('Greenhouse','wolt'),
    'GetYourGuide':('Ashby','getyourguide'), 'HelloFresh':('Greenhouse','hellofresh'),
    'Zalando':('Employer','zalando'), 'Flix':('Employer','flix'),
    'Adyen':('Greenhouse','adyen'), 'Celonis':('Greenhouse','celonis'),
    'Via':('Greenhouse','via'), 'Project A':('Greenhouse','project_a_ventures_management_gmbh'),
    'Flaconi':('Greenhouse','flaconi'), 'Raisin':('Greenhouse','raisin'),
    'JetBrains':('Greenhouse','jetbrains'), 'AUTO1 Group':('Greenhouse','auto1group'),
    'n8n':('Ashby','n8n'), 'Qonto':('Ashby','qonto'), 'DeepL':('Ashby','DeepL'),
    'Doctolib':('Ashby','doctolib'), 'Langdock':('Ashby','langdock'), 'bunch':('Ashby','bunch'),
    'Almedia':('Ashby','almedia'), 'Taktile':('Ashby','taktile'), 'Peec AI':('Ashby','Peec'),
    'Oviva':('Ashby','oviva'), 'Lovable':('Ashby','lovable'), 'Mistral AI':('Ashby','mistral.ai'),
    'JustWatch':('Lever','justwatch'), 'CarOnSale':('Greenhouse','caronsale'), 'Malt':('Lever','malt'),
    'Delivery Hero':('SmartRecruiters','DeliveryHero'), 'Flink':('SmartRecruiters','Flink3'),
    'Vattenfall':('SmartRecruiters','Vattenfall'), 'SIXT':('SmartRecruiters','SIXT'),
    'Capgemini Invent':('Greenhouse','capgeminideutschlandgmbh'),
    'lemon.markets':('Ashby','lemon-markets'), 'Moss':('Ashby','moss'),
    'Airwallex':('Ashby','Airwallex'), 'voize':('Ashby','voize'),
    'DKB Code Factory':('Greenhouse','dkbcodefactory'),
    'Enpal':('Ashby','enpal'), 'Bosch':('SmartRecruiters','BoschGroup'),
}
BOARDS.update(providers.CATALOG)
BOARDS.update(career_sources.EMPLOYERS)
REGIONAL = ('Arbeitnow', 'Berlin Startup Jobs', 'Remotive', *providers.optional_sources(), *career_sources.BOARDS)
FOCUS = {
    'Process excellence':r'process(?:es)?|business excellence|prozess\w*',
    'Operational excellence':r'(?:operational|operations|ops) excellence|operationalexcellence|op ex|opex|operative exzellenz|operationale exzellenz|betriebliche exzellenz|excellence (?:manager\w*|lead|specialist)',
    'Continuous improvement':r'continuous (?:process )?improvement\w*|continual improvement|kontinuierlich\w* verbesser\w*|verbesserungsprozess\w*|kaizen|kvp|ci (?:manager|lead|specialist)',
    'Lean Six Sigma':r'lean (?:six|6) sigma|six sigma|6 sigma|sixsigma|lean ?management|lean (?:lead|coach|manager|consultant|expert|transformation|excellence|manufacturing)|lss(?:bb|gb|mbb)?|(?:black|green) belt|leanmanager\w*',
    'AI transformation':r'ai|evals|genai|generative ai|artificial intelligence|ki|kunstliche intelligenz|agentic|automation|automatisierung\w*|n8n|deployment (?:strategists?|lead)',
    'Strategy & operations':r'operations?|ops|s o|business strategy|strategy execution|strategic (?:initiatives|planning|projects)|business planning|business steering|geschaftsprozess\w*|betriebsleiter\w*',
    'Customer experience':r'customer (?:experience|excellence|support|care|journey|service|operations)|cx|service (?:quality|delivery|excellence)|contact cent(?:er|re)|partner support|kundenservice\w*|kundenerlebnis\w*',
    'Transformation & change':r'transformation\w*|change (?:management|manager|lead)|organisational effectiveness|digitalisierung\w*|digitali[sz]ation|operating model',
    'Program management':r'program(?:me)?s?|programmmanagement|programmleiter\w*|portfolio management|pmo|project lead|projektleiter\w*',
    'Quality & risk':r'quality (?:manager|management|lead|assurance|control|operations|excellence)|supplier quality|qualitats\w*|trust (?:and )?safety|risk operations|internal controls'
}
TITLES = {'Lead':r'lead|leader|leitung|leiter\w*|teamlead','Manager':r'\w*manager\w*|management',
          'Head of':r'head|bereichsleiter\w*','Consultant':r'consult\w*|berater\w*|beratung\w*|adviso\w*',
          'Principal':r'principal','Product owner':r'product owner|product manager|produktmanager\w*',
          'Senior':r'senior|sr|expert\w*'}
PLACES = ['Berlin area','Germany','Remote in Europe','DACH']
SPECIAL = ('Operational excellence','Continuous improvement','Lean Six Sigma')
DEFAULT = {'focus':[name for name in FOCUS if name!='Quality & risk'], 'titles':[], 'companies':[], 'keywords':'',
           'places':['Berlin area','Remote in Europe'],'excludeJunior':True}
# An improvement engineer does Lean work, so "Opex Engineer" stays in.
AI_TRACK = r'\b(?:developer|entwickler\w*|(?<!lean )(?<!opex )(?<!excellence )(?<!improvement )engineer|scientist|architect|designer|sales representative|account executive|recruiter|internship)\b'
JUNIOR = r'\b(?:junior|jr|trainee|student\w*|werkstudent\w*|interns?|internship|ausbildung\w*|praktik\w*|apprentice\w*)\b'
DE = r'\b(?:de|germany|deutschland|hamburg|munich|munchen|cologne|koln|frankfurt|leipzig|stuttgart|dusseldorf|hannover|bremen|dortmund|dresden|bonn|nurnberg|nuremberg|karlsruhe|mannheim|essen|augsburg|munster|bavaria|sachsen|hessen|baden wurttemberg|bayern|nrw|dach)\b'
BERLIN = r'\b(?:berlin|potsdam|oranienburg|brandenburg|grunheide|schonefeld|teltow|kleinmachnow)\b'
EU = r'\b(?:eu|europe|europa|european union|emea|worldwide|anywhere|global|european economic area|eea)\b'

def norm(s):
    s=unicodedata.normalize('NFKD',str(s or '').casefold())
    s=''.join(c for c in s if not unicodedata.combining(c))
    return ' '.join(re.findall(r'[a-z0-9]+',s))

def options(raw):
    if not isinstance(raw,dict): raise ValueError('Check your search filters.')
    out={}
    for key,allowed in [('focus', FOCUS), ('places', PLACES), ('titles', TITLES), ('companies', BOARDS)]:
        values=raw.get(key,DEFAULT[key])
        if not isinstance(values,list) or any(v not in allowed for v in values):
            raise ValueError('Refresh and choose from the available filters.')
        out[key]=list(dict.fromkeys(values))
    out['keywords']=str(raw.get('keywords','')).strip()[:180]
    out['excludeJunior']=bool(raw.get('excludeJunior',True))
    if not out['places']: raise ValueError('Choose a location.')
    return out

def safe(url):
    try:
        u=urlsplit(url)
        return bool(u.scheme=='https' and u.hostname and not u.username and not u.password and not re.search(r'[\s\\]',url))
    except (TypeError,ValueError,AttributeError): return False

LEGAL = r'\b(?:g?gmbh|mbh|se|ag|kg|kgaa|ug|ohg|co|e v|eg|inc|llc|plc|ltd|limited|bv|nv|sarl|sas|wpg|group|gruppe|deutschland|germany|dach|(?:korperschaft|anstalt|stiftung) des offentlichen rechts)\b'

def company_name(name):
    """Sample, Sample SE and Sample (Berlin) are one employer. Some sources add a time stamp."""
    name=norm(re.sub(r'_\d{4}-\d\d-\d\d.*','',str(name or '')).split(' (')[0]).replace('pricewaterhousecoopers','pwc')
    short=' '.join(re.sub(LEGAL,' ',name).split())
    return re.sub(r'linkedin$','',short).strip() or name

def company_key(name):
    """For comparing: Sample Works and SampleWorks are one employer."""
    return company_name(name).replace(' ','')

def role_name(title):
    title=re.sub(r'\b(?:[mfwdx] [mfwdx] (?:[mfwdx]|div)|[mfw] [mfwdx]|all genders?|gn|gnb)\b',' ',norm(title))
    return ' '.join(re.sub(r'\b(?:in|innen)$','',title).split())

def city(location):
    location=norm(location)
    if re.search(r'\bberlin\b',location):return 'berlin'
    return '' if location in ('','not captured','unknown','tbd','remote') else location

def listing_numbers(url):
    return set(re.findall(r'[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|\d{5,}',str(url or '').lower()))

# Job boards advertise one opening again under a new number. Employers do not.
JOB_BOARDS = r'(?:^|\.)(?:arbeitsagentur|stepstone|linkedin|indeed|glassdoor|arbeitnow|berlinstartupjobs|remotive|jobicy|adzuna|xing)\.(?:de|com)$'

def role_key(j):
    return company_key(j.get('company')),role_name(j.get('title'))

def index_roles(rows):
    """Group roles by employer and title, so a large search stays quick."""
    index={}
    for row in rows:
        if all(key:=role_key(row)):index.setdefault(key,[]).append(row)
    return index

def known_role(j,index):
    """Find the same job among indexed roles, whatever its source.

    Two listings on one employer site with different numbers are separate jobs.
    Keep these rules in step with dedup() in frontend/engine.js.
    """
    for old in index.get(role_key(j),()):
        here,there=city(j.get('location')),city(old.get('location'))
        if here and there and here!=there:continue
        a,b=(str(x.get('url') or '') for x in (j,old))
        if safe(a) and safe(b) and urlsplit(a).hostname==urlsplit(b).hostname and not re.search(JOB_BOARDS,urlsplit(a).hostname):
            x,y=listing_numbers(a),listing_numbers(b)
            if x and y and not x&y:continue
        return old
    return None

def identities(j):
    company=company_name(j['company'])
    title=re.sub(r'\b([mfwdx] [mfwdx] [mfwdx]|all genders|all gender|gn|gnb)\b','',norm(j['title'])).strip()
    location = norm(j.get('location'))
    if re.search(r'\bberlin\b',location): location='berlin'
    key = 't:'+company+'|'+' '.join(title.split())+'|'+location
    keys=set()
    ref=''
    if safe(j.get('url','')):
        u=urlsplit(j['url'])
        ids=parse_qs(u.query)
        code=next((ids[x][0] for x in ('gh_jid','jobId','jobid','id','jk','currentJobId','job','pid','jl','jobListingId','vjk') if ids.get(x)),'')
        path=re.sub('/apply/?$', '', u.path).rstrip('/')
        if path or code: keys.add('u:'+u.hostname+path+'|'+code)
        workday=re.search(r'(JR-\d+)',code+' '+path,re.I)
        if workday:keys.add('jr:'+company+'|'+workday[1].lower())
        # Keep distinct requisitions in one city. Match syndications across boards
        # only when they share the job identity or the same substantive description.
        ref=code or (str(j.get('ref') or '') if j.get('ref')!='page' else path)
        if not ref and re.search(r'(?:greenhouse.io|lever.co|ashbyhq.com|smartrecruiters.com|personio.de|workdayjobs.com)$',u.hostname):
            ref=path.split('/')[-1]
        if ref: key+='|ref:'+ref
    keys.add(key)
    body=norm(j.get('description',''))
    if len(body)>300 and not ref:keys.add('copy:'+company+'|'+title+'|'+location+'|'+stable(body))
    return keys

def stable(key):
    return hashlib.sha256(key.encode()).hexdigest()[:24]

def where(loc):
    loc=norm(loc)
    if re.search(r'\b(?:usa|united states|canada|australia)\b',loc) and not re.search(r'\b(?:germany|deutschland|emea|europe)\b',loc):return set()
    local=bool(re.search(BERLIN,loc))
    de=local or bool(re.search(DE,loc))
    regions=set()
    if local: regions.add(PLACES[0])
    if de: regions.add(PLACES[1])
    if (re.search(r'\b(?:remote|homeoffice|home office|worldwide|anywhere)\b',loc)
            and (de or re.search(EU,loc) or loc=='remote')):
        regions.add(PLACES[2])
    if de or re.search(r'\b(?:austria|osterreich|switzerland|schweiz|zurich|wien|vienna|basel|ch|at)\b',loc):
        regions.add(PLACES[3])
    return regions

def match(j, filters, *, extra=None, pending_location=False):
    if not j.get('company') or not j.get('title') or not safe(j.get('url')): return
    regions=where(j['location'])
    if filters['companies'] and not any(norm(c)==norm(j['company']) or norm(j['company']).startswith(norm(c)+' ') for c in filters['companies']): return
    title=norm(j['title'])
    if filters['excludeJunior'] and below_target(title): return
    if filters['titles'] and not any(re.search(r'\b(?:'+TITLES[k]+r')\b',title) for k in filters['titles']): return
    phrases=[norm(x) for x in filters['keywords'].split(',') if norm(x)]
    text=title+' '+norm(j['company'])
    if phrases and not any(' '+k+' ' in ' '+text+' ' for k in phrases): return
    if not pending_location and not regions.intersection(filters['places']) and not (j.get('snippet') and not j['location']):
        # A board can tag the office city even for a remote or location-flexible job.
        if not (PLACES[0] in filters['places'] or PLACES[2] in filters['places']):return
        evidence=(j.get('location') or '')+' '+(j.get('description') or '')
        if not re.search(r'remot|prefer|relocat|ideal|optional|nice.to.have|von vorteil|bevorzugt|wünschenswert|from berlin|anywhere in germany|not required|encouraged|or berlin|berlin or |in berlin|oder berlin|berlin oder',evidence,re.I):return
        if screening.location(j['location'],j.get('description') or '')[0]!='ok':return
        regions.add(PLACES[2])
    tags=[k for k in filters['focus'] if re.search(r'\b(?:'+FOCUS[k]+r')\b',title)]
    direct_special=any(k in SPECIAL for k in tags)
    # Secondary matches require explicit language in the description and a relevant job family.
    if j.get('description') and (tags or re.search(r'\b(?:performance|quality|transformation|business|program\w*|operati\w*|excellence|improvement|delivery|manufacturing|consult\w*|production|logistics|supply chain|lean|optim\w*|efficiency|service|betrieb\w*|produktion\w*|qualitat\w*|projekt\w*)\b',title)):
        body=norm(j['description'][:18000])
        tags.extend(k for k in SPECIAL if k in filters['focus'] and k not in tags and
                    re.search(r'\b(?:'+FOCUS[k]+r')\b',body) and not
                    (k=='Operational excellence' and 'capex' in body and 'operational excellence' not in body))
    if not tags and extra:tags.append(extra)
    if not tags and filters['focus']: return
    profile=bool(filters['focus']) and not phrases
    off_track=re.search(r'\b(software engineering|machine learning engineer|sales manager|growth marketing|marketing manager|online marketing|ad ops|programmatic operations|account manager|geo ai search|front end|back end)\b',title)
    if profile and (re.search(AI_TRACK,title) or off_track):return
    senior=bool(re.search(r'\b(?:sr|senior|manager|head|lead|principal|expert|consultant|owner|leiter\w*)\b',title))
    # Equally reward a direct AI-delivery or process-excellence remit, independent of employer.
    direct=requirements.ai_manager(title) or re.search(r'\b(?:(?:ai|ki|genai|automation) (?:adoption|integration|enablement|consult\w*|operations|governance|lead|strategy|transform\w*|program\w*|product|implement\w*|solutions)|(?:process|operation\w*|business|service) (?:excellence|improvement|optim\w*|transform\w*)|process (?:manager|design|management)|ai automation|operations ai|continuous improvement|prozess\w*|lean six sigma)\b',title)
    related=re.search(r'\b(?:strategy (?:and )?operations|operations (?:and )?strategy|strategic operations|business operations|customer (?:experience|care|operations)|product operations|strategic initiatives|transformation|change management|project and process)\b',title)
    evidence=sum(bool(re.search(p,j.get('description',''),re.I)) for p in (
        r'lean six sigma|continuous improvement|process (?:improvement|excellence|optimi)|operational excellence',
        r'ai (?:adoption|transformation|solution|enablement|integration)|workflow automation|n8n|generative ai',
        r'customer (?:service|experience|operations|support)|contact cent(?:er|re)',
        r'change management|operating model|root cause|cross.functional|transformation program'))
    score=5*int(PLACES[0] in regions)+4*int(senior)+10*int(bool(direct) or direct_special)+3*int(any(k in SPECIAL for k in tags) and not direct_special)+6*int(bool(related))+min(len(tags),3)+evidence
    if re.search(r'\b(?:director|vice president|assistant|associate|coordinator|representative|agent)\b',title):score-=4
    if re.search(r'\b(?:sales|revenue|marketing|finance|tax|people|hr|legal|ta|counsel|investments|accounting|trading|auditor|payroll|security|recruiting|talent acquisition|seo|banking)\b',title):score-=9
    # Workplace policy is applied once, after enrichment, by rate() and tier().
    return dict(j,tags=tags,rank=score)

def candidate(job, filters, source, *, final=False):
    """Keep earlier matches intact. New discoveries must meet the selected filters too."""
    old = match(job, filters)
    if old and source not in career_sources.NEW:
        return old
    title = norm(job['title'])
    extra = targeting.extra_focus(title, filters['focus'])
    pending = not final and bool(job.get('ref')) and not complete(job)
    missing_place = pending and source in ('Teleperformance', 'HV Capital Jobs') and not job['location']
    if not old and not (extra or missing_place):
        return None
    item = old or match(job, filters, extra=extra, pending_location=missing_place)
    if not item:
        return None
    if not filters['keywords'] and filters['focus'] and not targeting.relevant(
            title, norm(job.get('description', '')[:18000]), item['tags'], pending):
        return None
    return dict(item, _additional=True)


def date(value):
    if isinstance(value,(int,float)):
        return datetime.fromtimestamp(value/1000 if value>1e11 else value,timezone.utc).date().isoformat()
    return str(value or '')[:10] if re.match(r'^\d{4}-\d{2}-\d{2}',str(value)) else ''

def row(company, title, loc, url, source, description='', published='', **extra):
    return dict(company=str(company or '')[:150],title=str(title or '')[:250],location=str(loc or '')[:350],
                url=url or '',source=source,description=plain(description)[:25000],published=date(published),**extra)

def download(url,limit=16000000,**query):
    with requests.get(url, params=query, timeout=(8,12), allow_redirects=False, stream=True,
                      headers={'User-Agent':'CareerDesk/1.0 (personal job search)'}) as r:
        if r.status_code!=200: raise ValueError('Source unavailable')
        buf=BytesIO()
        for part in r.iter_content(65536):
            buf.write(part)
            if buf.tell()>limit: raise ValueError('Feed too large')
        return buf.getvalue()

def get(url,**kwargs): return json.loads(download(url,**kwargs))

GH='https://boards-api.greenhouse.io/v1/boards/'
ASH='https://api.ashbyhq.com/posting-api/job-board/'
LEV='https://api.lever.co/v0/postings/'
SMART='https://api.smartrecruiters.com/v1/companies/'

def smart_job(company,slug,j):
    loc=j.get('location') or {}
    location=', '.join(filter(None,[loc.get('city'),loc.get('region'),loc.get('country'),'Remote' if loc.get('remote') else '']))
    number=str(j['id'])
    if not re.fullmatch(r'[\w-]{1,60}',number):raise ValueError('Invalid posting number')
    parts=j.get('jobAd',{}).get('sections',{})
    desc='\n'.join((v or {}).get('text','') or '' for v in parts.values())
    return row(company,j.get('name'),location,j.get('postingUrl') or 'https://jobs.smartrecruiters.com/'+slug+'/'+number,
               'SmartRecruiters',desc,j.get('releasedDate'),ref=number)

def careers(company):
    site='https://jobs.zalando.com/' if company=='Zalando' else 'https://flix.careers/'
    rules=RobotFileParser()
    rules.parse(download(site+'robots.txt',300000).decode('utf-8','replace').splitlines())
    pages=['en/jobs?location=Berlin&page='+str(i) for i in range(1,6)] if company=='Zalando' else ['jobs/']
    used=set()
    for path in pages:
        if not rules.can_fetch('CareerDesk',site+path):break
        with providers.parsed_page(download(site+path,5000000)) as html:
            before=len(used)
            for anchor in html.select('a[href]'):
                url=urljoin(site,anchor['href'])
                if url in used or not url.startswith(site):continue
                bits=list(anchor.stripped_strings)
                if not bits:continue
                if company=='Zalando':
                    if not re.match(r'^/en/jobs/\d+',urlsplit(url).path):continue
                    loc='Berlin'
                else:
                    if '/job/?jobid=' not in url:continue
                    loc=', '.join(bits[1:-1] or bits[1:])
                    if not loc:continue
                used.add(url)
                yield row(company,bits[0],loc,url,'Employer site',ref='page')
        if len(used)==before:break
    if not used:raise ValueError('No readable postings')

def employer(company,provider,slug):
    if provider in providers.TYPES:
        yield from providers.listings(company,provider,slug)
        return
    if slug!='mistral.ai' and not BOARD.fullmatch(slug):raise ValueError('Invalid company')
    if provider=='Employer':
        yield from careers(company)
    elif provider=='Greenhouse':
        data=get(GH+slug+'/jobs')['jobs']
        for j in data:
            yield row(company,j['title'],(j.get('location') or {}).get('name'),j.get('absolute_url'),provider,
                      updated=date(j.get('updated_at')),ref=str(j['id']))
    elif provider=='Ashby':
        for j in get(ASH+slug)['jobs']:
            if j.get('isListed') is False:continue
            loc=[j.get('location'),*[(s or {}).get('location') for s in j.get('secondaryLocations') or []]]
            if j.get('isRemote') or j.get('workplaceType')=='Remote':loc.append('Remote')
            yield row(company,j.get('title'),', '.join(dict.fromkeys(filter(None,loc))),j.get('jobUrl'),provider,
                      j.get('descriptionPlain') or j.get('descriptionHtml'),j.get('publishedAt'))
    elif provider=='Lever':
        for offset in range(0,1000,100):
            chunk=get(LEV+slug+'?mode=json&limit=100',skip=offset)
            for j in chunk:
                c=j.get('categories') or {}
                loc=', '.join(filter(None,(c.get('location'),j.get('country'),j.get('workplaceType'))))
                desc='\n'.join(filter(None,[j.get('descriptionPlain'),*[x.get('content') for x in j.get('lists',[])],j.get('additionalPlain')]))
                yield row(company,j.get('text'),loc,j.get('hostedUrl'),provider,desc,j.get('createdAt'))
            if len(chunk)<100: break
    elif provider=='SmartRecruiters':
        for offset in range(0,1000,100):
            data=get(SMART+slug+'/postings?country=de&limit=100',offset=offset)
            for j in data['content']:yield smart_job(company,slug,j)
            if not data['content'] or offset+len(data['content'])>=int(data.get('totalFound',0)):break

def details(j):
    if j['ref']=='page':
        data=providers.public_page(j['url'])
        return dict(j, description=data['description'], location=data['location'] or j['location'])
    provider,slug=BOARDS[j['company']]
    ref=j['ref']
    if not re.fullmatch(r'[\w-]{1,60}',ref):return j
    if provider=='Greenhouse' and ref.isdigit():
        data=get(GH+slug+'/jobs/'+ref)
        return dict(j,description=plain(data.get('content'))[:25000])
    if provider=='SmartRecruiters':
        data=get(SMART+slug+'/postings/'+ref)
        return dict(j,description=smart_job(j['company'],slug,data)['description'])
    return j

def berlin_jobs():
    site='https://berlinstartupjobs.com/'
    rules=RobotFileParser()
    rules.parse(download(site+'robots.txt',300000).decode('utf-8','replace').splitlines())
    for path in ('operations/','product-management/','skill-areas/business-development/'):
        if not rules.can_fetch('CareerDesk',site+path):continue
        with providers.parsed_page(download(site+path,2500000)) as soup:
            for anchor in soup.select('h4 a[href]'):
                link=urljoin(site,anchor['href'])
                card=anchor.find_parent('li') or anchor.find_parent('article')
                if not card or not link.startswith(site):continue
                org=card.select_one('a[href*="/companies/"], a[href*="/company/"], a[class*="company"]')
                if org:yield row(org.get_text(strip=True),anchor.get_text(' ',strip=True),'Berlin',link,'Berlin Startup Jobs',ref='page')

def feed(source):
    if source in career_sources.SITES:
        yield from career_sources.listings(source)
    elif source in providers.optional_sources():
        yield from providers.additional(source)
    elif source=='Arbeitnow':
        for pg in range(1,7):
            data=get('https://www.arbeitnow.com/api/job-board-api',page=pg)
            for j in data['data']:
                loc=(j.get('location') or '')+(' · Remote' if j.get('remote') else '')
                yield row(j.get('company_name'),j.get('title'),loc,j.get('url'),source,j.get('description'),j.get('created_at'))
            if not data.get('links',{}).get('next'):break
    elif source=='Remotive':
        for j in get('https://remotive.com/api/remote-jobs',limit=32000000)['jobs']:
            loc=(j.get('candidate_required_location') or 'Worldwide')+' · Remote'
            if where(loc):
                yield row(j.get('company_name'),j.get('title'),loc,j.get('url'),source,j.get('description'),j.get('publication_date'))
    elif source=='Berlin Startup Jobs':
        yield from berlin_jobs()
    else:yield from employer(source,*BOARDS[source])

# Cache jobs on the private disk, including during deployment restarts. A scan
# retains only matching rows in memory and never treats a failed feed as empty.
import gzip
import os
import tempfile

def replace(path,raw):
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as t:
        t.write(raw)
        t.flush()
        os.fsync(t.fileno())
    os.replace(t.name,path)

def compressed_rows(rows):
    # Still a JSON array for previous releases and StepStone's earlier().
    # Separating groups lets us decode only a small part of a large feed at once.
    with BytesIO() as raw:
        with gzip.GzipFile(fileobj=raw, mode='wb', compresslevel=2) as stream:
            stream.write(b'[\n')
            for start in range(0,len(rows),32):
                if start:
                    stream.write(b',\n')
                group=json.dumps(rows[start:start+32],ensure_ascii=False)
                stream.write(group[1:-1].encode())
            stream.write(b']')
        return raw.getvalue()

def read_rows(file):
    with gzip.open(file,'rb') as stream:
        first=stream.readline()
        if first!=b'[\n':
            return json.loads(first+stream.read())  # Earlier single-line entries.
        rows=[]
        for line in stream:
            if line.endswith(b',\n'):
                rows.extend(json.loads(b'['+line[:-2]+b']'))
            elif line.endswith(b']') and not stream.read(1):
                if rows and line==b']':
                    break
                rows.extend(json.loads(b'['+line))
                return rows
            else:
                break
        raise ValueError('Incomplete source cache')

def cache_rows(path,source,now):
    ttl={'Remotive': 21600,'Berlin Startup Jobs': 7200,'Arbeitnow': 3600,**german_boards.cache_seconds()}.get(source,1200)
    file=path/(stable(source+str(BOARDS[source]) if source in BOARDS else source)+'.gz')
    if file.exists() and now-file.stat().st_mtime<ttl:
        try:return read_rows(file),True,False
        except (ValueError,OSError,EOFError):pass
    rows=[]
    partial=False
    for attempt in range(2):
        try:
            for j in feed(source):
                if j['title'] and j['company'] and safe(j.get('url')): rows.append(j)
            break
        except Exception as exc:
            if not rows and not attempt and isinstance(exc,(requests.Timeout,requests.ConnectionError)):
                time.sleep(.5)
                continue
            if not rows: raise
            partial=True
            break
    if not rows and source in career_sources.SITES:raise ValueError('Unreadable career index')
    if not rows and source in REGIONAL and source != 'Forwarded alerts':raise ValueError('Feed returned no usable listings')
    if source==german_boards.STEPSTONE:rows+=german_boards.earlier(file,rows)
    if not partial and source!='Forwarded alerts':
        replace(file,compressed_rows(rows))
    return rows,False,partial

def completed(pool, task, items, window):
    """Refill a small window as tasks finish, without waiting for a slow batch."""
    items=iter(items)
    pending=set()
    while True:
        while len(pending)<window:
            try:
                item=next(items)
            except StopIteration:
                break
            pending.add(pool.submit(task,item))
        if not pending:
            return
        done,pending=wait(pending,return_when=FIRST_COMPLETED)
        while done:
            yield done.pop().result()

def run(path,filters,saved,progress=lambda done,total:None,phase=lambda name:None):
    cache=path/'sources'
    if cache.exists():
        for item in cache.iterdir():
            if item.suffix in {'.txt','.gz'} and item.stat().st_mtime<time.time()-7*86400:item.unlink(missing_ok=True)
    selected=(filters['companies'] or list(BOARDS))+list(REGIONAL)
    checked=0
    sources={}
    matches=[]
    def collect(source):
        # A failed Future would retain its traceback, including the response.
        try:
            return fetch(source)
        except Exception:
            return dict(name=source,via=BOARDS.get(source,('Job board',))[0],status='failed',count=0,hits=0), []

    def fetch(source):
        rows,reused,partial=cache_rows(cache,source,time.time())
        filtered=[dict(r,originSource=source) for j in rows if (r:=candidate(j,filters,source))]
        return dict(name=source,via=BOARDS.get(source,('Job board',))[0],count=len(rows),hits=len(filtered),
                    status='partial' if partial else 'cached' if reused else 'ok'),filtered
    progress(0,len(selected))
    with ThreadPoolExecutor(max_workers=4) as pool:
        for meta,found in completed(pool,collect,selected,8):
            checked+=meta['count']
            matches.extend(found)
            sources[meta['name']]=meta
            progress(len(sources),len(selected))
    unique=sorted(matches,key=lambda j:(-j['rank'],j['url']))
    phase('details')
    # Only request details from trusted employer endpoints and only for matches.
    def enrich(j):
        if not j.get('ref') or len(j.get('description','').strip())>=180:return
        if j['originSource'] in career_sources.SITES:
            try:
                fields = career_sources.cached_detail(cache, j)
                if j.get('fromSitemap') and all(fields.get(k) for k in ('company', 'location', 'title')):
                    j.pop('fromSitemap')
                j.update(fields)
            except Exception:
                pass  # The final filter rejects unconfirmed scope or location.
            return
        file=cache/(stable(j['url']+j.get('updated',''))+'.txt')
        try:
            if file.exists() and time.time()-file.stat().st_mtime<86400:
                j['description']=file.read_text()
            else:
                for attempt in range(2):
                    try:
                        j.update(details(j))
                        break
                    except (requests.Timeout,requests.ConnectionError):
                        if attempt: raise
                        time.sleep(.25)
                if j.get('description'):replace(file,j['description'].encode())
            j.update(match(j,filters) or {})
        except Exception:pass  # Keep a usable source link even if details failed.
    with ThreadPoolExecutor(max_workers=3) as pool:
        for _ in completed(pool,enrich,(j for j in unique if j.get('ref')),6):
            pass
    # Protect existing StepStone detail quotas and saved readings from additional leads.
    additions = []
    original = []
    for job in matches:
        if job.pop('_additional', False):
            item = None if job.get('fromSitemap') else candidate(job, filters, job['originSource'], final=True)
            if item:
                item.pop('_additional', None)
                additions.append(item)
            else:
                sources[job['originSource']]['hits'] -= 1
        else:
            original.append(job)
    matches = original
    from .alerts import find_copy
    copies=[{'jobs':matches}]
    for item in matches:
        if item.get('snippet'):
            copy=find_copy(item,copies)
            if copy is not item:
                item.update(copy,snippet=False)
    german_boards.complete(cache,matches,saved,lambda j:match(j,filters))
    phase('duplicates')
    seen=set().union(*(identities(j) for j in saved))
    known=index_roles(saved)
    shown={}
    unique=[]
    mirrors={}
    def order(j):
        return (not bool(j.get('description')),j['source'] in REGIONAL,-j['rank'],j['url'])

    # An additional feed must not replace the incumbent URL or its score evidence.
    matches = sorted(original, key=order) + sorted(additions, key=order)
    for position, j in enumerate(matches):
        keys=identities(j)
        duplicate=bool(seen.intersection(keys)) or bool(known_role(j,known))
        # A job feed repeats what the employer's own site already shows.
        if position >= len(original) or j['source'] in REGIONAL:
            duplicate=duplicate or bool(known_role(j,shown))
        # Prefer the employer over a syndicated copy whose text differs only
        # in boilerplate. Distinct first-party requisitions stay independent.
        body=norm(j.get('description'))
        if len(body)>500:
            place='berlin' if re.search(r'\bberlin\b',norm(j['location'])) else norm(j['location'])
            identity=(norm(j['company']),norm(j['title']),place)
            terms=set(body.split())
            if j['source'] in REGIONAL:
                for original,original_job in mirrors.get(identity,[]):
                    if (len(original & terms)/len(original | terms) >= .88 and
                            screening.assess(j)['languageState']==screening.assess(original_job)['languageState']):
                        duplicate=True
                        break
            else:
                mirrors.setdefault(identity,[]).append((terms,j))
        if not duplicate:
            unique.append(j)
            shown.setdefault(role_key(j),[]).append(j)
        seen.update(keys)
    unique.sort(key=lambda j:(j['rank'],j['published']),reverse=True)
    for m in sources.values():
        m['incomplete']=sum(len(j.get('description','').strip())<180 or bool(j.get('snippet')) for j in matches
                            if j.get('originSource')==m['name'])
    return dict(checked=checked, jobs=unique, sources=[sources[n] for n in selected],
                duplicates=len(matches)-len(unique))

# Compare advertised responsibilities with the owner's target workplace and
# evidence. The two main disciplines share a weight. Employer prestige is ignored.
TOPICS={
    'Process improvement': r'\b(?:process excellence|operational excellence|operations excellence|continuous improvement|process improvement|process optimi\w*|process management|process design|lean six sigma|six sigma|kaizen|black belt|root cause|dmaic|prozess\w*|kontinuierliche verbesserung|lean management|kvp)\b',
    'AI delivery': r'\b(?:ai adoption|ai enablement|ai strategy|ai transformation|ai solutions?|generative ai|genai|agentic|workflow automation|n8n|langgraph|rag|llms?|artificial intelligence|ki|automatisierung\w*|automation|ai)\b',
    'Strategy': r'\b(?:strategy|strategic planning|stakeholder management|stakeholder engagement|cross functional|business case|executive leadership|leadership|operating model|business operations|strategi\w*)\b',
    'Delivery': r'\b(?:program(?:me)? management|project management|change management|program manager|transformation|governance|pmo|rollout|delivery|implementation|umsetzung|projektmanagement)\b',
    'Customer operations': r'\b(?:customer experience|contact cent(?:er|re)|customer service|customer support|customer operations|service quality|customer care|cx|kundenservice|support operations|customer journey)\b',
    'Quality and controls':r'\b(?:quality management|supplier quality|compliance|quality assurance|risk management|manufacturing|quality control|cost reduction|audit|fraud|loss prevention|qualitats\w*)\b'
}

def previous(value):
    if str(value).strip().isdigit() and 0<=int(value)<=100:return int(value)

# Professions that need their own training. Shared keywords never make them a match.
# "Driver Operations" or "Doctor Experience" is work around the profession, so it stays in.
PROFESSIONS = (r'\b(?:nurse|nursing|pflege(?:fachkraft|fachfrau|fachmann|kraft|helfer\w*|dienstleit\w*)|krankenpfleger\w*|physician|doctor|arzt|arztin|'
               r'pharmacist|apotheker\w*|therapist|physiotherap\w*|psycholog\w*|chef(?! de projet)|cook|koch|kochin|catering|bartender|'
               r'accountant|buchhalter\w*|steuerberater\w*|tax (?:advisor|consultant)|lawyer|attorney|paralegal|jurist\w*|'
               r'teacher|lehrer(?:in|innen)?|driver|fahrer(?:in|innen)?|electrician|elektriker(?:in|innen)?|mechanic|mechaniker(?:in|innen)?|'
               r'elektroniker\w*|mechatroniker\w*|\w*techniker\w*|\w*monteur\w*|fachinformatiker\w*|(?:software|anwendungs|web)entwickler\w*|'
               r'welder|plumber|lagerist\w*|warehouse (?:worker|associate)|cleaner)\b'
               r'(?! (?:operations?|ops|experience|success|engagement|onboarding|support|growth|care|app|platform|services?|relations|supply|acquisition|journey|marketplace|partnerships?)\b)')
CORE = '|'.join(TOPICS[k] for k in ('Process improvement','AI delivery','Customer operations','Quality and controls')) + r'|\btransformation\b|\bchange management\b'
ANY = '|'.join(TOPICS.values())
# One clear miss stays below a recommendation, however good the rest looks.
ONE_MISSING, TWO_MISSING = dict(fit=55, win=20), dict(fit=35, win=10)
WIN_BANDS = ((45, 'High'), (30, 'Medium'), (0, 'Low'))


def win_band(value):
    return None if value is None else next(name for floor, name in WIN_BANDS if value >= floor)


def complete(j):
    return not j.get('snippet') and len(str(j.get('description') or '').strip())>=180 and j.get('source')!='Archived summary'

def rate(j, *, allow_partial=False, facts=None, rejections=0, reading=None):
    """Score one posting. Facts come from the private profile, never from this file.

    Match: does the posting describe your kind of work?
    Fit:   can you show what it asks for? A missing must-have caps the score.
           With an AI reading (backend/reading.py), half of Fit comes from there.
    Win:   how strong would the application look? It is not a probability.
    """
    title=norm(j.get('title',''))
    body=str(j.get('description') or '')
    full=complete(j)
    # Only the private tracker can request estimates from incomplete evidence.
    # Discovery, ranking and digest eligibility still require a real posting.
    estimate=full or allow_partial
    content=title+' '+norm(body[:25000])
    found={name:set(re.findall(pattern,content)) for name,pattern in TOPICS.items()}
    active=[name for name,words in found.items() if words]
    signal=sum(min(3,len(words)) for words in found.values())
    core=sum(len(found[x]) for x in ('Process improvement','AI delivery'))
    focus=[k for k,pat in FOCUS.items() if re.search(r'\b(?:'+pat+r')\b',title)]
    certified=bool(facts and 'KI-Manager (IHK)' in facts['certificates'] and requirements.ai_manager(title))
    target=certified or bool(re.search(r'\b(?:senior|sr|head|lead|principal|expert|berater\w*|consultant|leiter\w*)\b',title))
    junior=bool(below_target(title))
    profession=bool(re.search(PROFESSIONS,title))
    legacy=bool(j.get('id') and j.get('stage') and not j.get('screeningVersion'))
    wrong=profession or bool(re.search(AI_TRACK+r'|\b(?:sales manager|software engineering|account manager|product designer|recruiter)\b',title))
    stretch=bool(re.search(r'\b(?:director|vice president|chief|vp)\b',title))
    adjacent=bool(re.search(r'\b(?:finance|tax|legal|creative|marketing|sales|accounting|trading|treasury|fund|banking|security|recruiting|payroll|real estate)\b',title))
    if not legacy:
        # Operational words in an engineering or recruitment title do not
        # establish responsibility for process improvement or AI adoption.
        wrong=wrong or bool(re.search(
            r'\b(?:engineering manager|manager of engineering|head of engineering|engineering director|'
            r'fp a|talent acquisition|ta operations|recruitment|recruiting|sales development)\b',title))
        adjacent=adjacent or bool(re.search(
            r'\b(?:payroll|people operations|people service|people strategy|hr operations|custody operations|'
            r'revenue operations|revenue ops|credit risk|fund operations|outside counsel)\b',title))
    geo=where(j.get('location') or '')
    local=PLACES[0] in geo
    remote=PLACES[2] in geo
    eligibility=screening.assess(j)
    # A level of German that the CV shows is met. It stays visible on the role.
    level=re.search(r'German ([ABC][12]) required',eligibility['language'])
    if level and facts and facts.get('german','')>=level[1].lower():
        eligibility={**eligibility,'languageState':'ok','language':eligibility['language']+' · in your CV'}
    blocked='blocked' in (eligibility['languageState'],eligibility['locationState'])
    screens=[]
    checks=[]
    if eligibility['languageState']=='blocked':screens.append('German required')
    if eligibility['locationState']=='blocked':screens.append(eligibility['workplace'])
    if eligibility['languageState']=='review':checks.append(eligibility['language'])
    if eligibility['locationState'] in ('review','nearby'):checks.append(eligibility['workplace'])
    if not full and not legacy:checks.append('Full posting needed')
    if legacy and not local:checks.append('Verify work location' if not remote else 'Confirm remote eligibility')

    asked=requirements.check(body[:25000],facts,str(j.get('title') or ''))
    needs=[n for n in asked if n['status']!=requirements.UNREAD]
    bare=bool(facts and full and not needs and not blocked and not reading)  # For example a short teaser
    missing=[n for n in needs if n['status']==requirements.MISSING]
    unclear=[n for n in needs if n['status']==requirements.UNCLEAR]
    if reading:asked=reading['requirements']  # The role shows one list. The caps below stay with the written rules.
    screens+=['Missing: '+n['label'] for n in asked if n['status']==requirements.MISSING]
    checks+=['Check: '+n['label'] for n in asked if n['status']==requirements.UNCLEAR][:3]
    # A posting written in German suggests a German interview, even without a stated level.
    german=eligibility['languageState']=='unknown' and requirements.german_text(body)
    if german:checks.append('Posting is in German. Ask about the working language')
    if stretch:checks.append('Stretch seniority')
    if adjacent:checks.append('Specialist domain')
    if junior:checks.append('Below target level')
    if wrong:checks.append('Different career track')
    if bare:checks.append('No must-have could be compared. Read the posting')

    thematic=certified or bool(set(focus)&{'AI transformation','Process excellence','Operational excellence',
                               'Lean Six Sigma','Continuous improvement','Transformation & change','Customer experience'})
    feedback=max(-8,min(8,int(j.get('preferencePoints') or 0)))
    work=requirements.duties(body[:25000])
    def share(pattern,enough):
        hits=sum(bool(re.search(pattern,x)) for x in work)
        # Two keyword-heavy sentences are not a job description.
        return min(1,hits/len(work)/enough)*min(1,hits/4) if work else 0

    # Berlin, language and a full posting are entry conditions. They earn no points.
    match,parts=None,{}
    if legacy and previous(j.get('match')) is not None:match=previous(j['match'])
    elif estimate:
        parts=dict(title=30 if thematic else 18 if focus else 8 if core else 0,
                   topics=round(40*min(1,signal/12)),
                   work=round(30*share(ANY,.35)))
        match=max(0,min(100,sum(parts.values())+feedback))
        if profession:match=min(match,40)
        if eligibility['locationState']!='ok':match=min(match,69)
        if eligibility['languageState']=='blocked':match=min(match,30)
        if eligibility['locationState']=='blocked':match=min(match,20)

    weight={requirements.MET:1,requirements.UNCLEAR:.6,requirements.MISSING:0}
    proof=(sum(weight[n['status']] for n in needs)+.7)/(len(needs)+1)
    level=8 if junior else 10 if stretch else 20 if target else 15 if 'manager' in title else 8
    fit=50*proof+30*share(CORE,.4)+level-10*int(adjacent)
    if len(missing)==1:fit=min(ONE_MISSING['fit'],fit)
    if len(missing)>1:fit=min(TWO_MISSING['fit'],fit)
    halves={}
    if reading:
        rules=max(0,min(100,round(fit)))
        halves=dict(reading=dict(at=reading['at'],rules=rules,ai=reading['fit']))
        fit=(rules+reading['fit'])/2
        if reading['knock_out']:fit=min(ONE_MISSING['fit'],fit)
    if junior:fit=min(45,fit)
    if wrong:fit=min(35,fit)
    if blocked:fit=min(39,fit)
    if not full:fit=min(62,fit)
    fit=max(0,min(100,round(fit)))

    # Win starts from Fit and then looks at things Fit cannot see.
    win=.6*fit
    if any(n['status']==requirements.MET and n['kind']=='experience' and re.search(r'^\d',n['label']) for n in needs):win+=6
    if certified:win+=5
    win-=4*min(3,len(unclear))
    win-=10*int(stretch)
    win-=12*min(2,rejections)
    if german:win-=10
    if wrong or junior:win=min(15,win)
    if len(missing)==1 or reading and reading['knock_out']:win=min(ONE_MISSING['win'],win)
    if len(missing)>1:win=min(TWO_MISSING['win'],win)
    if blocked:win=min(15,win)
    if rejections:checks.append('Rejected by this employer in the last six months')
    win=max(0,min(70,round(win))) if estimate else None
    priorFit,priorWin=previous(j.get('fit')),previous(j.get('win'))
    stored=[name for name,value in [('Fit',priorFit),('Win',priorWin)] if value is not None]
    win=priorWin if priorWin is not None else win
    return dict(match=match,fit=priorFit if priorFit is not None else fit,win=win,winBand=win_band(win),recorded=stored,
                evidence=active,german=german,checks=screens+checks,requirements=asked,bare=bare,full=full,work=eligibility,parts=parts,feedback=feedback,**halves)

def below_target(title):
    if re.search(JUNIOR,title):
        return True
    # A support department can also recruit its head or transformation lead.
    if re.search(r'\b(?:head|manager|lead|leader|teamlead|principal|director|leitung|leiter\w*)\b',title):
        return False
    return bool(re.search(
        r'\b(?:customer (?:support|care|service|experience)|support|call cent(?:er|re)|contact cent(?:er|re)|kundenservice|kundensupport)'
        r'(?: \w+){0,3} (?:agent|representative|mitarbeiter\w*)\b'
        r'|\b(?:kundenservice|support|callcenter)mitarbeiter\w*\b'
        r'|\b(?:sachbearbeit\w*|\w*mitarbeiter\w*|technician|clerk|graduate program\w*)\b',title))

MIN_MATCH, MIN_FIT, MIN_WIN = 60, 65, 15
FEEDBACK = ('German required', 'Wrong location', 'Too technical', 'Too junior', 'Wrong industry', 'Excellent recommendation')


def tier(job):
    scores=job['scores']
    work=scores.get('work',{})
    if ('blocked' in (work.get('languageState'),work.get('locationState')) or
            below_target(norm(job['title'])) or job.get('feedback') in FEEDBACK[:-1]):
        return 'excluded'
    if work.get('locationState')=='nearby':
        return 'nearby'
    if not scores.get('full',scores.get('match') is not None):
        return 'incomplete'
    m=scores.get('match') or 0
    # Nothing compared means nothing proven.
    if (m>=MIN_MATCH and scores['fit']>=MIN_FIT and (scores['win'] or 0)>=MIN_WIN and not scores.get('bare') and
            work.get('languageState') in ('ok','unknown') and work.get('locationState')=='ok'):
        return 'strong'
    if m>=60 or work.get('locationState')=='review':
        return 'review'
    return 'other'


def recommend(job):
    return tier(job)=='strong'


def priority(job):
    # What you can prove comes first. Similar words alone do not.
    # A German ad that states no level comes after the roles without this doubt.
    s=job['scores']
    return (not s.get('german'),s['fit'] or 0,s['win'] or 0,s['match'] or 0,job.get('rank',0))


def preference_key(j):
    return stable(j.get('url','').split('?utm_')[0])


def this_year():
    return datetime.now().year+datetime.now().month/12

def owner_facts(profile):
    return requirements.record(profile,this_year())

REMEMBER = 183  # Days in which an earlier rejection still weighs on Win.

def rejections(jobs,today):
    """Count recent rejections by employer. The entry itself is left out later."""
    counts={}
    for j in jobs:
        day=re.match(r'\d{4}-\d{2}-\d{2}',str(j.get('date') or ''))
        if j.get('stage')=='rejected' and day and 0<=(today-datetime.fromisoformat(day[0]).date()).days<=REMEMBER:
            name=company_key(j['company'])
            counts[name]=counts.get(name,0)+1
    return counts

def rated_report(report,facts=None,history=None,reading=lambda job:None):
    results=[]
    for j in report['jobs']:
        item=dict(j,scores=rate(j,facts=facts,rejections=(history or {}).get(company_key(j['company']),0),reading=reading(j)))
        item['tier']=tier(item)
        results.append(item)
    results.sort(key=priority,reverse=True)
    return dict(report,jobs=results)
