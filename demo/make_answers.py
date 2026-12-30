"""Lets the real app answer for the demo page and writes the answers down.

GitHub Pages runs no Python. So this script opens the app with Sam's invented board, asks for the
scores, the search results, the duplicates and the PDFs, and saves them for demo/answers.js.

Run it after a change of the rules, the drafts or the texts:  python demo/make_answers.py
It needs Node.js for the drafts. tests/test_demo.py fails while the answers are out of date.
"""
import datetime
import json
import os
import subprocess
import sys
import tempfile
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch

from reportlab import rl_config

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / "demo")]

import app  # noqa: E402
import sam  # noqa: E402
from backend import ai, discovery, schedule  # noqa: E402

ANSWERS, FILES = ROOT / "data/demo_answers.json", ROOT / "data/demo_files.json"
DAYS = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", sam.TODAY]  # one search on each morning
# Every place and level, to ask for one filter at a time
OPEN = dict(focus=[], titles=[], companies=[], keywords="", places=discovery.PLACES, excludeJunior=False)


class Clock(datetime.datetime):
    """The clock of the demo stands still."""
    time = sam.TODAY + "T09:00"

    @classmethod
    def now(cls, tz=None):
        return cls.fromisoformat(cls.time).replace(tzinfo=tz)

    @classmethod
    def today(cls):
        return cls.now().date()


# ---------- Sam's board and the invented job market ----------

def role(key, **more):
    company, title, place, text = sam.ADS[key]
    return dict(id="demo-" + key, screeningVersion=1, company=company, title=title, location=place, stage="new", source="Demo posting",
                url="https://example.org/jobs/" + key, date="", note="", description=text.strip()) | more


def board():
    state = json.loads((ROOT / "data/demo_board.json").read_text(encoding="utf-8"))
    state["jobs"] += [role(key, stage=stage, date=day, **({"furthest": 1} if day else {}) | more) for key, stage, day, more in sam.BOARD]
    state["trash"] = [role(key, stage=stage, date=day, **more) for key, stage, day, more in sam.TRASH]
    state["caseworker"] = dict(note=sam.REPORT["note"], german="", english="")
    state["profile"].update(github=sam.GITHUB, builds=[dict(role="", process="", result="", year="2026", tags=[]) | item for item in sam.PROJECTS])
    return state


def market(state):
    """All ads that are online, by source. The saved roles came from earlier searches and are still there."""
    boards = {key: name for name, keys in sam.BOARDS.items() for key in keys}
    ads = [(job["company"], job, DAYS[0]) for job in state["jobs"] if job["stage"] in ai.SAVED]
    ads += [(boards.get(key, sam.ADS[key][0]), role(key, **({"snippet": True} if key == "harbour" else {})), day) for key, day in sam.LISTINGS]
    found = {}
    for source, ad, day in ads:
        extra = {"snippet": True} if ad.get("snippet") else {}
        found.setdefault(source, []).append(discovery.row(ad["company"], ad["title"], ad["location"], ad["url"], ad["source"], ad["description"], day, **extra))
    return found


@contextmanager
def real_app(state):
    """The real app with Sam's board, Sam's job market, a clock that stands still, no key and no network."""
    ads = market(state)
    employers = [name for name in [*ads, sam.DOWN] if name not in sam.BOARDS]

    def source(cache, name, now):
        if name not in ads:
            raise ValueError("This source is down.")
        return [dict(ad) for ad in ads[name] if ad["published"] <= Clock.time[:10]], False, False

    with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ), patch.object(app, "STATE", Path(folder) / "desk.json"), \
            patch.object(app, "DATA", Path(folder)), patch.object(app, "date", Clock), patch.object(datetime, "datetime", Clock), \
            patch.object(discovery, "datetime", Clock), patch.object(schedule, "clock", lambda: Clock.now()), \
            patch.object(discovery, "BOARDS", {name: ("Employer", "") for name in employers}), patch.object(discovery, "REGIONAL", tuple(sam.BOARDS)), \
            patch.object(discovery, "cache_rows", source), patch.object(discovery.requests, "get", side_effect=OSError("No network")), \
            patch.object(rl_config, "invariant", 1):  # the same text gives the same PDF, byte by byte
        os.environ.pop("OPENAI_API_KEY", None)
        app.STATE.write_text(json.dumps(state), encoding="utf-8")
        with patch.object(app, "search", schedule.Search(Path(folder), app.read, hosted=True)):
            for day in DAYS:
                Clock.time = day + "T08:00"
                app.search.start("daily", sync=True)
            Clock.time = sam.TODAY + "T09:00"
            yield ads


