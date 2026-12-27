"""The monthly AI limit, its switch and the AI reading. Fake replies, no key, no network, no private data."""
import json
import os
from datetime import datetime, timedelta
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import requests

import app
from backend import ai, budget, reading, schedule
from tests.test_ai import reply

NAME = "Sam Taylor"
NOTE = {"german": "Ich habe einen Kurs besucht.", "english": "I took a course."}


def found(*rows, complete=True, **more):
    return reply({"must_haves": [dict(zip(("line", "label", "kind", "status", "fact"), row)) for row in rows], "complete": complete}, **more)


def row(*needs, complete=True):
    """A saved reading. A need is a label, a status and, if it is not an ordinary one, its kind and the whole line."""
    return dict(at="2026-12-27 18:00", complete=complete, must_haves=[
        dict(label=label, status=status, kind=kind or "must", quote=quote or label, fact="Proof" if status in ("met", "partly") else "")
        for label, status, kind, quote in (need + (None,) * (4 - len(need)) for need in needs)])


class PrivateFolder(unittest.TestCase):
    """The fictional board in a temporary folder and a key that is not real."""
    def setUp(self):
        home = tempfile.TemporaryDirectory()
        self.addCleanup(home.cleanup)
        self.folder = Path(home.name)
        self.search = SimpleNamespace(running=None, reports={}, decorate=lambda report: report)
        self.readings = reading.Readings(self.folder, app.read, self.search)
        self.log = patch("builtins.print").start()
        for mock in (patch.object(app, "DATA", self.folder), patch.object(app, "STATE", self.folder / "desk.json"),
                     patch.object(app, "readings", self.readings), patch.object(budget, "FILE", self.folder / "ai_usage.json"),
                     patch.dict(budget._count, clear=True), patch.dict(os.environ, {"OPENAI_API_KEY": "test-only"})):
            mock.start()
        self.addCleanup(patch.stopall)
        for key in ("OPENAI_BASE_URL", "OPENAI_MODEL", "AI_BUDGET_USD"):
            os.environ.pop(key, None)
        self.state = json.loads((app.ROOT / "data" / "demo_board.json").read_text(encoding="utf-8"))
        app.command({"action": "save", "state": self.state, "expected": -1})

    def write_paragraph(self, tokens_in=0, tokens_out=0, **changes):
        usage = {"input_tokens": tokens_in, "output_tokens": tokens_out}
        with patch.object(requests, "post", return_value=reply(NOTE, usage=usage, **changes)) as self.post:
            return app.command({"action": "report_paragraph", "note": "Course"})


