"""Temporary check: what the Workday sites allow and how they answer. Prints public job data only."""
import sys, time
sys.path.insert(0, '.')
import requests
from backend import discovery as d

APP = {'User-Agent': 'CareerDesk/1.0 (personal job search)'}  # the same name as in discovery.download()
work = [(n, *s.split('/')) for n, (p, s) in d.BOARDS.items() if p == 'Workday']


def ask(host, site, offset, headers):
    r = requests.post(f"https://{host}/wday/cxs/{host.split('.')[0]}/{site}/jobs",
                      json=dict(appliedFacets={}, limit=20, offset=offset, searchText='Berlin'),
                      timeout=20, allow_redirects=False, headers=headers)
    try:
        data = r.json()
    except ValueError:
        data = {}
    return r, data


for name, host, site in work:
    r = requests.get(f'https://{host}/robots.txt', headers=APP, timeout=20)
    print('ROBOTS', name, r.status_code, r.text[:700].replace('\n', ' / ') if r.status_code == 200 else '')
    time.sleep(1)
for label, headers in (('app name', APP), ('default', {})):
    for name, host, site in work:
        r, data = ask(host, site, 0, headers)
        print('ASK', label, name, r.status_code, 'total', data.get('total'), '| retry-after', r.headers.get('retry-after'),
              '| server', r.headers.get('server'), '| keys', sorted((data.get('jobPostings') or [{}])[0]))
        time.sleep(2)
name, host, site = next(w for w in work if w[0] == 'Accenture')
seen = 0
for offset in range(0, 240, 20):
    for wait in (0, 10, 30):
        time.sleep(wait)
        r, data = ask(host, site, offset, APP)
        if r.status_code != 429:
            break
        print('   429 at', offset, 'after waiting', wait, r.headers.get('retry-after'))
    jobs = data.get('jobPostings') or []
    seen += len(jobs)
    print('PAGE', offset, r.status_code, data.get('total'), len(jobs), [j['title'][:45] + ' @' + j['externalPath'].split('/')[2] for j in jobs[:2]])
    if not jobs:
        break
print('seen', seen)