def ask(action, **fields):
    answer = app.command({"action": action, **fields})
    if list(answer) == ["error"]:
        raise ValueError(f"{action}: {answer['error']}")
    return answer


# ---------- data/demo_answers.json ----------

def listing(ad, facts, rejected):
    """One ad with its scores, the filters it passes and what feedback on similar roles changes."""
    every = discovery.match(ad, {**OPEN, "focus": list(discovery.FOCUS)}) or {}
    ad = dict(ad, tags=every.get("tags", []), rank=every.get("rank", 0), feedback="")

    def scored(points):
        job = dict(ad, preferencePoints=points)
        job["scores"] = discovery.rate(job, facts=facts, rejections=rejected.get(discovery.company_name(ad["company"]), 0))
        return dict(job, tier=discovery.tier(job))

    return dict(job=scored(0), passes={key: [value for value in choices if discovery.candidate(ad, {**OPEN, key: [value]}, ad["source"], final=True)]
                                       for key, choices in (("focus", discovery.FOCUS), ("titles", discovery.TITLES), ("places", discovery.PLACES))},
                junior=discovery.below_target(discovery.norm(ad["title"])),
                points={points: [scored(points)["scores"]["match"], scored(points)["tier"]] for points in range(-8, 9, 2)},
                rating=ask("preview_posting", job=ad)["scores"])


def make_answers():
    state = board()
    with real_app(state) as ads:
        loaded, daily = ask("load"), ask("search_status", kind="daily")
        facts, rejected = app.my_facts(), discovery.rejections(state["jobs"], Clock.today())
        link = role("alder", url=sam.LINK)
        link = discovery.row(link["company"], link["title"], link["location"], link["url"], "example.org", link["description"])
        return dict(
            today=Clock.time + "+01:00", state=loaded["state"], ratings=loaded["ratings"] | app.board_ratings(dict(state, jobs=state["trash"])),
            limits=ai.LIMITS, facts=ask("facts")["facts"], duplicates=ask("check_duplicates"), report=sam.REPORT | {"check": []},
            link=dict(job=link, scores=ask("preview_posting", job=link)["scores"]),
            search=dict(prefs=daily["prefs"], catalog=daily["catalog"], sources=daily["report"]["sources"],
                        listings=[dict(listing(ad, facts, rejected), source=source) for source, found in ads.items() for ad in found]),
            chat=dict(role=sam.ANSWERED, answers=[[words, sam.NOTHING | answer] for words, answer in sam.ANSWERS],
                      comment=sam.NOTHING | {"reply": sam.OTHER_COMMENT}, other=sam.NOTHING | {"reply": sam.OTHER_ROLE}))


# ---------- data/demo_files.json: a question and the file that answers it ----------

def question(*parts):
    """The same text as JSON.stringify in answers.js."""
    return json.dumps(parts, ensure_ascii=False, separators=(",", ":"))


def make_files(answers):
    state, files = answers["state"], {}
    # The saved roles, the link and the best new role. For all others the demo says that it has no PDF.
    best = next(item["job"] for item in answers["search"]["listings"] if item["job"]["company"] == "Linden Tools")
    roles = [job for job in state["jobs"] if job["stage"] in ai.SAVED and not job.get("snippet")] + [answers["link"]["job"], best]
    drafts = subprocess.run(["node", str(ROOT / "demo/make_drafts.js")], capture_output=True, text=True, input=json.dumps(dict(
        profile=state["profile"], roles=roles, answers=[answer for _, answer in answers["chat"]["answers"]], answered=sam.ANSWERED, limits=ai.LIMITS)))
    if drafts.returncode:
        raise RuntimeError(drafts.stderr)
    with real_app(state):
        for kind, rows in json.loads(drafts.stdout):
            files[question(kind, rows)] = ask("pdf", kind=kind, rows=rows)["bytes"]
        sent = sorted((job for job in state["jobs"] if job["stage"] in ai.APPLIED), key=lambda job: job["date"])
        for form in ("pdf", "log_pdf", "csv"):
            rows = [[job["date"], job["company"], job["title"], job["stage"]] for job in sent]
            files[question(form, sent[0]["date"], sam.TODAY, rows)] = ask("application_log", format=form, revision=state["revision"],
                                                                          ids=[job["id"] for job in sent], start=sent[0]["date"], end=sam.TODAY)["bytes"]
    return files


if __name__ == "__main__":
    answers = make_answers()
    files = make_files(answers)
    for path, content in ((ANSWERS, answers), (FILES, files)):
        path.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{path.name}: {path.stat().st_size // 1024} KB")
    print(f"{len(answers['state']['jobs'])} roles on the board, {len(answers['search']['listings'])} job ads, {len(files)} files")
