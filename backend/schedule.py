"""One worker, one private search profile. Never writes the application board."""
import copy
from datetime import datetime
import json
import re
from threading import RLock,Thread
from time import sleep
from zoneinfo import ZoneInfo
from backend import discovery as d

ZONE=ZoneInfo('Europe/Berlin')

def clock():
    return datetime.now(ZONE)

def eligible(prefs,last,now):
    return prefs['enabled'] and now.strftime('%H:%M')>=prefs['time'] and last!=now.date().isoformat()

def digest(report,url):
    # decorate() has already scored the report with the private facts.
    if any('tier' not in j for j in report['jobs']):report=d.rated_report(report)
    # Keep translated versions and distinct requisitions in the app. In the
    # limited digest prefer one copy per employer, title and workplace.
    seen=set()
    fresh=[]
    def first(job):
        key=(*d.role_key(job),job['scores'].get('work',{}).get('workplace',job['location']))
        if key in seen:return False
        seen.add(key)
        return True
    fresh=[j for j in report['jobs'] if j['new'] and d.recommend(j) and first(j)]
    review=[j for j in report['jobs'] if j['new'] and j['tier']=='review'
            and (j['scores']['match'] or 0)>=60 and j['scores']['fit']>=60 and first(j)]
    count=len(fresh)
    title=f"Career Desk · {count} new {'match' if count==1 else 'matches'} · {report['at'][:10]}"
    part=sum(s['status'] in {'failed','partial'} for s in report['sources'])
    body=[f"Your Berlin search on {report['at']} (Berlin time)",'',
          f"{report['checked']:,} listings checked. {count} new recommendations. {len(review)} to verify.",
          f"{part} {'source' if part==1 else 'sources'} incomplete or unavailable." if part else 'All selected sources responded.']
    if not report['checked']:body.append('No listings could be checked. Please retry in Career Desk.')
    if not report['baseline']:body.append('First search includes earlier postings.')
    if not count:body.append('No new roles cleared all requirements today.')
    body+=['', 'Review the daily results',url.rstrip('/')+'/?view=find&daily=1','',
           'Strong matches require Berlin eligibility, no mandatory German, Match ≥ {}, Fit ≥ {} and Win ≥ {}. Unspecified language has no penalty.'.format(d.MIN_MATCH,d.MIN_FIT,d.MIN_WIN),
           'Scores are estimates. Win is not a probability.','']
    items=fresh[:10]+review[:min(3,10-len(fresh[:10]))]
    for j in items:
        if j is items[0] or (review and j is review[0]):
            body.append('Strong opportunities' if j['tier']=='strong' else 'Check before applying')
        scores=j['scores']
        work=scores.get('work',{})
        details=' · '.join(filter(None,[j['location'],j['source'],work.get('language'),work.get('workplace')]))
        marks='    '.join(k.title()+' '+str(scores[k])+'/100' for k in ('match','fit'))+'    Win '+str(d.win_band(scores['win']) or '–').lower()
        body.extend([j['title']+' · '+j['company'],marks,details,*scores['checks'][:1],j['url'],''])
    if count+len(review)>len(items):body.append('Open Career Desk to see the remaining results.')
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
    return {'id':report['at'][:10],'subject':title,'body':'\n'.join(body), 'html':email_html(body, items, count, report, url)}

