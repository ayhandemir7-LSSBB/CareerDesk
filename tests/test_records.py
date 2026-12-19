"""Private-board actions exercised on an isolated, temporary disk."""

import copy
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import app
from backend.discovery import rate


class Records(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        home = Path(tmp.name)
        for key, path in (("DATA", home), ("STATE", home / "desk.json")):
            mock = patch.object(app, key, path)
            mock.start()
            self.addCleanup(mock.stop)
        text = (
            "Own process excellence, AI adoption, operational excellence, lean six sigma, "
            "customer experience, governance and change management. Lead strategy, business cases, "
            "cross-functional program management and automation. "
        )
        self.applied = dict(
            id="1",
            company="Example",
            title="Senior Process Excellence Manager",
            location="Berlin",
            source="Employer",
            date="2026-02-01",
            url="",
            description=text + "German is mandatory.",
            note="Keep my notes",
            stage="applied",
            draft={"intro": "My edits"},
            fit="98",
            match="96",
            win="80",
            furthest=3,
            logChanges=[{"summary": "Interview", "on": "2026-02-03"}],
        )
        self.saved = dict(self.applied, id="2", description=text + "German is a plus.", stage="new", date="")
        self.partial = dict(self.applied, id="3", description="Short description", stage="interview")
        self.state = dict(
            version=1,
            boards="",
            profile=dict(
                head=["example"] * 4,
                points=["d"] * 4,
                sections=[["body", "body"]] * 20,
                intro="x",
                rules={"x": 1},
                example="x",
                themes=[{}] * 6,
            ),
            jobs=[self.applied, self.saved, self.partial],
        )
        app.store(copy.deepcopy(self.state), -1)

    def test_current_scores_are_derived(self):
        original = app.STATE.read_bytes()
        loaded = app.command({"action": "load"})
        ratings = loaded["ratings"]
        self.assertLessEqual(ratings["1"]["match"], 30)
        self.assertLessEqual(ratings["1"]["fit"], 39)
        for key in ("match", "fit", "win"):
            self.assertEqual(
                ratings["2"][key],
                rate(
                    {k: v for k, v in self.saved.items() if k not in ("id", "stage", "fit", "match", "win")}
                )[key],
            )
            self.assertIsInstance(ratings["3"][key], int)
        self.assertTrue(ratings["3"]["provisional"])
        self.assertFalse(ratings["3"]["full"])
        self.assertEqual(ratings["3"]["basis"], "partial")
        self.assertEqual(loaded, app.command({"action": "load"}))
        self.assertEqual(app.STATE.read_bytes(), original)
        self.assertEqual(loaded["state"]["jobs"], self.state["jobs"])
        changed = loaded["state"]
        changed["jobs"][1]["location"] = "Hamburg"
        saved = app.command(dict(action="save", expected=0, state=changed))
        self.assertLessEqual(saved["ratings"]["2"]["match"], 20)
        self.assertEqual(saved["ratings"], app.command(dict(action="load"))["ratings"])

    def test_partial_score_evidence_and_discovery_separation(self):
        for basis, fields in [
            ("title", dict(description="")),
            ("summary", dict(source="Archived summary")),
            ("partial", dict(snippet=True)),
            ("partial", dict(description="Short job summary.")),
        ]:
            with self.subTest(basis=basis):
                job = dict(self.saved, **fields)
                score = app.board_rating(job)
                self.assertEqual(score["basis"], basis)
                self.assertTrue(score["provisional"])
                self.assertFalse(score["full"])
                self.assertLessEqual(score["fit"], 62)
                self.assertEqual(score["recorded"], [])
                for key in ("match", "fit", "win"):
                    self.assertTrue(0 <= score[key] <= 100)
                self.assertEqual(score, app.command(dict(action="preview_posting", job=job))["scores"])
                self.assertEqual(score, app.board_rating(dict(job, note="German required", stage="rejected",
                                                              fit=0, win=0, match=0, draft=None)))
                listing = {k: v for k, v in job.items() if k not in ("id", "stage", "fit", "win", "match")}
                for key in ("match", "win"):
                    self.assertIsNone(rate(listing)[key])

    def test_provisional_workplace_rules(self):
        job = dict(self.partial, description="")
        base = app.board_rating(job)
        for phrase in ("German is a plus.", "German is optional.", "Working language is English."):
            result = app.board_rating(dict(job, description=phrase))
            for key in ("match", "fit", "win"):
                self.assertEqual(result[key], base[key])
        german = app.board_rating(dict(job, description="Fluent German required."))
        away = app.board_rating(dict(job, location="Munich"))
        self.assertLessEqual(german["match"], 30)
        self.assertLessEqual(away["match"], 20)
        for result in (german, away):
            self.assertLessEqual(result["fit"], 39)
            self.assertLessEqual(result["win"], 25)
        preferred = app.board_rating(dict(job, location="Munich preferred"))
        self.assertEqual(preferred["work"]["locationState"], "ok")

    def test_missing_role_and_upgrading_evidence(self):
        for title in ("", "TBD", "Position not named in email", "Unknown role", "–"):
            s = app.board_rating(dict(self.partial, title=title))
            self.assertEqual(s["basis"], "missing_title")
            self.assertFalse(s["provisional"])
            self.assertTrue(all(s[key] is None for key in ("match", "fit", "win")))
        before = app.read()
        changed = copy.deepcopy(before)
        changed["jobs"][2]["description"] = self.saved["description"]
        result = app.command(dict(action="save", expected=0, state=changed))
        upgraded = result["ratings"]["3"]
        self.assertTrue(upgraded["full"])
        self.assertFalse(upgraded["provisional"])
        self.assertEqual(upgraded, result["ratings"]["2"])
        self.assertEqual(app.read()["jobs"][2], dict(self.partial, description=self.saved["description"]))
        app.command(dict(action="trash", expected=1, id="3"))
        restored = app.command(dict(action="restore", expected=2, id="3"))
        self.assertEqual(restored["ratings"]["3"], upgraded)

    def test_trash_and_restore_preserve_history(self):
        for i, job in enumerate([self.applied, self.saved]):
            result = app.command(dict(action="trash", expected=2 * i, id=job["id"]))
            self.assertNotIn(job["id"], result["ratings"])
            self.assertNotIn(job, app.read()["jobs"])
            self.assertEqual(app.read()["trash"], [job])
            self.assertIn("error", app.command(dict(action="restore", expected=2 * i, id=job["id"])))
            reply = app.command(dict(action="restore", expected=2 * i + 1, id=job["id"]))
            self.assertIn(job["id"], reply["ratings"])
            self.assertEqual(app.read()["jobs"][0], job)
            self.assertFalse(app.read()["trash"])

    def test_only_trashed_record_can_be_purged(self):
        self.assertIn("error", app.command(dict(action="purge", expected=0, id="1")))
        self.assertIn("error", app.command(dict(action="trash", expected=0, id="missing")))
        data = app.read()
        data["jobs"].pop()
        self.assertIn("error", app.command(dict(action="save", expected=0, state=data)))
        app.command(dict(action="trash", expected=0, id="1"))
        log = app.command(
            dict(
                action="application_log",
                revision=1,
                format="csv",
                start="2026-01-01",
                end="2026-03-01",
                ids=["1"],
            )
        )
        self.assertIn("error", log)
        modified = app.read()
        modified.pop("trash")
        self.assertIn("error", app.command(dict(action="save", expected=1, state=modified)))
        result = app.command(dict(action="purge", expected=1, id="1"))
        self.assertEqual(result["state"]["trash"], [])
        self.assertEqual(app.read()["jobs"], [self.saved, self.partial])
        self.assertIn("error", app.command(dict(action="restore", expected=2, id="1")))
