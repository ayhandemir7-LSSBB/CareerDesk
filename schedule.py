"""One worker, one private search profile. Never writes the application board."""
import copy
from datetime import datetime
import json
import re
from threading import RLock,Thread
from time import sleep
from zoneinfo import ZoneInfo
import discovery as d

ZONE=ZoneInfo('Europe/Berlin')

def clock():
    return datetime.now(ZONE)

def eligible(prefs,last,now):
    return prefs['enabled'] and now.strftime('%H:%M')>=prefs['time'] and last!=now.date().isoformat()

def digest(report,url):
    fresh=[j for j in report['jobs'] if j['new']]
    count=len(fresh)
    title=f"Career Desk · {count} new {'match' if count==1 else 'matches'} · {report['at'][:10]}"
    part=sum(s['status'] in {'failed','partial'} for s in report['sources'])
    body=[f"Your Berlin search on {report['at']} (Berlin time)",'',
          f"{report['checked']:,} listings checked. {count} new matches. {len(report['jobs'])} matches in total.",
          f"{part} sources incomplete or unavailable." if part else 'All selected sources responded.']
    if not report['checked']:body.append('No listings could be checked. Please retry in Career Desk.')
    if not report['baseline']:body.append('First daily search. These are currently available results, not necessarily newly posted.')
    elif not count and report['checked']:body.append('No new matches since your previous daily search.')
    body+=['', 'Review the daily results',url.rstrip('/')+'/?view=find&daily=1','']
    for j in fresh[:15]:
        details=' · '.join([j['location'],j['source']]+list(j.get('tags',[]))[:2])
        body.extend([j['title']+' · '+j['company'],details,j['url'],''])
    if count>15:body.append(f'Open Career Desk to see the other {count-15} results.')
    from urllib.parse import quote
    names={'Strategy & operations':'strategy operations','Transformation & change':'transformation',
           'Program management':'program manager','Quality & risk':'quality manager'}
    f=report.get('filters') or d.DEFAULT
    words=f['keywords'].split(',')[0].strip() or (names.get(f['focus'][0],f['focus'][0]) if f['focus'] else 'operations')
    if len(f['titles'])==1:words+=' '+f['titles'][0]
    if len(f['companies'])==1:words+=' '+f['companies'][0]
    region='Berlin' if 'Berlin area' in f['places'] else 'Germany'
    body += ['', 'Search separately for '+words+' in '+region+' (outside the automatic scan)',
             'LinkedIn · https://www.linkedin.com/jobs/search/?keywords='+quote(words,safe='')+'&location='+region+'&f_TPR=r604800',
             'Stepstone · https://www.stepstone.de/jobs/'+quote('-'.join(words.lower().split()),safe='')+'/in-'+('berlin' if region=='Berlin' else 'deutschland'),
             'Glassdoor · https://www.glassdoor.de/Job/jobs.htm?sc.keyword='+quote(words,safe='')+'&locT='+('C&locId=2622109' if region=='Berlin' else 'N&locId=96')]
    return {'id':report['at'][:10],'subject':title,'body':'\n'.join(body)}