class Search:
    def __init__(self,path,board,hosted=False):
        self.path=path/'discovery'
        self.board=board
        self.hosted=hosted
        self.reading=lambda job:None  # app.py puts the AI reading here. Without it the written rules decide alone.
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
    def decorate(self,report):
        # Apply personal feedback to the search only. Never change saved application data.
        if not report:return None
        votes=self.data.get('feedback',{})
        results=[]
        for j in report['jobs']:
            vote=votes.get(d.preference_key(j),{}).get('reason','')
            tags=set(j.get('tags',[]))
            changes=sum(1 if v['reason']=='Excellent recommendation' else -1
                        for v in votes.values() if v['reason'] not in ('Wrong location','German required')
                        and tags.intersection(v['tags']))
            item=dict(j,feedback=vote,preferencePoints=max(-8,min(8,changes*2)))
            results.append(item)
        board=self.board() or {}
        return d.rated_report(dict(report,jobs=results),d.owner_facts(board.get('profile')),
                              d.rejections(board.get('jobs',[]),clock().date()),self.reading)

    def feedback(self,kind,url,reason):
        with self.lock:
            report=self.reports.get(kind)
            job=next((j for j in (report or {}).get('jobs',[]) if j['url']==url),None)
            if not job or (reason and reason not in d.FEEDBACK):
                raise ValueError('Refresh and choose a reason from this search.')
            votes=self.data.setdefault('feedback',{})
            key=d.preference_key(job)
            if reason:votes[key]=dict(reason=reason,tags=job.get('tags',[]))
            else:votes.pop(key,None)
            self.write('history',self.data)
            return self.status(kind)

    def change(self,filters,enabled,at,email_enabled=None):
        if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',at):raise ValueError('Choose a valid Berlin time.')
        with self.lock:
            if email_enabled is None:
                email_enabled=self.data['prefs'].get('emailEnabled',True)
            if not isinstance(email_enabled,bool):raise ValueError('Choose whether to receive daily email.')
            prefs=dict(filters=d.options(filters),enabled=bool(enabled),time=at,emailEnabled=email_enabled)
            self.write('history',dict(self.data,prefs=prefs))
            self.data['prefs']=prefs
    def status(self,kind='manual',full=True):
        with self.lock:
            report=self.reports[kind] or self.reports['daily'] or self.reports['manual']
            info=dict(prefs=self.data['prefs'],running=copy.copy(self.running),error=self.error,hosted=self.hosted,
                      last=self.data['last'],dailyAvailable=bool(self.reports['daily']),manualAvailable=bool(self.reports['manual']))
            if full:
                info.update(catalog=dict(focus=list(d.FOCUS),titles=list(d.TITLES),companies=sorted(d.BOARDS),
                                         places=d.PLACES,default=d.DEFAULT,boards=list(d.REGIONAL),feedback=list(d.FEEDBACK)),
                            report=self.decorate(report))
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
            with self.lock:self.running.update(done=done,total=total,phase='sources')
        def phase(name):
            with self.lock:self.running.update(phase=name)
        try:
            board=self.board()
            if not board:raise ValueError('Import your board first.')
            report=d.run(self.path,config,board['jobs']+board.get('trash',[]),progress,phase)
            phase('results')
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
                report.update(kind=kind,at=stamp,filters=config,baseline=baseline,version=4)
                for j in report['jobs']:
                    keys={d.stable(k) for k in d.identities(j)}
                    prior=[seen[k] for k in keys if k in seen]
                    j['new']=not prior
                    j['first']=min(prior) if prior else stamp[:10]
                    seen.update({k:j['first'] for k in keys})
                # Only first-time or newly complete postings should qualify as new.
                pending=self.data.setdefault(key+'Incomplete',[])
                unfilled=set(pending)
                for j in report['jobs']:
                    code=d.stable(j['url'])
                    if len(j.get('description','').strip())<180 or j.get('snippet'):
                        unfilled.add(code)
                    elif code in unfilled:
                        j['new']=True
                        unfilled.discard(code)
                self.data[key+'Incomplete']=sorted(unfilled)[-5000:]
                for meta in report['sources']:
                    meta['unique']=sum(j['new'] and j.get('originSource')==meta['name'] for j in report['jobs'])
                if kind=='daily':
                    counts={}
                    for job in self.decorate(report)['jobs']:
                        if job['new'] and job['tier']=='strong':
                            origin=job.get('originSource')
                            counts[origin]=counts.get(origin,0)+1
                    history=self.data.setdefault('weeklySources',{})
                    today=datetime.fromisoformat(stamp[:10]).date()
                    for day in list(history):
                        if (today-datetime.fromisoformat(day).date()).days>=7:del history[day]
                    history[stamp[:10]]={m['name']:{'new':m['unique'],'strong':counts.get(m['name'],0),
                        'complete':int(m['status'] in ('ok','cached'))} for m in report['sources']}
                    for m in report['sources']:
                        days=[rows[m['name']] for rows in history.values() if m['name'] in rows]
                        m['week']={k:sum(day[k] for day in days) for k in ('new','strong','complete')}
                        m['week']['runs']=len(days)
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
        del prior  # The long-lived loop must not pin the startup report.
        while True:
            try:self.tick(clock())
            except Exception: self.error='The daily search could not start. Check your settings.'
            sleep(30 if not self.error else 300)
    def launch(self):
        Thread(target=self.loop,daemon=True,name='daily-search').start()

