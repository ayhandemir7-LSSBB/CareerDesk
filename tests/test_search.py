"""Public-feed fixtures and isolated daily search and delivery tests."""
import json, os, re, tempfile, unittest
from pathlib import Path
from unittest.mock import MagicMock, patch
from datetime import datetime
import gradio as gr
from fastapi.testclient import TestClient
import app
from backend import discovery as d, providers
from backend.schedule import Search, clock, digest, eligible, ZONE
from backend.mailer import Mail
from backend.jobs import resolve_public

def vacancy(i=1, **fields):
    j=d.row('N26','Process Excellence Manager','Berlin','https://example.org/'+str(i),'Greenhouse')
    return {**j,**fields}

def board():
    return dict(jobs=[],profile={'head':['','','Test · owner@example.org']})

class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root=Path(temp.name)
        self.s=Search(self.root,board,True)
    def test_geo_focus_titles(self):
        f=d.options({})
        self.assertTrue(d.match(vacancy(title='Senior KI Transformation Consultant'),f))
        self.assertTrue(d.match(vacancy(title='Prozessmanager (m/w/d)'),f))
        self.assertTrue(d.match(vacancy(location='Remote · Germany'),f))
        self.assertTrue(d.match(vacancy(location='Remote · Europe'),f))
        for loc in ('Remote USA','Remote London, UK','Munich','Paris','Europe','Remote India'):
            self.assertFalse(d.match(vacancy(location=loc),f))
        for title in ('Deployment Strategist','Deployment Lead','Customer Excellence Manager','Digitalization Manager','S&O Manager, Support Tooling','Support Evals Lead','Opex Engineer Germany'):
            self.assertTrue(d.match(vacancy(title=title),f))
        for title in ('AI Engineer','Software Engineer, Operational Excellence','Lead Systems & Edge AI Architect','Inside Sales Manager Caddie AI','Junior Strategy Manager','Working Student AI', 'Lead Generation Specialist','Retail Assistant'):
            self.assertFalse(d.match(vacancy(title=title),f))
        self.assertTrue(d.match(vacancy(location='München'),dict(f,places=['Germany'])))
        self.assertFalse(d.match(vacancy(),dict(f,titles=['Consultant'])))
        self.assertFalse(d.match(vacancy(),dict(f,companies=['Wolt'])))
        self.assertTrue(d.match(vacancy(),dict(f,keywords='N26, lean')))
        self.assertFalse(d.match(vacancy(),dict(f,keywords='change')))
        self.assertFalse(d.match(vacancy(url='javascript:alert(1)'),f))
        self.assertRaises(ValueError,d.options,{'companies':['../bad']})
        self.assertRaises(ValueError,d.options,{'places':[]})
        self.assertTrue(d.identities(vacancy(company='Examplelinkedin')).intersection(d.identities(vacancy(3,company='Example'))))
        self.assertGreater(d.match(vacancy(title='Senior AI Adoption Consultant'),f)['rank'], d.match(vacancy(title='Finance Manager AI'),f)['rank'])
        self.assertGreater(d.match(vacancy(title='Process Excellence Lead'),f)['rank'], d.match(vacancy(title='Head of People Operations'),f)['rank'])
    def test_focus_groups(self):
        for label,title,body in [
            ('Operational excellence','OpEx Manager','Lead operational excellence for a German team'),
            ('Continuous improvement','KVP Manager','Kontinuierliche Verbesserung der Betriebsabläufe'),
            ('Lean Six Sigma','LSSBB Lead','Lean Six Sigma Green Belt preferred')]:
            self.assertIn(label,d.DEFAULT['focus'])
            f=d.options({'focus':[label]})
            self.assertEqual(d.match(vacancy(title=title),f)['tags'],[label])
            self.assertEqual(d.match(vacancy(title='Performance Manager',description=body),f)['tags'],[label])
            self.assertFalse(d.match(vacancy(title='Operations Manager'),f))
        self.assertFalse(d.match(vacancy(title='Automation Lead'),d.options({'focus':['Operational excellence']})))
        self.s.change(d.options({'focus':['Lean Six Sigma']}),True,'08:00')
        self.assertEqual(Search(self.root,board,True).data['prefs']['filters']['focus'],['Lean Six Sigma'])
    def test_sources(self):
        with patch.object(d,'get',return_value={'jobs':[dict(jobUrl='https://jobs.ashbyhq.com/n8n/12',title='AI Lead',location='Berlin',descriptionPlain='Build workflows'),dict(title='Private',isListed=False)]}):
            self.assertEqual(len(list(d.feed('n8n'))),1)
            self.assertEqual(resolve_public('https://jobs.ashbyhq.com/n8n/12')['description'],'Build workflows')
        with patch.object(d,'get',return_value=[dict(text='Strategy & Operations',categories={'location':'Berlin'},hostedUrl='https://jobs.lever.co/justwatch/2',lists=[dict(content='<p>Lead</p>')])]):
            self.assertEqual(next(d.feed('JustWatch'))['description'],'Lead')
        with patch.object(d,'get',return_value=dict(totalFound=1,content=[dict(id='100',name='AI Adoption Consultant',location={'city':'Berlin','country':'de'})])):
            self.assertEqual(next(d.feed('Flink'))['url'],'https://jobs.smartrecruiters.com/Flink3/100')
        with patch.object(d,'get',return_value={'data':[dict(company_name='Other',title='AI Consultant',location='Germany',remote=True,url='https://example.org/job',description='<p>consulting</p>')]}):
            self.assertEqual(next(d.feed('Arbeitnow'))['description'],'consulting')
        with patch.object(d,'get',return_value={'jobs':[dict(company_name='Other',title='AI Consultant',candidate_required_location='Europe',url='https://remotive.com/job')]}):
            self.assertIn('Remote',next(d.feed('Remotive'))['location'])
        with patch.object(d,'download',side_effect=[b'User-agent: *\nAllow: /',b'<ul><li><h4><a href="/operations/role">AI Manager</a></h4><a href="/companies/n26">N26</a></li></ul>']):
            self.assertEqual(next(d.feed('Berlin Startup Jobs'))['company'],'N26')
        with patch('socket.getaddrinfo',side_effect=OSError()):
            self.assertRaises(ValueError,resolve_public,'https://jobs.ashbyhq.com.bad.org/n8n/12')
    def workday(self,*pages):
        """The rows of a Workday employer. Each page is a list of jobs with the total that the site names, or an error code."""
        answers=[]
        for page in pages:
            answer=MagicMock(status_code=page if isinstance(page,int) else 200);answer.__enter__.return_value=answer
            if not isinstance(page,int):answer.raw.read.return_value=json.dumps(dict(total=page[0],jobPostings=page[1])).encode()
            answers.append(answer)
        found=[]
        with patch.object(providers.requests,'post',side_effect=answers) as post,patch.object(providers.time,'sleep') as sleep:
            try:found.extend(providers.listings('Example','Workday','example.wd3.myworkdayjobs.com/Careers'))
            except ValueError as error:found.append(str(error))
        return found,[call.kwargs['json']['offset'] for call in post.call_args_list],sum(call.args[0] for call in sleep.call_args_list)
    def test_workday_jobs_in_several_places(self):
        rows=[('AI Lead','/job/Berlin/AI-Lead_R1','13 Locations'),('Process Manager','/job/Germany-Berlin/Manager_R2',None),
              ('Process Excellence Lead','/job/Hamburg/Lead_R3','2 Locations'),('AI Transformation Lead','/job/Hamburg/Lead_R4','Berlin, Germany')]
        found,_,_=self.workday((4,[dict(title=t,externalPath=path,**({'locationsText':place} if place else {})) for t,path,place in rows]))
        self.assertEqual([j['location'] for j in found],['Berlin','Germany Berlin','Hamburg','Berlin, Germany'])
        self.assertEqual([bool(d.match(j,d.options({}))) for j in found],[True,True,False,True])
        self.assertEqual(found[0]['url'],'https://example.wd3.myworkdayjobs.com/Careers/job/Berlin/AI-Lead_R1')
    def test_workday_reads_all_pages_and_waits_when_asked(self):
        def jobs(count):return [dict(title='AI Lead',externalPath='/job/Berlin/Lead_R1',locationsText='Berlin')]*count
        # Only the first page names the total. "Too many requests" is asked again after a pause.
        found,asked,waited=self.workday((45,jobs(20)),429,(0,jobs(20)),(0,jobs(5)))
        self.assertEqual((len(found),asked,waited),(45,[0,20,20,40],5))
        # After three pauses the pages read so far count, and the search names the source as partial.
        found,asked,waited=self.workday((45,jobs(20)),429,429,429,429)
        self.assertEqual((len(found),found[-1],waited),(21,'Workday search unavailable',30))
    def test_partial_dedup(self):
        def fake(source):
            if source=='Arbeitnow':yield vacancy(2,source=source,company='N26 GmbH',title='Process Excellence Manager (m/f/d)')
            elif source=='N26':yield vacancy()
            else:raise IOError()
        with patch.object(d,'feed',side_effect=fake):
            events=[]
            r=d.run(self.root,d.options({'companies':['N26']}),[],
                    lambda done,total:events.append((done,total)),events.append)
            count=len(d.REGIONAL)+1
            self.assertEqual(events,[(i,count) for i in range(count+1)]+['details','duplicates'])
            self.assertEqual(len(r['jobs']),1)
            self.assertEqual(r['jobs'][0]['source'],'Greenhouse')
            self.assertEqual(r['duplicates'],1)
            self.assertEqual(sum(m['status']=='failed' for m in r['sources']),len(d.REGIONAL)-1)
            self.assertFalse(d.run(self.root,d.options({'companies':['N26']}),[vacancy()])['jobs'])
    def test_scores(self):
        full=vacancy(title='Head of Operational Excellence', description=('Continuous improvement, Lean Six Sigma, AI adoption and program management. ' * 4))
        estimated=d.rate(full)
        self.assertTrue(estimated['fit']>=65)
        self.assertTrue(30<=estimated['win']<=70)
        self.assertLess(estimated['win'],estimated['fit'])
        self.assertEqual(d.rate(dict(full,company='Other')),estimated)
        limited=d.rate(dict(full,description=full['description']+' Fluent German required.'))
        self.assertLessEqual(limited['win'],25)
        self.assertLess(limited['fit'],estimated['fit'])
        self.assertEqual(d.rate(dict(full,description=full['description']+' Fluent German preferred.'))['win'],estimated['win'])
        held=d.rate(dict(full,fit='83',win='0'))
        self.assertEqual((held['fit'],held['win']),(83,0))
        self.assertEqual(held['recorded'],['Fit','Win'])
        self.assertIsNone(d.rate(vacancy())['win'])
        self.assertIsNone(d.rate(vacancy())['match'])
        msg=digest(dict(jobs=[dict(full,new=True,company='<img src=x>')],checked=10,sources=[],baseline=True,at='2026-12-17 08:00'), 'https://example.org')
        self.assertIn('Fit '+str(estimated['fit'])+'/100',msg['body'])
        self.assertIn('Win '+estimated['winBand'].lower(),msg['body'])
        self.assertIn('Match '+str(estimated['match'])+'/100',msg['body'])
        self.assertIn('Win</b>',msg['html'])
        self.assertIn('&lt;img src=x&gt;',msg['html'])
        self.assertNotIn('<img src=x>',msg['html'])
        self.assertIn('https://example.org/1',msg['html'])
    def test_schedule(self):
        prefs=self.s.data['prefs']
        for day in [(2026,3,29),(2026,10,25)]:
            now=datetime(*day,8,0,tzinfo=ZONE)
            self.assertTrue(eligible(prefs,'',now))
            self.assertFalse(eligible(prefs,now.date().isoformat(),now))
            self.assertFalse(eligible(prefs,'',now.replace(hour=7)))
        self.s.change(d.DEFAULT,False,'07:30')
        self.assertFalse(eligible(self.s.data['prefs'],'',now))
        self.assertRaises(ValueError,self.s.change,d.DEFAULT,True,'24:10')
    def test_history(self):
        def scan(*args):
            return dict(checked=len(rows),jobs=[dict(r) for r in rows],sources=[])
        rows=[vacancy()]
        with patch.object(d,'run',side_effect=scan):
            self.s.start('manual',sync=True)
            self.s.start('daily',sync=True)
            first=self.s.reports['daily']
            self.assertTrue(first['jobs'][0]['new'])
            self.assertFalse(first['baseline'])
            s=Search(self.root,board,True)
            rows.clear()
            s.start('daily',sync=True)
            rows.extend([vacancy(),vacancy(2,title='AI Transformation Lead')])
            s.start('daily',sync=True)
            r=s.reports['daily']
            self.assertTrue(r['baseline'])
            self.assertEqual([j['new'] for j in r['jobs']],[False,True])
            email=digest(r,'https://example.org')
            self.assertNotIn('AI Transformation Lead',email['body'])  # No description
            self.assertIn('0 new matches',email['subject'])
            self.assertNotIn('Process Excellence Manager',email['body'])
            self.assertIn('view=find',email['body'])
            self.assertNotIn('owner@example.org',email['body'])
    def test_digest_priority(self):
        for suffix in ('', ' (in Teilzeit)'):
            agent=vacancy(title='Customer Support / Care Agent'+suffix)
            self.assertFalse(d.match(agent,dict(d.DEFAULT,excludeJunior=True)))
            self.assertIn('Below target level',d.rate(agent)['checks'])
        self.assertFalse(d.below_target('head of customer support'))
        self.assertFalse(d.below_target('ai agent transformation lead'))
        def item(i,title,m,f,w):
            return vacancy(i,title=title,new=True,scores=dict(match=m,fit=f,win=w,checks=[],
                work={'languageState':'ok','locationState':'ok','language':'English workplace','workplace':'Berlin'}))
        jobs=[item(1,'Weak overlap',28,76,58),item(2,'High fit',78,95,68),
              item(3,'Strong overlap',84,80,61),item(4,'Sparse',None,62,None),
              item(5,'Customer Support / Care Agent',81,85,65),
              item(6,'Low fit',82,38,25)]
        report=dict(jobs=jobs,checked=6,sources=[],baseline=True,at='2026-12-19 08:00')
        with patch.object(d,'rate',side_effect=lambda j,**_:j['scores']):
            msg=digest(report,'https://example.org')
        for part in ('html','body'):
            # The clearest proof comes first, not the most similar wording.
            self.assertLess(msg[part].index('High fit'),msg[part].index('Strong overlap'))
            for i in (0,3,4,5):
                self.assertNotIn(jobs[i]['title'],msg[part])
    def test_mail(self):
        with patch.dict(os.environ,RENDER_EXTERNAL_URL='https://career-test.onrender.com'):
            m=Mail(self.s)
        ui=app.make_app()
        ui.auth=lambda *_:False
        ui.auth_message=None
        client=TestClient(gr.routes.App.create_app(ui,app_kwargs={'routes':[m.route()]}))
        url='/daily-summary'
        self.assertEqual(client.post(url).status_code,403)
        script=m.setup()
        self.assertIn('MailApp.sendEmail({to:owner',script)
        self.assertNotIn('GmailApp',script)
        token=re.search(r'Bearer ([\w-]+)',script)[1]
        self.assertNotIn(token,m.file.read_text())
        headers={'Authorization':'Bearer '+token}
        with patch.object(d,'run',return_value=dict(checked=1,jobs=[vacancy(description='English is the working language. Continuous improvement, Lean Six Sigma, AI adoption and program management. '*4+'Good knowledge of Excel.')],sources=[])):self.s.start('daily',sync=True)
        # A pause keeps both the scheduled scan and the connection. Older clients
        # saving just the schedule must respect an existing mail preference.
        self.s.change(d.DEFAULT,True,'08:00',False)
        self.s.change(d.DEFAULT,True,'08:30')
        saved=Search(self.root,board,True).data['prefs']
        self.assertTrue(saved['enabled'])
        self.assertFalse(saved['emailEnabled'])
        self.assertEqual(client.post(url,headers=headers).json(),{})
        self.assertTrue(m.status()['connected'])
        self.assertRaises(ValueError,self.s.change,d.DEFAULT,True,'08:00','false')
        self.s.change(d.DEFAULT,True,'08:00',True)
        with patch.object(m,'ready',lambda report:False):self.assertEqual(client.post(url,headers=headers).json(),{})
        sent=client.post(url,headers=headers)
        self.assertEqual(sent.status_code,200,sent.text[:100])
        self.assertIn('1 new match',sent.json()['subject'])
        self.assertEqual(client.post(url,headers={**headers,'X-Delivered':sent.json()['id']}).json(),{})
        self.assertEqual(client.post(url,headers=headers).json(),{})
        self.s.change(d.DEFAULT,True,'08:00',False)
        self.assertRaises(ValueError,m.request_copy)
        self.s.change(d.DEFAULT,True,'08:00',True)
        m.request_copy()
        self.s.change(d.DEFAULT,True,'08:00',False)
        self.assertEqual(client.post(url,headers=headers).json(),{})
        self.s.change(d.DEFAULT,True,'08:00',True)
        copy=client.post(url,headers=headers).json()
        self.assertIn('html',copy)
        self.assertTrue(copy['id'].endswith('-scores'))
        self.assertEqual(client.post(url,headers={**headers,'X-Delivered':copy['id']}).json(),{})
        self.assertEqual(client.post(url,headers=headers).json(),{})
        self.assertRaises(ValueError,m.request_copy)
        m.disconnect()
        self.assertEqual(client.post(url,headers=headers).status_code,403)
if __name__=='__main__':unittest.main()
