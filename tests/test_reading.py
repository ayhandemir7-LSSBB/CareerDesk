"""The monthly AI limit, its switch and the second reading. Fake replies, no key, no network, no private data."""
import json
import os
from datetime import datetime
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import requests

import app
from backend import ai, budget, reading
from tests.test_ai import reply

NAME = "Sam Taylor"
WORK = dict(process=True, ai=False, change=True, operations=True, level=True)
NOTE = {"german": "Ich habe einen Kurs besucht.", "english": "I took a course."}


def found(*rows, **more):
    return reply({"must_haves": [dict(zip(("quote", "status", "fact", "knock_out"), row)) for row in rows],
                  "work": WORK, "german": "not_stated", "german_quote": "", "complete": True, **more})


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


class TestSecondReading(PrivateFolder):
    def read_all(self, answer=None):
        """Look until nothing is waiting. Returns what was sent."""
        with patch.object(requests, "post", return_value=answer or found()) as post:
            while self.readings.step() == 2:
                pass
        return [call.kwargs["json"] for call in post.call_args_list]

    def test_name_contacts_and_notes_stay_here(self):
        self.state["jobs"][0].update(note="Secret note", description=self.state["jobs"][0]["description"] + "\nWrite to mia@cedar.example or +49 170 1234567, https://cedar.example/apply")
        self.state["profile"]["sections"] += [["body", "Sam Taylor, st@example.org, +49 170 1234567, built a tool"], ["foot", "taylor-portfolio.example"]]
        app.STATE.write_text(json.dumps(self.state))
        sent = self.read_all()
        text = json.dumps(sent, ensure_ascii=False)
        for secret in ("Taylor", "taylor", "example.org", "mia@", "1234567", "https://", "Secret note", "test-only"):
            self.assertNotIn(secret, text)
        self.assertTrue(all(body["store"] is False and body["model"] == "gpt-6-luna" for body in sent))
        facts = sent[0]["input"][0]["content"].splitlines()
        self.assertEqual(facts[:2], ["Facts from the CV:", "1 Paper Kite Supply  ·  Berlin"])
        self.assertTrue(any(line.endswith("Highest degree: bachelor") for line in facts))
        self.assertTrue(any(line.endswith("Quality management: 4 years") for line in facts))
        self.assertTrue(any(line.endswith("[name], [email], [phone], built a tool") for line in facts))

    def test_only_what_the_posting_and_the_cv_say_counts(self):
        facts = ["Coached team leads", "Used SQL to trace contacts"]
        posting = "You bring 5+ years in customer service.\nSQL is a must.\nA driving licence is required. You know Power BI."
        answer = found(("5+ years in customer service", "partly", 1, False), ("SQL is a must", "met", 2, False), ("sql is a must.", "met", 2, False),
                       ("A driving licence is required", "missing", 0, True), ("You know Power BI", "met", 9, False),
                       ("You have a doctorate", "missing", 0, True), german="optional", german_quote="German is a plus")
        with patch.object(requests, "post", return_value=answer):
            result = ai.read_must_haves("Service Lead", posting, facts, NAME)
        self.assertEqual([(row["quote"], row["status"], row["fact"], row["knock_out"]) for row in result["must_haves"]], [
            ("5+ years in customer service", "partly", "Coached team leads", False), ("SQL is a must", "met", "Used SQL to trace contacts", False),
            ("A driving licence is required", "missing", "", True), ("You know Power BI", "unproven", "", False)])
        self.assertEqual((result["dropped"], result["german"], result["german_quote"]), (2, "optional", ""))

    def test_each_posting_is_read_once_and_the_board_stays_as_it_is(self):
        board, ratings = app.STATE.read_bytes(), app.board_ratings(app.read())
        self.assertEqual(len(self.read_all()), len(self.state["jobs"]))
        self.assertEqual(self.read_all(), [])
        self.assertEqual(reading.Readings(self.folder, app.read, self.search).rows, self.readings.rows)
        self.assertEqual(app.STATE.read_bytes(), board)
        self.assertEqual(app.board_ratings(app.read()), ratings)
        # A new posting on the board is read. A short one waits for its full text.
        new = dict(self.state["jobs"][0], id="new", title="Quality Lead")
        self.state["jobs"] += [new, dict(new, id="short", title="Teaser", description="Apply now")]
        self.assertNotIn("error", app.command({"action": "save", "state": self.state, "expected": 0}))
        self.assertEqual(len(self.read_all()), 1)

    def test_daily_results_that_the_rules_do_not_exclude(self):
        job = dict(self.state["jobs"][0], stage="", id="")
        tiers = ("strong", "review", "nearby", "incomplete", "other", "excluded")
        self.search.reports["daily"] = {"at": "2026-12-28 08:00", "jobs": [dict(job, title=f"{tier.title()} role", tier=tier) for tier in tiers]}
        self.read_all()
        self.assertEqual([row["title"] for row in self.readings.rows.values()][4:], ["Strong role", "Review role", "Other role"])
        self.assertEqual({"company", "title", "url", "at", "match", "fit", "tier", "must_haves", "dropped", "work", "german", "german_quote", "complete"},
                         set(next(iter(self.readings.rows.values()))))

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
            self.assertEqual((self.readings.step(), self.readings.status()), (300, {"read": 0, "waiting": 0}))
        with patch.object(reading, "clock", lambda: datetime(2099, 1, 1)):  # the next day tries again
            self.assertEqual(len(self.read_all()), 4)
        (self.folder / "readings.json").write_text("{")
        self.assertEqual(reading.Readings(self.folder, app.read, self.search).rows, {})

    def test_the_screen_gets_one_reading_and_the_download_all(self):
        self.read_all(found(("quality", "met", 1, False)))
        self.assertEqual(app.command({"action": "reading", "id": "demo-cedar"})["reading"]["title"], self.state["jobs"][0]["title"])
        self.assertIn("error", app.command({"action": "reading", "id": "unknown"}))
        self.assertEqual(len(app.command({"action": "readings"})["readings"]), 4)
        status = app.command({"action": "ai_status"})
        self.assertEqual((status["state"], status["read"], status["waiting"], status["limit"]), ("on", 4, 0, 5))
        # The log gets numbers only.
        self.assertTrue(all(str(call.args[0]).startswith("AI reading: 10 tokens in, 5 tokens out") for call in self.log.call_args_list))


if __name__ == "__main__":
    unittest.main()
