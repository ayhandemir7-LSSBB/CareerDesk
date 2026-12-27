"""Measures the scores against real roles with a label, strong or long shot.

The golden set holds real postings, so it never goes into this repository. Git ignores private/ and *.json.

    python tests/golden_set.py build backup.json labels.txt private/golden_set.json    from a backup
    python tests/golden_set.py private/golden_set.json                                 before and after a change
    python tests/golden_set.py private/golden_set.json private/readings.json           with Your data → AI → Download reading results

A line in labels.txt looks like this:  strong | Employer | Job title    or    long shot | Employer | Job title
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend import discovery as d, reading  # noqa: E402

LABELS = ("strong", "long shot")


def build(backup, labels):
    """Take the labelled postings, the CV sections and the saved facts. Name, contacts and notes stay behind."""
    roles, missing = [], []
    for line in filter(None, map(str.strip, labels.splitlines())):
        label, company, title = (part.strip() for part in line.split("|"))
        if label not in LABELS:
            raise ValueError("Unknown label: " + label)
        def names(employer, role):
            return set(d.company_name(employer).split()), set(d.norm(role).split())

        employer, words = names(company, title)
        found = [j for j in backup["jobs"] + backup.get("trash", [])
                 if employer <= names(j["company"], "")[0] and words <= names("", j["title"])[1]
                 and len(j.get("description") or "") >= 180 and j.get("source") != "Archived summary"]
        if found:
            job = max(found, key=lambda j: len(j["description"]))  # The same job can be on the board twice.
            roles.append(dict(label=label, **{k: job.get(k) or "" for k in ("company", "title", "location", "description")}))
        else:
            missing.append(company + ", " + title)
    profile = {k: backup["profile"][k] for k in ("sections", "facts") if k in backup["profile"]}
    return dict(profile=profile, roles=roles), missing


def measure(golden, readings=()):
    """Score every role with the real rules, and with its AI reading if there is one. Return the roles, best Fit first, and the three results."""
    facts, rows = d.owner_facts(golden["profile"]), []
    read = {(row["company"], row["title"]): reading.half(row) for row in readings}
    for role in golden["roles"]:
        job = dict(role, url="https://example.org/1", source="Golden set")
        scores = d.rate(job, facts=facts, reading=read.get((role["company"], role["title"])))
        rows.append(dict(role, scores=scores, tier=d.tier(dict(job, scores=scores))))
    rows.sort(key=lambda r: -r["scores"]["fit"])
    strong, long_shots = ([r for r in rows if r["label"] == label] for label in LABELS)
    fits = [(a["scores"]["fit"], b["scores"]["fit"]) for a in strong for b in long_shots]
    return rows, dict(
        kept=sum(r["tier"] == "strong" for r in strong), strong=len(strong),
        passing=sum(r["tier"] == "strong" for r in long_shots), long_shots=len(long_shots),
        order=sum(1 if a > b else .5 if a == b else 0 for a, b in fits) / len(fits))


def report(golden, readings=()):
    """Print the roles and the targets of 23 December 2026. True if all three are met."""
    rows, x = measure(golden, readings)
    if readings:
        print(f"With an AI reading: {sum('reading' in r['scores'] for r in rows)} of {len(rows)} roles")
    for r in rows:
        s = r["scores"]
        print(f"{r['label']:9}  Match {s['match']:>3}  Fit {s['fit']:>3}  Win {s['win']:>3}  {r['tier']:10}  "
              f"{r['company']}, {r['title']}"[:118] + ("  | " + s["checks"][0] if s["checks"] else ""))
    results = (
        (x["kept"] >= .9 * x["strong"], f"Strong roles still recommended: {x['kept']} of {x['strong']} (at least 90%)"),
        (x["passing"] <= .1 * x["long_shots"], f"Long shots that pass as strong: {x['passing']} of {x['long_shots']} (at most 10%)"),
        (x["order"] >= .9, f"Fit ranks a strong role above a long shot: {x['order']:.0%} of pairs (at least 90%)"))
    for good, text in results:
        print("PASS" if good else "FAIL", text)
    return all(good for good, _ in results)


if __name__ == "__main__":
    def load(path):
        return Path(path).read_text(encoding="utf-8")

    if len(sys.argv) == 5 and sys.argv[1] == "build":
        golden, missing = build(json.loads(load(sys.argv[2])), load(sys.argv[3]))
        Path(sys.argv[4]).write_text(json.dumps(golden, ensure_ascii=False, indent=1), encoding="utf-8")
        print(len(golden["roles"]), "roles saved. Without a full posting:", ", ".join(missing) or "none")
    elif len(sys.argv) in (2, 3):
        sys.exit(0 if report(*map(json.loads, map(load, sys.argv[1:]))) else 1)
    else:
        sys.exit(__doc__)
