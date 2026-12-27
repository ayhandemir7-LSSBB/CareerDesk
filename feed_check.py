"""One complete daily search with the default settings and an empty board. Prints time, memory and the state of the sources."""
import resource, sys, tempfile, time
from pathlib import Path
sys.path.insert(0, '.')
from backend import discovery as d
new = set(sys.argv[1].split('|')) if len(sys.argv) > 1 else set()
start = time.time()
report = d.run(Path(tempfile.mkdtemp()), d.options(d.DEFAULT), [])
memory = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
sources = report['sources']
print(f"SEARCH employers {len(d.BOARDS)} | {time.time() - start:.0f} s | peak memory {memory:.0f} MB | checked {report['checked']} | results {len(report['jobs'])}")
print('NOT OK', ', '.join(f"{s['name']} ({s['status']})" for s in sources if s['status'] != 'ok') or 'none')
print('LARGEST', ', '.join(f"{s['name']} {s['count']}" for s in sorted(sources, key=lambda s: -s['count'])[:8]))
for s in sources:
    if s['name'] in new:
        print(f"NEW {s['name']:32} {s['via']:15} {s['status']:8} {s['count']:5} postings {s['hits']:3} hits")
for j in report['jobs']:
    if j['company'] in new:
        print('HIT', j['company'], '|', j['title'][:80], '|', j['location'][:60], '|', len(j.get('description') or ''), 'characters')