def email_html(body,fresh,count,report,url):
    from html import escape as esc
    def link(href,label):
        return '<a style="color:#07675c;font-weight:600" href="'+esc(href,quote=True)+'">'+esc(label)+'</a>'
    parts=['<div style="background:#f5f7f5;padding:16px;font:15px/1.5 Arial,sans-serif;color:#193537"><div style="max-width:610px;margin:auto">',
        '<div style="background:#124a43;color:white;padding:22px;border-radius:14px"><b>Career Desk &nbsp; · &nbsp; '+esc(report['at'][:10])+'</b>',
        '<h1 style="font-size:26px;margin:6px 0">'+str(count)+' new '+('match' if count==1 else 'matches')+'</h1>',
        esc(body[2])+' '+esc(body[3])+'</div><p>'+link(url.rstrip('/')+'/?view=find&daily=1','Review daily results in Career Desk')+'</p>']
    if not report['baseline']:parts.append('<p>Your first report includes earlier postings seen for the first time.</p>')
    parts.append('<p style="font-size:14px"><b>Match</b> asks whether the posting describes your kind of work. <b>Fit</b> asks what your profile proves. While AI is on, half of it is the AI reading of the posting. <b>Win</b> starts from Fit and drops for open requirements and recent rejections. Match and Fit are estimates out of 100. Win is not a probability. A dash means the posting needs more detail.</p>')
    last=None
    for j in fresh:
        if j['tier']!=last:
            last=j['tier']
            parts.append('<h2>'+('Strong opportunities' if last=='strong' else 'Check before applying')+'</h2>')
        scores=j['scores']
        parts.append('<div style="background:white;border:1px solid #dfe6e2;padding:16px;border-radius:12px;margin:12px 0"><b>'+esc(j['company'])+'</b><h2 style="margin:5px 0 12px;font-size:18px">'+esc(j['title'])+'</h2>')
        parts.append('<table role="presentation" width="100%" style="border-spacing:3px"><tr>')
        for k,bg,fg in [('match','#edf1f8','#284d76'),('fit','#ddf3e7','#075c4f'),('win','#f2eefb','#513a7c')]:
            score={'Medium':'Med'}.get(band:=d.win_band(scores[k]),band) if k=='win' else scores[k]
            parts.append(f'<td width="33%" align="center" style="border-radius:8px;padding:8px 2px;background:{bg};color:{fg}"><b>{k.title()}</b><br><span style="font-size:23px;font-weight:bold">{score if score is not None else "–"}</span></td>')
        parts.append('</tr></table><p style="font-size:14px">'+esc(j['location'][:120])+' · '+esc(j['source'])+'</p>')
        work=scores.get('work',{})
        parts.append('<p>'+esc(' · '.join(filter(None,[work.get('language'),work.get('workplace')])))+'</p>')
        if scores['checks']:parts.append('<p style="color:#805314">'+esc(scores['checks'][0])+'</p>')
        if d.safe(j['url']):parts.append(link(j['url'],'Open posting'))
        parts.append('</div>')
    if count>10:parts.append('<p>'+link(url.rstrip('/')+'/?view=find&daily=1','Review all '+str(count)+' new matches')+'</p>')
    parts.append('<p>'+esc(body[-4])+'</p>')
    for item in body[-3:]:
        name,href=item.split(' · ',1)
        if d.safe(href):parts.append(link(href,name)+' &nbsp; ')
    parts.append('</div></div>')
    return ''.join(parts)
