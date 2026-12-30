"""The AI reading. In the background, the model compares each posting line by line with the numbered facts of the CV.
Half of Fit comes from it, the other half from the written rules. The results stay in a file of their own, away from the board."""
import json
import re
from datetime import datetime, timedelta
from threading import Thread
from time import sleep

from backend import ai, budget, requirements
from backend import discovery as d
from backend.schedule import ZONE, clock

VERSION = 2  # A higher number reads every posting again, for example after a change of READING_RULES.
A_DAY, KEPT, TRIES, MINUTE = 300, 2000, 3, 60
SHARE = 0.8  # The rest of the monthly limit stays free for the drafts.

WORTH = {"met": 1, "partly": .5, "unproven": .5, "missing": 0}
STATUS = {"met": requirements.MET, "missing": requirements.MISSING}
# The model is more generous than the written rules, so its half loses these points. With 0 to 7 the golden set meets all three targets.
GENEROUS = 5
ASKED = "|".join((requirements.ASKS, requirements.DEGREE, r"\b\d+ (?:years?|jahre\w*)\b"))
# A journey, an office or a permit is no skill.
CONDITION = (r"\b(?:travel\w*|reise\w*|dienstreise\w*|hybrid(?! cloud)|on ?site|vor ort|relocat\w*|umzug\w*|permit|visa|work authori[sz]ation|"
             r"full time|part time|vollzeit|teilzeit|working hours|arbeitszeit\w*)\b")


def lines(text):
    """The posting line by line, so that one bullet gets one verdict. Three sentences in a line are running text, and each stands alone."""
    found = []
    for line in re.split(r"\n|\s*[•▪●✓✔]\s*", requirements.tidy(text)):
        line = line.strip(" \t*–-")
        sentences = re.split(r"(?<=[\w)%]{3}[.!?;])\s+(?=[A-ZÄÖÜ])", line)  # "z. B." and "min. 5" end no sentence
        found += sentences if len(sentences) > 2 or len(line) > 400 else [line]
    return [line for line in found if line]


def weight(row):
    """A line that asks for experience or a degree counts double. Soft skills and working conditions do not count."""
    label = requirements.clean(row["label"])
    if row["kind"] == "knock_out":
        return 2
    if row["kind"] != "must" or re.search(requirements.TRAITS + "|" + CONDITION, label) and not re.search(ASKED, label):
        return 0
    return 2 if re.search(ASKED, requirements.clean(row["quote"])) else 1


def half(row):
    """The AI's half of Fit and its list for the role. None if the reading proves nothing about the posting."""
    weights = [weight(need) for need in row["must_haves"]]
    if not row["complete"] or not sum(weights):
        return None
    proven = sum(count * WORTH[need["status"]] for count, need in zip(weights, row["must_haves"])) / sum(weights)
    # The model does not always call a degree a knock-out. If the posting names several, one of them is enough.
    degrees = [need["status"] for count, need in zip(weights, row["must_haves"])
               if count and re.search(requirements.DEGREE, requirements.clean(need["quote"]))]
    return dict(
        fit=max(0, round(100 * proven - GENEROUS)), at=row["at"],
        knock_out=set(degrees) == {"missing"} or any(need["kind"] == "knock_out" and need["status"] == "missing" for need in row["must_haves"]),
        requirements=[dict(kind="reading", label=need["label"], quote=need["quote"], proof=need["fact"],
                           status=STATUS.get(need["status"], requirements.UNCLEAR) if count else requirements.UNREAD)
                      for count, need in zip(weights, row["must_haves"])])


def key(job):
    return d.stable(f"{VERSION}|{d.norm(job['title'])}|{d.norm(job['description'])}")


