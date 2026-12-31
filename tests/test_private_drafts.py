"""Fictional, offline checks for private drafting and minimal letter requests."""
import json
import tempfile
import unittest
from copy import deepcopy
from pathlib import Path
from unittest.mock import patch

import app
from backend import ai


class PrivateDraftTests(unittest.TestCase):
    def test_import_identity_atomicity_and_render(self):
        board = {"profile": {"head": ["Sam Taylor"]}}
        pack = {"format": "career-desk-private-v1", "studies": [
            {"title": "Original", "source": "Volume", "passages": ["A private example"]}],
            "cv": {"head": ["SAM TAYLOR", "Operations", "City", "Portfolio"],
                   "intro": "An operations leader specialising in improving service.",
                   "bullets": ["Planning: coordinated delivery.", "Quality: coached staff.",
                               "Service: redesigned triage."],
                   "sections": [["section", "EXPERIENCE"], ["bullet", "Led operations."],
                                ["page", ""], ["section", "CAREER TRAJECTORY"],
                                ["body", "Moved from analysis into programme delivery."],
                                ["section", "CERTIFICATIONS"], ["body", "Quality management."]]}}
        with tempfile.TemporaryDirectory() as folder, patch.object(app, "DATA", Path(folder)), \
                patch.object(app, "read", return_value=board):
            def install(p):
                return app.command({"action": "import_knowledge", "pack": p})
            self.assertEqual(install(pack), {"count": 1})
            self.assertEqual(app.private_knowledge(board), pack)
            self.assertIsNone(app.private_knowledge({"profile": {"head": ["Other"]}}))
            for key, value in (("bullets", ["Wrong count"]), ("head", ["Other", "A", "B", "C"]),
                               ("sections", []), ("intro", "x" * 5501)):
                bad = deepcopy(pack)
                bad["cv"][key] = value
                self.assertIn("error", install(bad))
                self.assertEqual(app.private_knowledge(board), pack)
            self.assertEqual(board, {"profile": {"head": ["Sam Taylor"]}})

    def test_free_text_cannot_reach_the_provider(self):
        with patch.object(ai, "enabled", return_value=True), patch.object(ai, "_ask") as ask:
            with self.assertRaisesRegex(ValueError, "Free-text"):
                ai.document_action({"messages": [{"text": "My private question", "role": "user"}]}, "Sam")
            ask.assert_not_called()

    def test_combined_and_ats_dispatch(self):
        for text in ("Create the CV and the cover letter for this posting.",
                     "Raise the ATS match of my CV. Keep the structure and the layout."):
            request = {"open": "CV", "messages": [{"text": text, "role": "user"}]}
            with patch.object(ai, "enabled", return_value=True), patch.object(ai, "chat") as chat:
                ai.document_action(request, "Sam")
                request["messages"].extend([{"role": "assistant", "text": "Draft"},
                                            {"role": "user", "text": "The app checked your text. Correct only these points and keep everything else:\n- Check the summary."}])
                ai.document_action(request, "Sam")
                self.assertEqual(chat.call_count, 2)

    def test_letter_only_allowlist_and_signature(self):
        request = dict(letterOnly=True, posting="Operations", draft="PRIVATE", messages=["PRIVATE"],
                       career="PRIVATE", examples=["Operations", "Programme delivery", "Coaching"])
        with patch.object(ai, "enabled", return_value=True), patch.object(ai, "_ask", return_value={"reply": "Draft", "letter": "Regards,\n[name]"}) as ask:
            result = ai.document_action(request, "Sam Taylor")
            self.assertEqual(set(result), {"letter", "reply"})
            self.assertIn("Sam Taylor", result["letter"])
            _, _, messages, schema = ask.call_args.args
            self.assertNotIn("PRIVATE", str(messages))
            self.assertEqual(set(json.loads(messages[0]["content"])), {"posting", "evidence"})
            self.assertEqual(set(schema["properties"]), {"letter", "reply"})
            for bad in (["a"] * 3, ["a", "b"], list("abcdef")):
                with self.assertRaises(ValueError):
                    ai.document_action({**request, "examples": bad}, "Sam Taylor")
            ask.assert_called_once()