class TestMonthlyLimit(PrivateFolder):
    def test_every_request_counts_and_a_restart_forgets_nothing(self):
        self.write_paragraph(1_000_000, 100_000)
        self.write_paragraph(500_000, 0)
        self.assertEqual(budget.status()["usd"], 0.2)
        budget._count.clear()
        self.assertEqual((budget.status()["usd"], budget.status()["state"]), (0.2, "on"))
        saved = json.loads(budget.FILE.read_text())
        self.assertEqual(set(saved), {"month", "usd", "off"})

    def test_at_the_limit_the_app_goes_on_without_ai_until_the_next_month(self):
        with patch.object(budget, "_now", lambda: datetime(2026, 12, 31, 23, 50)):
            self.assertNotIn("error", self.write_paragraph(50_000_000, 0))  # this request reaches 5 dollars
            refused = self.write_paragraph()
            self.post.assert_not_called()
            self.assertEqual(refused["error"], "The AI limit of 5 US dollars for December is used up. Career Desk goes on without AI until 1 January.")
            loaded = app.command({"action": "load"})
            self.assertEqual((loaded["ai"], loaded["paused"]), (False, refused["error"]))
            self.assertEqual({key: scores["fit"] for key, scores in loaded["ratings"].items()},
                             {key: scores["fit"] for key, scores in app.board_ratings(app.read()).items()})
            self.assertIsNone(app.posting_reader())
            self.assertIsNone(app.command({"action": "check_duplicates"})["assistant"])
            # The search, the scores and the email never ask the model.
            for name in ("discovery", "requirements", "screening", "schedule", "mailer"):
                self.assertNotRegex((app.ROOT / "backend" / f"{name}.py").read_text(), r"import .*\bai\b")
            # The button does not lift the limit.
            self.assertEqual(app.command({"action": "ai_switch", "on": True})["state"], "limit")
        with patch.object(budget, "_now", lambda: datetime(2027, 1, 1, 0, 5)):
            self.assertIs(app.command({"action": "load"})["ai"], True)
            self.assertEqual((budget.status()["usd"], budget.status()["until"]), (0, "1 February"))

    def test_one_button_switches_ai_off_and_on(self):
        off = app.command({"action": "ai_switch", "on": False})
        self.assertEqual((off["state"], app.command({"action": "load"})["ai"]), ("off", False))
        self.assertIn("switched off", self.write_paragraph()["error"])
        self.post.assert_not_called()
        budget._count.clear()  # a restart
        self.assertEqual(app.command({"action": "ai_status"})["state"], "off")
        self.assertEqual(app.command({"action": "ai_switch", "on": True})["state"], "on")
        self.assertNotIn("error", self.write_paragraph())

    def test_the_count_is_never_too_low(self):
        with patch.dict(os.environ, {"OPENAI_MODEL": "gpt-6-luna-pro"}):
            self.write_paragraph(100_000, 10_000)
        self.assertEqual(budget.status()["usd"], 1.5)  # an unknown model counts at the highest price
        with patch.object(requests, "post", side_effect=requests.Timeout()):
            app.command({"action": "report_paragraph", "note": "Course"})
        self.assertGreater(budget._count["usd"], 1.501)  # OpenAI may still charge a request that took too long
        for text, limit in (("7.5", 7.5), ("0", 0), ("", 5), ("a lot", 5), ("-1", 5)):
            with patch.dict(os.environ, {"AI_BUDGET_USD": text}):
                self.assertEqual(budget.limit(), limit)

    def test_a_damaged_count_switches_ai_off(self):
        budget.FILE.write_text("{")
        budget._count.clear()
        self.assertEqual((ai.enabled(), budget.status()["state"]), (False, "off"))
        self.assertEqual(app.command({"action": "ai_switch", "on": True})["state"], "on")

    def test_without_a_key_nothing_changes(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": ""}):
            loaded = app.command({"action": "load"})
            self.assertEqual((loaded["ai"], loaded["paused"], app.command({"action": "ai_status"})["state"]), (False, "", "none"))


class TestReading(PrivateFolder):
    def read_all(self, answer=None):
        """Look until nothing is waiting. Returns what was sent."""
        with patch.object(requests, "post", return_value=answer or found()) as post:
            while self.readings.step() == 2:
                pass
        return [call.kwargs["json"] for call in post.call_args_list]

    def ratings(self):
        return app.command({"action": "load"})["ratings"]

    def test_name_contacts_and_notes_stay_here(self):
        self.state["jobs"][0].update(note="Secret note", description=self.state["jobs"][0]["description"] + "\nWrite to mia@cedar.example or +49 170 1234567, https://cedar.example/apply")
        self.state["profile"]["sections"] += [["body", "Sam Taylor, st@example.org, +49 170 1234567, built a tool"], ["foot", "taylor-portfolio.example"]]
        app.STATE.write_text(json.dumps(self.state))
        sent = self.read_all()
        text = json.dumps(sent, ensure_ascii=False)
        for secret in ("Taylor", "taylor", "example.org", "mia@", "1234567", "https://", "Secret note", "test-only"):
            self.assertNotIn(secret, text)
        self.assertTrue(all(body["store"] is False and body["model"] == "gpt-6-luna" for body in sent))
        facts, posting = (message["content"].splitlines() for message in sent[0]["input"])
        self.assertEqual(facts[:2], ["Facts from the CV:", "1 Paper Kite Supply  ·  Berlin"])
        self.assertTrue(any(line.endswith("Highest degree: bachelor") for line in facts))
        self.assertTrue(any(line.endswith("Quality management: 4 years") for line in facts))
        self.assertTrue(any(line.endswith("[name], [email], [phone], built a tool") for line in facts))
        self.assertEqual((posting[0], posting[-1]), ("Posting: Operational Excellence Lead", "10 Write to [email] or [phone], [link]"))

    def test_a_bullet_is_one_line_and_running_text_is_cut_into_sentences(self):
        for text, expected in (
                ("What you bring\n- 5+ years in operations, and in returns; a plus\n\n*  Travel up to 30%  ", ["What you bring", "5+ years in operations, and in returns; a plus", "Travel up to 30%"]),
                ("Your profile • Tools (z. B. Jira) • Planning. You led projects.", ["Your profile", "Tools (z. B. Jira)", "Planning. You led projects."]),
                ("Lean is required. Power BI is required. German is a plus.", ["Lean is required.", "Power BI is required.", "German is a plus."])):
            self.assertEqual(reading.lines(text), expected)
        self.assertEqual([len(line) for line in reading.lines("A" * 300 + ". " + "B" * 300 + ".")], [301, 301])

    def test_one_verdict_for_a_line_and_nothing_that_the_posting_or_the_cv_does_not_say(self):
        lines = ["5+ years in customer service, and SQL", "SQL is a must", "A driving licence is required", "You know Power BI"]
        answer = found((1, "5+ years in customer service", "must", "partly", 1), (2, "SQL", "must", "met", 2), (1, "SQL", "must", "met", 2),
                       (3, "", "knock_out", "missing", 1), (4, "Power BI", "must", "met", 9), (5, "A doctorate", "must", "missing", 0), (0, "Lean", "must", "met", 1))
        with patch.object(requests, "post", return_value=answer):
            result = ai.read_must_haves("Service Lead", lines, ["Coached team leads", "Used SQL to trace contacts"], NAME)
        self.assertEqual([tuple(need[k] for k in ("quote", "label", "kind", "status", "fact")) for need in result["must_haves"]], [
            (lines[0], "5+ years in customer service", "must", "partly", "Coached team leads"), (lines[1], "SQL", "must", "met", "Used SQL to trace contacts"),
            (lines[2], lines[2], "knock_out", "missing", ""), (lines[3], "Power BI", "must", "unproven", "")])
        self.assertEqual((result["dropped"], result["complete"]), (3, True))

    def test_experience_counts_double_and_soft_skills_do_not_count(self):
        for label, kind, quote, points in (
                ("Workflow tools", "must", "You know workflow tools", 1), ("Workflow tools", "must", "5 years with workflow tools", 2),
                ("Process design", "must", "Proven track record in process design", 2), ("Bachelor's degree", "must", None, 2), ("Driving licence", "knock_out", None, 2),
                ("Teamwork", "soft", None, 0), ("Travel up to 30%", "condition", "Experience on the road, 30%", 0), ("Strong communication skills", "must", None, 0),
                ("Willingness to travel", "must", None, 0), ("Valid work authorization", "must", None, 0), ("Experience in stakeholder management", "must", None, 2)):
            with self.subTest(label, quote=quote):
                self.assertEqual(reading.weight(row((label, "met", kind, quote))["must_haves"][0]), points)

    def test_the_half_of_the_ai(self):
        half = reading.half(row(("5 years in operations", "met"), ("Six Sigma tools", "partly"), ("SAP", "missing"), ("Teamwork", "missing", "soft"), ("Power BI", "unproven")))
        self.assertEqual((half["fit"], half["knock_out"]), (55, False))  # 2 + 0.5 + 0 + 0.5 of 5, less 5 because the model is more generous
        self.assertEqual([(need["label"], need["status"], need["proof"]) for need in half["requirements"]], [
            ("5 years in operations", "met", "Proof"), ("Six Sigma tools", "unclear", "Proof"), ("SAP", "missing", ""), ("Teamwork", "unread", ""), ("Power BI", "unclear", "")])
        self.assertTrue(reading.half(row(("Tax adviser", "missing", "knock_out")))["knock_out"])
        # A missing degree stops an application, whatever the model calls it, unless the posting accepts another one.
        master, bachelor = ("Master's degree in business", "missing"), ("Bachelor's degree or an apprenticeship", "met")
        self.assertEqual([reading.half(row(*needs))["knock_out"] for needs in ((master,), (master, ("SAP", "met")), (master, bachelor), (bachelor,))],
                         [True, True, False, False])
        self.assertEqual(reading.half(row(("SAP", "missing")))["fit"], 0)
        for nothing in (row(), row(("Teamwork", "met", "soft")), row(("SAP", "met"), complete=False)):
            self.assertIsNone(reading.half(nothing))

    def test_with_ai_the_scores_are_half_rules_half_reading_and_without_ai_they_are_as_before(self):
        before = self.ratings()
        self.assertEqual((before["demo-cedar"]["fit"], before["demo-cedar"]["winBand"]), (88, "High"))
        # The lines of Cedar Works: 7 is Lean Six Sigma, 8 is Power BI, 9 is German.
        self.assertEqual(len(self.read_all(found((7, "Lean Six Sigma experience", "must", "met", 15), (8, "Power BI", "must", "missing", 0)))), 4)
        cedar = self.ratings()["demo-cedar"]
        self.assertEqual(cedar["reading"], dict(at=cedar["reading"]["at"], rules=88, ai=62))
        self.assertEqual((cedar["fit"], cedar["match"], cedar["checks"][0]), (75, before["demo-cedar"]["match"], "Missing: Power BI"))
        self.assertEqual([(need["status"], need["quote"]) for need in cedar["requirements"]],
                         [("met", "Lean Six Sigma experience is required."), ("missing", "Power BI is required for weekly reporting.")])
        # The switch brings the scores of the written rules back, and so does the monthly limit.
        self.assertEqual(app.command({"action": "ai_switch", "on": False})["ratings"], before)
        self.assertEqual(app.command({"action": "ai_switch", "on": True})["ratings"]["demo-cedar"], cedar)
        budget.spend("gpt-6-luna", 50_000_000, 0)
        self.assertEqual(self.ratings(), before)

    def test_each_posting_is_read_once_and_the_board_stays_as_it_is(self):
        board = app.STATE.read_bytes()
        self.assertEqual(self.readings.status(), {"read": 0, "waiting": 4})  # also right after a start
        self.assertEqual(len(self.read_all()), len(self.state["jobs"]))
        self.assertEqual(self.read_all(), [])
        self.assertEqual(reading.Readings(self.folder, app.read, self.search).rows, self.readings.rows)
        self.assertEqual(app.STATE.read_bytes(), board)
        # A new posting on the board is read. A short one waits for its full text.
        new = dict(self.state["jobs"][0], id="new", title="Quality Lead")
        self.state["jobs"] += [new, dict(new, id="short", title="Teaser", description="Apply now")]
        self.assertNotIn("error", app.command({"action": "save", "state": self.state, "expected": 0}))
        self.assertEqual(len(self.read_all()), 1)

    def test_a_changed_cv_and_a_new_instruction_read_everything_again(self):
        self.read_all(found((7, "Lean Six Sigma experience", "must", "met", 15)))
        with patch.object(reading.d, "this_year", lambda: 2027.5):  # more years of experience are no new CV
            self.assertEqual(reading.Readings(self.folder, app.read, self.search).status()["waiting"], 0)
        known = reading.requirements.record(self.state["profile"], 2026)  # Python changes the order of the areas at every start
        with patch.object(reading.requirements, "record", return_value=dict(known, areas=dict(reversed(known["areas"].items())))):
            self.assertEqual(reading.Readings(self.folder, app.read, self.search).status()["waiting"], 0)
        app.command({"action": "save_skills", "lines": ["Tools: Power BI"], "expected": 0})
        self.assertEqual(self.readings.status(), {"read": 4, "waiting": 4})
        self.assertIn("reading", self.ratings()["demo-cedar"])  # the older reading counts until the new one is there
        self.assertEqual((len(self.read_all()), self.readings.status()), (4, {"read": 4, "waiting": 0}))
        with patch.object(reading, "VERSION", reading.VERSION + 1):
            self.assertEqual(reading.Readings(self.folder, app.read, self.search).status(), {"read": 0, "waiting": 4})

    def test_daily_results_that_are_not_excluded(self):
        job = dict(self.state["jobs"][0], stage="", id="")
        tiers = ("strong", "review", "nearby", "incomplete", "other", "excluded")
        self.search.reports["daily"] = {"at": "2026-12-28 08:00", "jobs": [dict(job, title=f"{tier.title()} role", tier=tier) for tier in tiers]}
        self.read_all()
        self.assertEqual([row["title"] for row in self.readings.rows.values()][4:], ["Strong role", "Review role", "Other role"])
        self.assertEqual({"version", "facts", "company", "title", "url", "at", "match", "fit", "tier", "must_haves", "dropped", "complete"},
                         set(next(iter(self.readings.rows.values()))))

    def test_the_daily_results_and_the_email_use_the_reading(self):
        self.assertEqual((app.search.reading.__func__, app.mail.ready.__func__), (reading.Readings.score, reading.Readings.ready))  # connected in app.py
        search = schedule.Search(self.folder, app.read)
        job = dict(self.state["jobs"][0], stage="", id="", new=True)
        def minutes_ago(count):
            return f"{schedule.clock() - timedelta(minutes=count):%Y-%m-%d %H:%M}"
        report = {"at": minutes_ago(5), "jobs": [job]}
        search.reports["daily"], readings = report, reading.Readings(self.folder, app.read, search)
        self.assertEqual(search.decorate(report)["jobs"][0]["scores"]["fit"], 88)
        search.reading = readings.score
        self.assertFalse(readings.ready(report))
        with patch.object(requests, "post", return_value=found((8, "Power BI", "must", "missing", 0))):
            while readings.step() == 2:
                pass
        self.assertEqual(search.decorate(report)["jobs"][0]["scores"]["fit"], 44)
        self.assertTrue(readings.ready(report))
        # The email never needs the model: not without AI, and not when the readings take too long.
        search.reports["daily"] = report = {"at": minutes_ago(2), "jobs": [dict(job, title="Quality Lead")]}
        self.assertFalse(readings.ready(report))
        with patch.object(reading, "clock", lambda: schedule.clock() + timedelta(minutes=29)):
            self.assertTrue(readings.ready(report))
        budget.switch(False)
        self.assertTrue(readings.ready(report))

    def test_it_rests(self):
        def rests(pause):
            with patch.object(requests, "post") as post:
                self.assertEqual(self.readings.step(), pause)
            post.assert_not_called()
        self.search.running = {"kind": "daily"}
        rests(60)
        self.search.running = None
        budget.switch(False)
        rests(60)
        budget.switch(True)
        budget.spend("gpt-6-luna", 40_000_000, 0)  # 4 of 5 dollars: the rest stays free for the drafts
        self.assertTrue(ai.enabled())
        rests(60)
        budget._count["usd"] = 0
        with patch.object(reading, "A_DAY", 0):
            rests(300)

    def test_a_failing_connection_breaks_nothing(self):
        with patch.object(requests, "post", side_effect=requests.ConnectionError()):
            for _ in range(4 * reading.TRIES):
                self.assertEqual(self.readings.step(), 900)
            self.assertEqual((self.readings.step(), self.readings.status()), (60, {"read": 0, "waiting": 0}))
        with patch.object(reading, "clock", lambda: datetime(2099, 1, 1)):  # the next day tries again
            self.assertEqual(len(self.read_all()), 4)
        for damaged in ("{", "[]", '{"a": 1}'):
            (self.folder / "readings.json").write_text(damaged)
            self.assertEqual(reading.Readings(self.folder, app.read, self.search).rows, {})

    def test_the_download_and_the_log(self):
        self.read_all(found((7, "Lean Six Sigma experience", "must", "met", 15)))
        self.assertEqual(len(app.command({"action": "readings"})["readings"]), 4)
        status = app.command({"action": "ai_status"})
        self.assertEqual((status["state"], status["read"], status["waiting"], status["limit"]), ("on", 4, 0, 5))
        # The log gets numbers only.
        self.assertTrue(all(str(call.args[0]).startswith("AI reading: 10 tokens in, 5 tokens out") for call in self.log.call_args_list))


if __name__ == "__main__":
    unittest.main()