def numbered_facts(profile, year=None):
    """The lines of the CV without headings and contact line, then the facts for scoring from Your data."""
    known = requirements.record(profile, year or d.this_year())
    values = {"Highest degree": known["level"], "Largest team led": known["team"], "Years leading people": known["leading"],
              "Direct profit and loss ownership": "yes" if known["budget"] else "no", "Tools used at work": ", ".join(known["tools"])}
    rows = [str(row[1]).strip() for row in profile["sections"] if len(row) > 1 and row[0] not in ("section", "page", "foot")]
    rows += [f"{name}: {value}" for name, value in values.items() if value]
    rows += [f"{requirements.AREAS[area][0]}: {f'{years:g} years' if years else 'no experience'}"
             for area, years in sorted(known["areas"].items()) if years is not None]  # sorted, or every restart looks like a new CV
    return [row for row in rows if row]


class Readings:
    def __init__(self, folder, board, search):
        self.file, self.board, self.search = folder / "readings.json", board, search
        self.saved, self.daily, self.seen, self.failed, self.facts = {}, {}, {}, {}, ""
        try:
            rows = json.loads(self.file.read_text(encoding="utf-8")) if self.file.exists() else {}
            self.rows = {code: row for code, row in rows.items() if row.get("version") == VERSION}
        except (OSError, ValueError, AttributeError):
            self.rows = {}  # A damaged file only means that the postings are read again.

    def score(self, job):
        """What rate() needs. None before the posting is read and while the AI rests, so the written rules decide alone."""
        row = self.rows.get(key(job)) if self.rows and ai.enabled() else None
        return half(row) if row else None

    def status(self):
        board = self.board()
        if board:
            self.plan(board, self.search.reports.get("daily"))
        return dict(read=len(self.rows), waiting=len(self.waiting()))

    def ready(self, report):
        """The morning email waits for the readings, but never longer than half an hour."""
        finished = datetime.strptime(report["at"], "%Y-%m-%d %H:%M").replace(tzinfo=ZONE)
        return clock() - finished > timedelta(minutes=30) or not ai.enabled() or not self.status()["waiting"]

    def waiting(self):
        """New postings first, those on the board before the daily results. Then what was compared with an older CV.
        An older reading counts until the new one is there."""
        new, old = [], []
        for code, job in {**self.saved, **self.daily}.items():
            row = self.rows.get(code)
            if self.failed.get(code, 0) < TRIES and (not row or row["facts"] != self.facts):
                (old if row else new).append(job)
        return new + old

    def plan(self, board, report):
        """Complete postings only. From the daily search, only what is not excluded."""
        if self.seen.get("board") != board["revision"]:
            self.saved = {key(job): job for job in board["jobs"] if d.complete(job)}
            # With a fixed year, because the years of experience grow every month.
            self.facts = d.stable("|".join(numbered_facts(board["profile"], 2026)))
            self.seen["board"] = board["revision"]
        if report and self.seen.get("daily") != report["at"]:
            # step() computes fresh scores. Do not retain the decorated report's
            # evidence in the queue or mutate the search result.
            self.daily = {
                key(job): {k: v for k, v in job.items() if k != "scores"}
                for job in self.search.decorate(report)["jobs"]
                if job["tier"] in ("strong", "review", "other")
            }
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
            return MINUTE
        profile, code = board["profile"], key(job)
        self.failed[code] = self.failed.get(code, 0) + 1
        try:
            found = ai.read_must_haves(job["title"], lines(job["description"][:20000]), numbered_facts(profile), profile["head"][0])
        except ValueError:
            return 15 * MINUTE
        # The scores of the written rules on the same day, to compare both.
        scores = d.rate(job, facts=d.owner_facts(profile))
        self.rows.pop(code, None)
        self.rows[code] = dict(version=VERSION, facts=self.facts, company=job["company"], title=job["title"], url=job["url"],
                               at=f"{clock():%Y-%m-%d %H:%M}", match=scores["match"], fit=scores["fit"],
                               tier=d.tier(dict(job, scores=scores)), **found)
        self.failed.pop(code)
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
                print(f"AI reading paused: {type(error).__name__}", flush=True)
                pause = 15 * MINUTE
            sleep(pause)

    def launch(self):
        Thread(target=self.loop, daemon=True, name="ai-reading").start()
