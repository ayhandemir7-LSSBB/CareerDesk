"""One-way Google Apps Script integration. The token can only read the daily summary."""
import hashlib
import hmac
import json
import os
import re
import secrets
from starlette.responses import JSONResponse
from starlette.routing import Route
from backend.schedule import clock,digest
from backend.discovery import replace

SCRIPT="""// Career Desk • Private daily job summary. Keep this script private.
function install() {
  const who = Session.getEffectiveUser().getEmail().toLowerCase()
  if (who !== __OWNER__) throw Error("Switch to your Career Desk Google account and run install again.")
  const existing = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "checkJobs")
  checkJobs()
  if (!existing.length) ScriptApp.newTrigger("checkJobs").timeBased().everyMinutes(10).create()
}
function checkJobs() {
  const guard = LockService.getScriptLock()
  if (!guard.tryLock(5000)) return
  try {
    const owner = Session.getEffectiveUser().getEmail().toLowerCase()
    if (owner !== __OWNER__) throw Error("Wrong Google account")
    const prefs = PropertiesService.getUserProperties()
    const poll = (ack) => {
      const res = UrlFetchApp.fetch(__URL__, {method:"post", followRedirects:false,
        headers:{"Authorization":"Bearer __TOKEN__","X-Delivered":ack || ""}, muteHttpExceptions:true})
      if (res.getResponseCode() === 403) {
        ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "checkJobs")
          .forEach(t => ScriptApp.deleteTrigger(t))
        throw Error("Connection expired. Reconnect in Career Desk.")
      }
      if (res.getResponseCode() !== 200) throw Error("Career Desk unavailable. Will retry.")
      return JSON.parse(res.getContentText())
    }
    const last = prefs.getProperty("lastDaily")
    const report = poll(last)
    if (!report.id || report.id === last) return
    MailApp.sendEmail({to:owner,subject:report.subject,body:report.body,htmlBody:report.html,name:"Career Desk"})
    prefs.setProperty("lastDaily",report.id)
    poll(report.id)
  } finally {guard.releaseLock()}
}
"""

def fingerprint(token):
    return hashlib.sha256(token.encode()).hexdigest()

class Mail:
    def __init__(self,search):
        self.search=search
        self.base=os.getenv('RENDER_EXTERNAL_URL','').rstrip('/')
        self.file=search.path/'delivery.json'
        self.config=search.read('delivery',{})
        self.ready=lambda report:True  # app.py lets the email wait a little for the AI reading.
    def status(self):
        return {'supported':bool(re.fullmatch(r'https://[a-z0-9-]+\.onrender\.com',self.base)),
                'active':bool(self.config.get('hash')),'connected':self.config.get('connected',''),
                'delivered':self.config.get('delivered',''),
                'copyRequested':self.config.get('scoredRequest',''), 'copySent':self.config.get('scoredSent','')}
    def save(self):
        replace(self.file,json.dumps(self.config).encode())
    def setup(self):
        if not self.status()['supported']:raise ValueError('Email connects from your hosted workspace.')
        owner=re.search(r'[\w.+-]+@[\w.-]+\.\w+',self.search.board()['profile']['head'][2])
        if not owner:raise ValueError('No email address is listed in your profile.')
        token=secrets.token_urlsafe(32)
        with self.search.lock:
            self.config.update(hash=fingerprint(token),connected='')
            self.save()
        return (SCRIPT.replace('__URL__',json.dumps(self.base+'/daily-summary'))
                .replace('__OWNER__',json.dumps(owner.group().lower())).replace('__TOKEN__',token))
    def disconnect(self):
        with self.search.lock:
            self.config.update(hash='',connected='')
            self.save()
    def enabled(self):
        prefs=self.search.data['prefs']
        return prefs['enabled'] and prefs.get('emailEnabled',True)
    def request_copy(self):
        with self.search.lock:
            day=clock().date().isoformat()
            if (self.config.get('delivered')!=day or not self.config.get('hash')
                    or not self.enabled() or self.config.get('scoredRequest')==day):
                raise ValueError('A copy can be requested once after today’s scheduled email.')
            self.config['scoredRequest']=day
            self.save()
    async def endpoint(self,request):
        def reply(data,status=200):return JSONResponse(data,status_code=status,headers={'Cache-Control':'no-store'})
        token=request.headers.get('authorization','').removeprefix('Bearer ')
        with self.search.lock:
            if not token or not hmac.compare_digest(self.config.get('hash',''),fingerprint(token)):
                return reply({},403)
            now=clock()
            key=now.date().isoformat()
            if self.config.get('connected')!=key:
                self.config['connected']=key
                self.save()
            report=self.search.reports['daily']
            if not report or report['at'][:10]!=key:return reply({})
            if self.config.get('delivered')==key:
                if self.config.get('scoredRequest')!=key or self.config.get('scoredSent')==key:
                    return reply({})
                if request.headers.get('x-delivered')==key+'-scores':
                    self.config['scoredSent']=key
                    self.save()
                    return reply({})
                if not self.enabled():return reply({})
                result=digest(self.search.decorate(report),self.base)
                result.update(id=key+'-scores',subject='Scores · '+result['subject'])
                return reply(result)
            if request.headers.get('x-delivered')==key:
                self.config['delivered']=key
                self.save()
                return reply({})
            if not self.enabled() or not self.ready(report):return reply({})
            return reply(digest(self.search.decorate(report),self.base))
    def route(self):
        return Route('/daily-summary',self.endpoint,methods=['POST'])
