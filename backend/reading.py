"""The second reading. In the background, the model compares each posting once with the numbered facts of the CV.
A test: it changes no score. The results stay in a file of their own, away from the board."""
import json
from threading import Thread
from time import sleep

from backend import ai, budget, requirements
from backend import discovery as d
from backend.schedule import clock

VERSION = 1  # A higher number reads every posting again, for example after a change of READING_RULES.
A_DAY, KEPT, TRIES, MINUTE = 150, 2000, 3, 60
SHARE = 0.8  # The rest of the monthly limit stays free for the drafts.


def key(job):
    return d.stable(f"{VERSION}|{d.norm(job['title'])}|{d.norm(job['description'])}")


def numbered_facts(profile):
    """The lines of the CV without headings and contact line, then the facts for scoring from Your data."""
    known = requirements.record(profile, d.this_year())
    values = {"Highest degree": known["level"], "Largest team led": known["team"], "Years leading people": known["leading"],
              "Direct profit and loss ownership": "yes" if known["budget"] else "no", "Tools used at work": ", ".join(known["tools"])}
    lines = [str(row[1]).strip() for row in profile["sections"] if len(row) > 1 and row[0] not in ("section", "page", "foot")]
    lines += [f"{name}: {value}" for name, value in values.items() if value]
    lines += [f"{requirements.AREAS[area][0]}: {f'{years:g} years' if years else 'no experience'}"
              for area, years in known["areas"].items() if years is not None]
    return [line for line in lines if line]


class Readings:
    def __init__(self, folder, board, search):
        self.file, self.board, self.search = folder / "readings.json", board, search
        self.saved, self.daily, self.seen, self.failed = {}, {}, {}, {}
        try:
            self.rows = json.loads(self.file.read_text(encoding="utf-8")) if self.file.exists() else {}
        except (OSError, ValueError):
            self.rows = {}  # A damaged file only means that the postings are read again.

    def of(self, job):
        return self.rows.get(key(job))

    def status(self):
        return dict(read=len(self.rows), waiting=len(self.waiting()))

    def waiting(self):
        """Roles on the board first, then the results of the daily search."""
        return [job for code, job in {**self.saved, **self.daily}.items()
                if code not in self.rows and self.failed.get(code, 0) < TRIES]

    def plan(self, board, report):
        """Complete postings only. From the daily search, only what the written rules do not rule out."""
        if self.seen.get("board") != board["revision"]:
            self.saved = {key(job): job for job in board["jobs"] if d.complete(job)}
            self.seen["board"] = board["revision"]
        if report and self.seen.get("daily") != report["at"]:
            self.daily = {key(job): job for job in self.search.decorate(report)["jobs"] if job["tier"] in ("strong", "review", "other")}
            self.seen["daily"] = report["at"]

    def step(self):
        """Read one posting. Returns the seconds until the next look."""
        if not ai.enabled() or budget.status()["usd"] >= SHARE * budget.limit() or self.search.running:
            return MINUTE
        board, today = self.board(), f"{clock():%Y-%m-%d}"
        if not board or sum(row["at"].startswith(today) for row in self.rows.values()) >= A_DAY:
            return 5 * MINUTE
        if self.seen.get("day") != today:
            self.failed, self.seen["day"] = {}, today  # A new day, a new chance for what failed.
        self.plan(board, self.search.reports.get("daily"))
        job = next(iter(self.waiting()), None)
        if not job:
            return 5 * MINUTE
        profile, code = board["profile"], key(job)
        self.failed[code] = self.failed.get(code, 0) + 1
        try:
            found = ai.read_must_haves(job["title"], job["description"], numbered_facts(profile), profile["head"][0])
        except ValueError:
            return 15 * MINUTE
        # The scores of the written rules on the same day, to compare both.
        scores = d.rate(job, facts=d.owner_facts(profile))
        self.rows[code] = dict(company=job["company"], title=job["title"], url=job["url"], at=f"{clock():%Y-%m-%d %H:%M}",
                               match=scores["match"], fit=scores["fit"], tier=d.tier(dict(job, scores=scores)), **found)
        while len(self.rows) > KEPT:
            del self.rows[next(iter(self.rows))]
        d.replace(self.file, json.dumps(self.rows, ensure_ascii=False).encode())
        return 2

    def loop(self):
        sleep(MINUTE)  # The app starts first.
        while True:
            try:
                pause = self.step()
            except Exception as error:
                print(f"Second reading paused: {type(error).__name__}", flush=True)
                pause = 15 * MINUTE
            sleep(pause)

    def launch(self):
        Thread(target=self.loop, daemon=True, name="second-reading").start()
