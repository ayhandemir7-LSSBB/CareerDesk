import json, sys, traceback
sys.path.insert(0, '.')
import requests
from backend import discovery as d, providers
for name in sys.argv[1].split('|'):
    provider, slug = d.BOARDS[name]
    try:
        rows = list(d.employer(name, provider, slug)); print('OK', name, len(rows), [(r['title'][:50], r['location']) for r in rows[:3]])
    except Exception as error:
        print('FAILED', name, type(error).__name__, str(error)[:200], '|', traceback.format_exc().strip().splitlines()[-3][:160])
    if provider == 'Workday':
        host, site = slug.split('/')
        for offset in (0, 20):
            r = requests.post(f"https://{host}/wday/cxs/{host.split('.')[0]}/{site}/jobs", json=dict(appliedFacets={}, limit=20, offset=offset, searchText='Berlin'), timeout=20, allow_redirects=False)
            try: data = r.json()
            except ValueError: data = {}
            jobs = data.get('jobPostings') or []
            print('   offset', offset, 'status', r.status_code, r.headers.get('content-type'), 'location', r.headers.get('location'), 'total', data.get('total'), 'jobs', len(jobs), 'keys', sorted({tuple(sorted(j)) for j in jobs}, key=str)[:4])
            for j in jobs[:2] + [j for j in jobs if 'title' not in j or 'externalPath' not in j][:2]: print('      ', json.dumps(j)[:300])
            if r.status_code != 200: print('      ', r.text[:200].replace('\n', ' '))
