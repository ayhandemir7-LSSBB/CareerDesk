"""Public employer requests. No private data is passed to the boards."""
import html
import gzip
import json
import re
from urllib.parse import urlparse
import requests

BOARD = re.compile(r"[a-zA-Z0-9_-]{1,60}")
NAMES = {"n26": "N26", "sumup": "SumUp", "wolt": "Wolt"}
BASE = "https://boards-api.greenhouse.io/v1/boards/"


def plain(raw):
    text = html.unescape(raw or "")
    text = re.sub(r"(?i)</?(?:br|li|p|div|h[1-6])\b[^>]*>", "\n", text)
    text = re.sub(r"<[^>]{1,3000}>", "", text)
    return "\n".join(line.strip() for line in html.unescape(text).splitlines() if line.strip())[:50000]


def listing(board, item):
    return {"company": item.get("company_name") or NAMES.get(board, board),
            "title": item["title"].strip(), "location": (item.get("location") or {}).get("name") or "",
            "url": item["absolute_url"], "source": "Greenhouse",
            "description": plain(item.get("content")),
            "updated": (item.get("updated_at") or "")[:10]}


def read_board(board, job=""):
    if not BOARD.fullmatch(board) or (job and not re.fullmatch(r"\d{1,15}", job)):
        raise ValueError("Check the Greenhouse board name and job number.")
    route = board + "/jobs" + ("/" + job if job else "?content=true")
    try:
        with requests.get(BASE + route, timeout=(5, 16), allow_redirects=False, stream=True) as resp:
            if resp.status_code != 200:
                raise ValueError("Employer board or job is unavailable. Try pasting the posting.")
            contents = bytearray()
            for chunk in resp.iter_content(65536):
                contents.extend(chunk)
                if len(contents) > 40_000_000:
                    raise ValueError("Board too large. Import a single Greenhouse job instead.")
        data = json.loads(contents)
        entries = [data] if job else data["jobs"]
        return [listing(board, x) for x in entries if x.get("absolute_url", "").startswith("https://") and x.get("title")]
    except (requests.RequestException, KeyError, TypeError, UnicodeError) as err:
        raise ValueError("Could not read the public board. Check your connection or paste the posting.") from err


def resolve(url):
    parsed = urlparse(url)
    match = re.fullmatch(r"/([A-Za-z0-9_-]{1,60})/jobs/([0-9]{1,15})/?", parsed.path)
    if (parsed.scheme != "https" or parsed.netloc not in
            {"boards.greenhouse.io", "job-boards.greenhouse.io", "job-boards.eu.greenhouse.io"} or not match):
        raise ValueError("Auto-fill supports Greenhouse job links. For other sites, paste the job details below.")
    roles = read_board(*match.groups())
    if not roles:
        raise ValueError("Posting unavailable. Paste its text below.")
    return roles[0]


def _original(url):
    """Autofill only from known public endpoints, never from arbitrary URLs."""
    from backend import discovery as d
    u=urlparse(url)
    parts=u.path.strip('/').split('/')
    if u.scheme!='https' or len(parts)<2 or (not BOARD.fullmatch(parts[0]) and parts[0]!='mistral.ai'):
        raise ValueError('Paste the full vacancy from the original site.')
    if u.netloc in {'boards.greenhouse.io','job-boards.greenhouse.io','job-boards.eu.greenhouse.io'}:
        return resolve(url)
    supported={'jobs.ashbyhq.com':'Ashby','jobs.lever.co':'Lever','jobs.smartrecruiters.com':'SmartRecruiters'}
    provider=supported.get(u.netloc)
    if provider:
        slug,ref=parts[:2]
        name=next((k for k,p in d.BOARDS.items() if p==(provider,slug)),slug)
        try:
            if provider=='SmartRecruiters' and re.fullmatch(r'\d{1,20}',ref.split('-')[0]):
                data=d.get(d.SMART+slug+'/postings/'+ref.split('-')[0])
                if name==slug:name=(data.get('company') or {}).get('name') or slug
                return d.smart_job(name,slug,data)
            for j in d.employer(name,provider,slug):
                if d.safe(j['url']) and urlparse(j['url']).path.strip('/').split('/')[:2]==parts[:2]:return j
        except Exception:
            pass
    raise ValueError('This link could not be filled automatically. Paste the company, job title and description.')

def resolve_public(url, reports=(), assistant=None):
    """Known systems first, because their data is complete. Then any public page."""
    from . import alerts, providers, discovery
    if not isinstance(url,str) or not discovery.safe(url) or len(url)>2500:
        raise ValueError('Enter an HTTPS vacancy URL without login details.')
    host=urlparse(url).netloc.lower()
    if alerts.provider(url) in providers.CLOSED:
        lead=alerts.extract(url)
        if not lead:raise ValueError('Use the job detail link or paste the description from the alert.')
        return alerts.find_copy(lead,reports)
    try:
        if host in {'boards.greenhouse.io','job-boards.greenhouse.io','job-boards.eu.greenhouse.io',
                    'jobs.ashbyhq.com','jobs.lever.co','jobs.smartrecruiters.com'}:
            job=_original(url)
            slug=urlparse(url).path.split('/')[1]
            if job['company']==slug and slug not in discovery.BOARDS:
                # The data of an unknown employer holds only a short name. The page has the real one.
                try:job['company']=providers.read_page(job['url'])['company'] or slug
                except (requests.RequestException,ValueError):pass
            return job
        return providers.public_page(url)
    except (requests.RequestException,KeyError,ValueError,TypeError,AttributeError,IndexError):
        if host=='gea.wd3.myworkdayjobs.com':
            m=re.fullmatch(r'/(?:[a-z]{2}-[A-Z]{2}/)?GEACareers/job/([^/]+)/(.+?)_(JR-\d+)(?:-\d+)?(?:/apply)?/?',urlparse(url).path)
            if m:
                from urllib.parse import unquote
                return dict(company='GEA',title=unquote(m[2]).replace('-',' ').strip(),location=unquote(m[1]),
                            url='https://www.gea.com/en/careers/apply-now/item/?job='+m[3],
                            source='Workday',description='',snippet=True)
    try:
        return providers.read_page(url,assistant)
    except requests.Timeout as err:
        raise ValueError('The site took too long to answer.'+providers.PASTE) from err
    except (requests.RequestException,KeyError,TypeError,AttributeError,IndexError) as err:
        raise ValueError('The app could not read this page.'+providers.PASTE) from err


def import_posting(url, search, assistant=None):
    """Reuse only complete public imports for a day. Never cache a failed read or an alert."""
    from time import time
    from . import alerts, providers
    from .discovery import stable, replace, safe
    url=str(url or '').split('#')[0]
    if not safe(url) or len(url)>2500:
        raise ValueError('Enter an HTTPS vacancy URL.')
    if alerts.provider(url) in providers.CLOSED:
        return resolve_public(url, list(search.reports.values()))
    cache=search.path/'sources'/(stable('import|'+url)+'.gz')
    try:
        if time()-cache.stat().st_mtime<86400:
            cached=json.loads(gzip.decompress(cache.read_bytes()))
            return dict(cached,cachedImport=True)
    except (OSError,ValueError,EOFError):
        pass
    job=resolve_public(url, assistant=assistant)
    if len((job.get('description') or '').strip())>=180 and not job.get('snippet') and safe(job.get('url')):
        try:
            replace(cache,gzip.compress(json.dumps(job).encode()))
        except OSError:
            pass  # A temporarily full cache must not lose a successful import.
    return job
