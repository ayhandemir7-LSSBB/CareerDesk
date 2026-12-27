"""The assistant and the duplicate check with fake replies. No key, no network, no private data."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import requests

import app
from backend import ai

NAME = "Sam Taylor"
EMPTY = {"headline": None, "summary": None, "highlights": [], "skills": [], "letter": None, "outreach": None, "reply": ""}


def reply(answer, status=200, **changes):
    """An OpenAI answer in the real shape."""
    response = requests.Response()
    response.status_code = status
    data = {"status": "completed", "usage": {"input_tokens": 10, "output_tokens": 5}, "output": [
        {"type": "reasoning", "summary": []},
        {"type": "message", "content": [{"type": "output_text", "text": json.dumps(answer)}]}]}
    response._content = json.dumps({**data, **changes}).encode()
    return response


def request(comment="Shorter, please."):
    return {"open": "cover letter", "posting": "Company: Cedar Works\nCall Mia on\n030 1234567 or write to jobs@cedar.example",
            "career": "Service lead, 05/2021 - 06/2026, 10,000 cases, 0.75% rework", "evidence": "[returns] Faster returns",
            "must_haves": "- Returns in the Sam Taylor method: proven by [returns]\n- SAP: not proven",
            "fixed": "The summary must contain $5M.", "draft": "Letter:\nSincerely,\nSAM TAYLOR\nhttps://example.org/sam or sam-taylor.example",
            "keywords": "Missing but proven: SQL", "checks": "", "messages": [{"role": "user", "text": "Create both."}, {"role": "assistant", "text": "Done."},
                                       {"role": "user", "text": comment}]}


class TestAssistant(unittest.TestCase):
    def setUp(self):
        for mock in (patch.dict(os.environ, {"OPENAI_API_KEY": "test-only"}), patch("builtins.print")):
            mock.start()
            self.addCleanup(mock.stop)
        for key in ("OPENAI_BASE_URL", "OPENAI_MODEL"):
            os.environ.pop(key, None)

    def ask(self, answer, comment="Shorter, please."):
        with patch.object(requests, "post", return_value=answer) as post:
            return ai.chat(request(comment), NAME), post

    def test_request_keeps_personal_details_here(self):
        _, post = self.ask(reply(EMPTY))
        (url,), sent = post.call_args
        text = json.dumps(sent["json"], ensure_ascii=False)
        self.assertEqual(url, "https://api.openai.com/v1/responses")
        self.assertEqual((sent["json"]["model"], sent["json"]["store"]), ("gpt-6-luna", False))
        for secret in ("taylor", "@cedar", "1234567", "example.org", "test-only"):
            self.assertNotIn(secret, text.lower())
        for fact in ("05/2021 - 06/2026", "10,000 cases", "0.75%", "[name]", "[phone]", "[email]", "[link]"):
            self.assertIn(fact, text)
        self.assertEqual([m["role"] for m in sent["json"]["input"]], ["user", "user", "assistant", "user"])
        self.assertTrue(sent["json"]["input"][-1]["content"].endswith("My comment: Shorter, please."))
        facts = json.loads(sent["json"]["input"][0]["content"])
        self.assertEqual(list(facts), ["posting", "career", "evidence", "must_haves", "fixed"])
        self.assertIn("proven by [returns]\n- SAP: not proven", facts["must_haves"])

    def test_phone_numbers(self):
        for phone in ("+49 170 1234567", "0049 170 1234567", "030/12345678", "(030) 1234 567"):
            self.assertIn("[phone]", ai.private("Call " + phone, NAME), phone)
        for figure in ("2018 - 2026", "10,000 (2024 / 2025)", "0.75%", "05/2021", "01/02/2026", "$147,000,000"):
            self.assertEqual(ai.private(figure, NAME), figure)

    def test_note_for_the_caseworker(self):
        note = "Course at Contoso, 3 days. Sam Taylor wrote to mia@example.org and called +49 170 1234567."
        answer = {"german": "Ich habe einen Kurs \u2014 3 Tage \u2014 besucht.", "english": "I took a **course** in 2026."}
        with patch.object(requests, "post", return_value=reply(answer)) as post:
            result = ai.report_paragraph(note, NAME)
        sent = post.call_args.kwargs["json"]
        self.assertEqual(sent["input"], [{"role": "user", "content": "Course at Contoso, 3 days. [name] wrote to [email] and called [phone]."}])
        self.assertIs(sent["store"], False)
        self.assertEqual(result, {"german": "Ich habe einen Kurs, 3 Tage, besucht.", "english": "I took a course in 2026.", "check": ["2026"]})
        for note in ("  ", "x" * 2001):
            with self.assertRaises(ValueError), patch.object(requests, "post") as post:
                ai.report_paragraph(note, NAME)
            post.assert_not_called()

    def test_answer_is_ready_for_the_editor(self):
        result, _ = self.ask(reply({**EMPTY, "headline": "Lead \u00b7 Returns", "skills": ["Analysis:  SQL \u2014 Excel"], "highlights": [
            {"text": "Faster **returns**: cut the wait \u2014 two days", "sources": ["returns"]}],
            "letter": "Dear Cedar Works Hiring Team,\n\nIt works \u2014 well\u2011tested.\n\nSincerely,\n[Your name]", "outreach": "Hi [recipient],\n\nBest,\n[name]"}))
        self.assertEqual(result["highlights"], [{"text": "Faster returns: cut the wait, two days", "sources": ["returns"]}])
        self.assertTrue(result["letter"].endswith("It works, well-tested.\n\nSincerely,\nSam Taylor"))
        self.assertEqual((result["headline"], result["summary"], result["skills"]), ("Lead \u00b7 Returns", "", ["Analysis: SQL, Excel"]))
        self.assertEqual(result["outreach"], "Hi [recipient],\n\nBest,\nSam Taylor")

    def test_create_cannot_leave_a_document_out(self):
        def fields(**changes):
            with patch.object(requests, "post", return_value=reply(EMPTY)) as post:
                ai.chat({**request(), **changes}, NAME)
            return post.call_args[1]["json"]["text"]["format"]["schema"]["properties"]
        self.assertEqual(fields()["letter"], {"type": ["string", "null"]})
        both = fields(create=True)
        self.assertEqual((both["letter"], both["highlights"]["minItems"]), ({"type": "string"}, 4))
        self.assertEqual(list(both)[-1], "reply")  # written last, so it cannot promise a missing letter

    def test_word_counts_come_from_the_format_file(self):
        self.assertEqual(set(ai.LIMITS), {"Summary", "Highlight label", "Highlight text", "Letter"})
        self.assertTrue(all(0 < low < high for low, high in ai.LIMITS.values()))

    def test_every_problem_gets_a_short_message(self):
        refusal = [{"type": "message", "content": [{"type": "refusal", "refusal": "private detail"}]}]
        cases = [(reply({}, 401, error={"code": "bad", "message": "private detail"}), "rejected the key"), (reply({}, 429, error={"code": "x"}), "limit"),
                 (reply({}, 500, error={"code": None}), "not available"), (reply(EMPTY, status=200, output=refusal), "declined"),
                 (reply(EMPTY, output=[]), "not readable")]
        cut = reply(EMPTY)
        cut._content = cut._content.replace(b'"completed"', b'"incomplete"')
        page = requests.Response()
        page.status_code, page._content = 502, b"<html>private detail</html>"
        for answer, words in [*cases, (cut, "cut off"), (page, "not readable")]:
            with self.assertRaises(ValueError) as error:
                self.ask(answer)
            self.assertIn(words, str(error.exception))
            self.assertNotIn("private detail", str(error.exception))
        for problem, words in ((requests.Timeout(), "too long"), (requests.ConnectionError(), "reach")):
            with patch.object(requests, "post", side_effect=problem), self.assertRaisesRegex(ValueError, words):
                ai.chat(request(), NAME)

    def test_limits(self):
        long_chat = {**request(), "messages": [{"role": "user", "text": "x"}] * 31}
        with patch.object(requests, "post") as post:
            for bad in (long_chat, {**request(), "posting": "x" * 200_001}):
                with self.assertRaises(ValueError):
                    ai.chat(bad, NAME)
            post.assert_not_called()

    def test_docker_gets_every_new_file(self):
        root = Path(app.__file__).parent
        allowed = (root / ".dockerignore").read_text().splitlines()
        for name in ("backend/ai.py", "backend/budget.py", "backend/reading.py", "backend/assistant_prompt.md", "frontend/assistant.js"):
            self.assertIn("!" + name, allowed)
            self.assertTrue((root / name).is_file())


def role(key, company="Beispiel GmbH", title="Head of Operational Excellence", location="Berlin", stage="new", **more):
    return {"id": key, "company": company, "title": title, "location": location, "stage": stage, "date": "", "note": "",
            "source": "Employer", "url": "https://board.example/" + key, "description": "Text for " + key, **more}


class TestDuplicates(unittest.TestCase):
    def setUp(self):
        self.applied = role("applied", stage="applied", date="2026-12-03", url="https://jobs.beispiel.example/1111111")
        self.easy = [role("link", title="Operations Manager", url="https://jobs.beispiel.example/1111111"),
                     role("board"), role("legal", company="Beispiel SE", title="Head of Operational Excellence (m/w/d)")]
        self.hard = [role("german", title="Leiter Operational Excellence"), role("order", title="Operational Excellence Head"),
                     role("city", title="Head of Operational Excellence - Berlin"), role("short", title="Head of OpEx"),
                     role("unit", company="Beispiel Customer Service GmbH"), role("agency", company="Muster Personalberatung")]
        self.other = role("munich", location="Munich")
        self.jobs = [self.applied, *self.easy, *self.hard, self.other]

    def check(self, jobs, pairs=None):
        """Run the check. pairs() plays the model and gets the rows that were sent."""
        def post(url, **sent):
            self.sent = sent["json"]["input"][0]["content"]
            return reply({"pairs": pairs({row["row"]: row for row in json.loads(self.sent)})})
        key = {"OPENAI_API_KEY": "test-only"} if pairs else {"OPENAI_API_KEY": ""}
        with patch.dict(os.environ, key), patch.object(requests, "post", side_effect=post), patch("builtins.print"):
            result = ai.duplicates(jobs, NAME)
        return result, {m["id"]: m for m in result["marks"]}

    def test_rules_work_without_a_key(self):
        result, marks = self.check(self.jobs)
        self.assertEqual(set(marks), {"link", "board", "legal"})
        self.assertTrue(all(m["other"] == "applied" and m["applied"] for m in marks.values()))
        self.assertEqual((result["assistant"], result["checked"]), (None, 10))

    def test_model_finds_other_wording(self):
        def pairs(rows):
            number = {r["title"] + r["company"]: n for n, r in rows.items()}
            base = next(n for n, r in rows.items() if r["status"] == "applied")
            wrong = [(999, base), (base, base), (number["Quality LeadElm"], base)]  # no such row, itself, two applications
            return [{"saved": number[j["title"] + j["company"]], "other": base, "reason": "Same role \u2014 other wording."}
                    for j in self.hard] + [{"saved": a, "other": b, "reason": ""} for a, b in wrong]
        self.applied.update(note="Private note", draft={"letter": "Private letter"})
        result, marks = self.check([*self.jobs, role("old", company="Elm", title="Quality Lead", stage="rejected")], pairs)
        self.assertEqual(set(marks), {j["id"] for j in self.easy + self.hard})
        self.assertEqual(marks["german"]["reason"], "Same role, other wording.")
        self.assertTrue(result["assistant"])
        self.assertNotIn("Private", self.sent)
        self.assertNotIn("https", self.sent)

    def test_the_entry_with_more_work_stays(self):
        plain, drafted = role("a"), role("b", draft={"letter": "x"})
        _, marks = self.check([plain, drafted])
        self.assertEqual({k: (m["other"], m["applied"]) for k, m in marks.items()}, {"a": ("b", False)})
        _, marks = self.check([role("a"), role("b"), role("c")])
        self.assertEqual(len(marks), 2)
        _, marks = self.check([self.applied, role("old", stage="rejected"), role("gone", stage="dismissed")])
        self.assertEqual(marks, {})

    def test_a_failed_call_keeps_the_rules(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-only"}), patch.object(requests, "post", side_effect=requests.Timeout()):
            result = ai.duplicates(self.jobs, NAME)
        self.assertEqual(len(result["marks"]), 3)
        self.assertIn("too long", result["warning"])


class TestActions(unittest.TestCase):
    def setUp(self):
        home = tempfile.TemporaryDirectory()
        self.addCleanup(home.cleanup)
        for key, path in (("DATA", Path(home.name)), ("STATE", Path(home.name) / "desk.json")):
            mock = patch.object(app, key, path)
            mock.start()
            self.addCleanup(mock.stop)
        self.state = json.loads((Path(app.__file__).parent / "data" / "demo_board.json").read_text(encoding="utf-8"))
        self.state["jobs"] += [role("one"), role("two"), role("sent", stage="applied")]
        app.command({"action": "save", "state": self.state, "expected": -1})

    def test_only_saved_roles_can_be_removed_together(self):
        before = app.STATE.read_bytes()
        for ids, expected in ((["one", "sent"], 0), (["one", "missing"], 0), ([], 0), (["one"], 5)):
            self.assertIn("error", app.command({"action": "trash_saved", "ids": ids, "expected": expected}))
            self.assertEqual(app.STATE.read_bytes(), before)
        result = app.command({"action": "trash_saved", "ids": ["one", "two"], "expected": 0})
        self.assertEqual({j["id"] for j in result["state"]["trash"]}, {"one", "two"})
        self.assertIn("sent", {j["id"] for j in result["state"]["jobs"]})

    def test_only_the_skill_lines_of_the_cv_change(self):
        old = app.command({"action": "load"})["state"]
        result = app.command({"action": "save_skills", "lines": ["Operations: Lean", " Data & Tools:  SQL · Excel ", ""], "expected": 0})
        rows, sections = old["profile"]["sections"], result["state"]["profile"]["sections"]
        first = rows.index(["section", "SKILLS"]) + 1
        self.assertEqual(sections, [*rows[:first], ["skill", "Operations: Lean"], ["skill", "Data & Tools: SQL · Excel"], *rows[first + 4:]])
        self.assertEqual({**result["state"], "revision": 0, "profile": {**result["state"]["profile"], "sections": rows}}, old)
        saved = app.STATE.read_bytes()
        good = ["Operations: Lean"]
        for lines, expected, words in ((["No colon"], 1, "such as"), ([], 1, "such as"), (["Tools: " + "x" * 141], 1, "such as"), (good * 9, 1, "such as"),
                                       (["Tools: SQL \u2014 Excel"], 1, "em dashes"), (good, 0, "Reload")):
            self.assertIn(words, app.command({"action": "save_skills", "lines": lines, "expected": expected})["error"])
            self.assertEqual(app.STATE.read_bytes(), saved)
        with patch.object(app, "render", side_effect=ValueError("Page 2 overflows")):  # the CV must stay on two pages
            self.assertIn("overflows", app.command({"action": "save_skills", "lines": good, "expected": 1})["error"])
        self.assertEqual(app.STATE.read_bytes(), saved)

    def test_the_note_for_the_caseworker_stays_on_the_board(self):
        note = {"note": "Course", "german": "Kurs", "english": "Course"}
        app.command({"action": "save", "state": {**self.state, "caseworker": note}, "expected": 0})
        app.command({"action": "trash_saved", "ids": ["one"], "expected": 1})
        self.assertEqual(app.command({"action": "load"})["state"]["caseworker"], note)

    def test_the_chat_stays_hidden_without_a_key(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": ""}):
            self.assertIs(app.command({"action": "load"})["ai"], False)
            self.assertIn("needs an OpenAI key", app.command({"action": "chat", **request()})["error"])
            self.assertIn("needs an OpenAI key", app.command({"action": "report_paragraph", "note": "Course"})["error"])
            self.assertEqual({m["id"] for m in app.command({"action": "check_duplicates"})["marks"]}, {"one", "two"})
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-only"}):
            loaded = app.command({"action": "load"})
            self.assertIs(loaded["ai"], True)
            self.assertNotIn("test-only", json.dumps(loaded))


if __name__ == "__main__":
    unittest.main()
