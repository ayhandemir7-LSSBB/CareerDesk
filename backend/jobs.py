"""Public employer requests. No private data is passed to the boards."""
import html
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
            "title": item["title"], "location": (item.get("location") or {}).get("name") or "",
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
        import json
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


def resolve_public(url):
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
                return d.smart_job(name,slug,d.get(d.SMART+slug+'/postings/'+ref.split('-')[0]))
            for j in d.employer(name,provider,slug):
                if d.safe(j['url']) and urlparse(j['url']).path.strip('/').split('/')[:2]==parts[:2]:return j
        except Exception:
            pass
    raise ValueError('This link could not be filled automatically. Paste the company, job title and description.')
