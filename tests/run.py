"""Runs the checks side by side.

All of them:                  python tests/run.py
Only the part you change:     python tests/run.py scoring reading     (words from the file names)
"""
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIMIT = 180  # seconds, so that a hanging check fails instead of waiting forever


def run(name, command, **more):
    start = time.time()
    try:
        done = subprocess.run(command, cwd=ROOT, env={**os.environ, **more}, capture_output=True, text=True, timeout=LIMIT)
        good, output = done.returncode == 0, done.stdout + done.stderr
    except subprocess.TimeoutExpired:
        good, output = False, f"Stopped after {LIMIT} seconds."
    print(f"{'PASS' if good else 'FAIL'}  {time.time() - start:5.1f} s  {name}" + ("" if good else "\n" + output[-6000:]), flush=True)
    return good, sum(map(int, re.findall(r"^Ran (\d+) tests?", output, re.M)))


words = sys.argv[1:]
chosen = [file for file in sorted((ROOT / "tests").glob("test_*.*")) if not words or set(words) & set(file.stem.split("_"))]
python = ["tests." + file.stem for file in chosen if file.suffix == ".py"]
screens = [file.stem for file in chosen if file.suffix == ".js" and file.stem != "test_ui"]  # test_ui needs private data

jobs = []
# Loading the app takes each Python process seconds, so there are few groups: the demo, and the rest in two halves if CPUs are free.
CPUS = os.cpu_count() or 2
halves, rest = (2 if CPUS >= 4 else 1), [m for m in python if m != "tests.test_demo"]
for group in ([m for m in python if m == "tests.test_demo"], *(rest[part::halves] for part in range(halves))):
    if group:
        jobs.append((", ".join(m[11:] for m in group), [sys.executable, "-m", "unittest", *group], {}))
jobs += [(name, ["node", f"tests/{name}.js"], {}) for name in screens]
if "test_tailoring_ui" in screens:
    jobs.append(("test_tailoring_ui with an old draft", ["node", "tests/test_tailoring_ui.js"], {"TEST_OLD_DRAFT": "1"}))
if not jobs:
    sys.exit("No check has this word in its name.")

with ThreadPoolExecutor(max_workers=max(2, CPUS)) as pool:
    results = list(pool.map(lambda job: run(job[0], job[1], **job[2]), jobs))
screens_run = sum(job[1][0] == "node" for job in jobs)
print(f"{sum(count for _, count in results)} Python tests and {screens_run} interface checks. "
      + ("All passed." if all(good for good, _ in results) else f"{sum(not good for good, _ in results)} FAILED."))
sys.exit(not all(good for good, _ in results))
