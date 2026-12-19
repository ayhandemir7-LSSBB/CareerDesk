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
            self.assertIsNone(ratings["3"][key])
        self.assertEqual(loaded, app.command({"action": "load"}))
        self.assertEqual(app.STATE.read_bytes(), original)
        self.assertEqual(loaded["state"]["jobs"], self.state["jobs"])
        changed = loaded["state"]
        changed["jobs"][1]["location"] = "Hamburg"
        saved = app.command(dict(action="save", expected=0, state=changed))
        self.assertLessEqual(saved["ratings"]["2"]["match"], 20)
        self.assertEqual(saved["ratings"], app.command(dict(action="load"))["ratings"])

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