class Search:
    def __init__(self,path,board,hosted=False):
        self.path=path/'discovery'
        self.board=board
        self.hosted=hosted
        self.lock=RLock()
        self.running=None
        self.error=''
        self.data=self.read('history',dict(prefs=dict(filters=d.DEFAULT,enabled=hosted,time='08:00'),seen={},last='',manualSeen={}))
        self.reports={k:self.read(k,None) for k in ('manual','daily')}
        if not self.data.get('expandedFocus'):
            self.data['prefs']['filters']=d.options(self.data['prefs']['filters'])
            self.data['prefs']['filters']['focus']=list(dict.fromkeys([*self.data['prefs']['filters']['focus'],*d.SPECIAL]))
            if set(self.data['prefs']['filters']['focus'])==set(d.DEFAULT['focus']):
                self.data['prefs']['filters']['focus']=d.DEFAULT['focus'][:]
            self.data['expandedFocus']=True
            if (self.path/'history.json').exists():self.write('history',self.data)
    def read(self,name,default):
        file=self.path/(name+'.json')
        return json.loads(file.read_bytes()) if file.exists() else default
    def write(self,name,value):
        d.replace(self.path/(name+'.json'),json.dumps(value,ensure_ascii=False).encode())
    def change(self,filters,enabled,at):
        if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',at):raise ValueError('Choose a valid Berlin time.')
        with self.lock:
            self.data['prefs']=dict(filters=d.options(filters),enabled=bool(enabled),time=at)
            self.write('history',self.data)
    def status(self,kind='manual',full=True):
        with self.lock:
            report=self.reports[kind] or self.reports['daily'] or self.reports['manual']
            info=dict(prefs=self.data['prefs'],running=copy.copy(self.running),error=self.error,hosted=self.hosted,
                      last=self.data['last'],dailyAvailable=bool(self.reports['daily']),manualAvailable=bool(self.reports['manual']))
            if full:
                info.update(catalog=dict(focus=list(d.FOCUS),titles=list(d.TITLES),companies=sorted(d.BOARDS),
                                         places=d.PLACES,default=d.DEFAULT,boards=list(d.REGIONAL)),
                            report=report)
            return info
    def start(self,kind,filters=None,sync=False):
        with self.lock:
            if self.running:raise ValueError('A search is already running. Your results will appear here.')
            config=d.options(filters if filters is not None else self.data['prefs']['filters'])
            self.running=dict(kind=kind,done=0,total=0)
            self.error=''
        if sync:self.work(kind,config)
        else:Thread(target=self.work,args=(kind,config),daemon=True).start()
    def work(self,kind,config):
        def progress(done,total):
            with self.lock:self.running.update(done=done,total=total)
        try:
            board=self.board()
            if not board:raise ValueError('Import your board first.')
            report=d.run(self.path,config,board['jobs'],progress)
            stamp=clock().strftime('%Y-%m-%d %H:%M')
            with self.lock:
                key='seen' if kind=='daily' else 'manualSeen'
                seen=dict(self.data[key])
                baseline=bool(self.data.get(key+'Success'))
                first=self.reports.get(kind)
                if (kind=='daily' and first and not first['baseline'] and first['at'][:10]==stamp[:10]
                        and first.get('version',0)<3):
                    if not report['checked']:return
                    seen={}
                    baseline=False
                report.update(kind=kind,at=stamp,filters=config,baseline=baseline,version=3)
                for j in report['jobs']:
                    keys={d.stable(k) for k in d.identities(j)}
                    prior=[seen[k] for k in keys if k in seen]
                    j['new']=not prior
                    j['first']=min(prior) if prior else stamp[:10]
                    seen.update({k:j['first'] for k in keys})
                # Keep the entire match list, bound description payloads for low-memory devices.
                for i,j in enumerate(report['jobs']):
                    if i>=160:j['description']=''
                self.write(kind,report)
                self.reports[kind]=report
                if report['checked']:
                    self.data[key]=seen
                    self.data[key+'Success']=True
                if kind=='daily': self.data['last']=stamp[:10]
                self.write('history',self.data)
        except Exception:
            self.error='Search interrupted. Your last completed search and saved roles are safe. Please retry.'
        finally:
            with self.lock:self.running=None
    def tick(self,now):
        with self.lock:
            if self.running or not eligible(self.data['prefs'],self.data['last'],now):return
            if self.board():self.start('daily')
    def loop(self):
        # Refresh an unsent first report after a feed migration, preserving subsequent histories.
        prior=self.reports.get('daily')
        if (prior and not prior.get('baseline') and prior.get('version',0)<3 and self.data['prefs']['enabled']
                and prior['at'][:10]==clock().date().isoformat()
                and self.read('delivery',{}).get('delivered')!=prior['at'][:10]):
            self.start('daily',sync=True)
        while True:
            try:self.tick(clock())
            except Exception: self.error='The daily search could not start. Check your settings.'
            sleep(30 if not self.error else 300)
    def launch(self):
        Thread(target=self.loop,daemon=True,name='daily-search').start()
