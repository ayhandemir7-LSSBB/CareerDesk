"""The demo page has no Python behind it: demo/answers.js answers the screens in the browser.

So these tests ask both. The real app gets Sam's invented board and the demo gets what make_answers.py
prepared. The same questions must give the same answers.
"""
import base64
import io
import json
import re
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

from pypdf import PdfReader

from backend import discovery

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "demo"))
import make_answers  # noqa: E402

PREPARED = json.loads(make_answers.ANSWERS.read_text(encoding="utf-8"))
FILES = json.loads(make_answers.FILES.read_text(encoding="utf-8"))
STANDARD = PREPARED["search"]["prefs"]["filters"]
NOT_COMPARED = {"ai", "rank", "last", "hosted", "running", "mail", "prefs"}  # rank only orders equal scores
# Asks the demo one question after the other. Ten seconds pass between two questions, so a search is finished.
# The demo waits before each answer like a real server. Nobody watches here, so that wait is skipped.
ASK = """
globalThis.setTimeout = work => setImmediate(work);
const demo = require('./demo/answers.js')(JSON.parse(require('fs').readFileSync('data/demo_answers.json')));
let now = 1e12;
Date.now = () => now += 1e4;
(async () => {
  const answers = [];
  for (const question of JSON.parse(require('fs').readFileSync(0))) answers.push(await demo.command(question));
  process.stdout.write(JSON.stringify(answers));
})();
"""


def python(questions):
    with make_answers.real_app(make_answers.board()):
        for question in questions:
            if question["action"] == "search_now":
                make_answers.app.search.start("manual", question["filters"], sync=True)
                yield {}
            else:
                yield json.loads(json.dumps(make_answers.app.command(question)))


def demo(questions):
    run = subprocess.run(["node", "-e", ASK], input=json.dumps(questions), capture_output=True, text=True)
    if run.returncode:
        raise AssertionError(run.stderr)
    return json.loads(run.stdout)


def differences(real, shown, place):
    """Every place where the two answers differ."""
    if isinstance(real, dict) and isinstance(shown, dict):
        rows = [(real[key], shown.get(key, "missing"), f"{place}.{key}") for key in real if key not in NOT_COMPARED]
    elif isinstance(real, list) and isinstance(shown, list) and len(real) == len(shown):
        if place.endswith(".tags"):
            real, shown = sorted(real), sorted(shown)
        rows = [(*pair, f"{place}[{number}]") for number, pair in enumerate(zip(real, shown))]
    else:
        return [] if real == shown else [f"{place}: Python {str(real)[:150]}, demo {str(shown)[:150]}"]
    return [line for row in rows for line in differences(*row)]


@unittest.skipUnless(shutil.which("node"), "Needs Node.js")
class Demo(unittest.TestCase):
    maxDiff = 2000

    def compare(self, questions):
        problems = []
        for question, real, shown in zip(questions, python(questions), demo(questions), strict=True):
            if question["action"] != "search_now":
                problems += differences(real, shown, json.dumps(question)[:160])
        self.assertEqual(problems[:12], [])

    def test_prepared_answers_are_up_to_date(self):
        hint = "The rules or the texts changed. Run: python demo/make_answers.py"
        answers = make_answers.make_answers()
        self.assertEqual(differences(json.loads(json.dumps(answers)), PREPARED, "")[:12], [], hint)
        self.assertEqual(set(make_answers.make_files(answers)), set(FILES), hint)

    def test_board(self):
        first = [job["id"] for job in PREPARED["state"]["jobs"] if job["stage"] == "new"]
        self.compare([
            {"action": "load"}, {"action": "facts"}, {"action": "check_duplicates"},
            {"action": "trash", "id": first[0], "expected": 0}, {"action": "restore", "id": first[0], "expected": 1},
            {"action": "restore", "id": "demo-moss", "expected": 2}, {"action": "trash", "id": "demo-moss", "expected": 3},
            {"action": "purge", "id": "demo-moss", "expected": 4}, {"action": "trash_saved", "ids": first[:2], "expected": 5},
            {"action": "check_duplicates"}, {"action": "search_status", "kind": "daily"}])

    def test_search_finds_the_same_roles(self):
        sets = [{}, {"focus": []}, {"excludeJunior": False}, {"focus": [], "excludeJunior": False}, {"places": ["Remote in Europe"]},
                {"places": discovery.PLACES}, {"keywords": "manager, returns"}, {"focus": [], "keywords": "Linden, operations"}, {"keywords": "Äpfel"},
                {"companies": ["Linden Tools", "Brook Media"]}, {"focus": ["Process excellence"], "titles": ["Senior"]}]
        sets += [{"focus": [area]} for area in discovery.FOCUS] + [{"titles": [title]} for title in discovery.TITLES]
        sets += [{"focus": [area, "Continuous improvement"], "places": ["Germany"]} for area in ("Customer experience", "Quality & risk")]
        questions = [{"action": "search_status", "kind": "daily"}]
        for filters in sets:
            questions += [{"action": "search_now", "filters": {**STANDARD, **filters}}, {"action": "search_status", "kind": "manual"}]
        self.compare(questions)

    def test_feedback(self):
        def vote(company, reason):
            url = next(row["job"]["url"] for row in PREPARED["search"]["listings"] if row["job"]["company"] == company)
            return {"action": "search_feedback", "kind": "daily", "url": url, "reason": reason}

        self.compare([vote("Linden Tools", "Excellent recommendation"), vote("Swan Telecom", "Too technical"), vote("Maple Chemicals", "Wrong industry"),
                      vote("Quartz Mobility", "German required"), vote("Tern Airport Services", "Too junior"), vote("Maple Chemicals", ""),
                      vote("Linden Tools", ""), {"action": "search_status", "kind": "daily"}])

    def test_files(self):
        for question, content in FILES.items():
            kind = json.loads(question)[0]
            if kind in ("cv", "letter"):
                pages = PdfReader(io.BytesIO(base64.b64decode(content))).pages
                self.assertEqual(len(pages), {"cv": 2, "letter": 1}[kind])

    def test_every_action_of_the_screens_has_an_answer(self):
        screens = "".join(path.read_text(encoding="utf-8") for path in (make_answers.ROOT / "frontend").glob("*.js"))
        called = set(re.findall(r"\bapi\('(\w+)'", screens)) - {"career_images"}  # asked only with the private pictures
        answers = (make_answers.ROOT / "demo/answers.js").read_text(encoding="utf-8")
        self.assertGreater(len(called), 15)
        self.assertEqual([name for name in sorted(called) if not re.search(rf"^    (async )?{name}[(:]", answers, re.MULTILINE)], [])

    def test_only_invented_people_and_employers(self):
        text = make_answers.ANSWERS.read_text(encoding="utf-8")
        self.assertEqual(set(re.findall(r"https?://([^/\"\s]+)", text)), {"example.org"})
        self.assertEqual(set(re.findall(r"[\w.]+@[\w.]+\w", text)), {"sam.taylor@example.org"})
        real = {name.casefold() for name in discovery.BOARDS}
        self.assertFalse(real & {row["job"]["company"].casefold() for row in PREPARED["search"]["listings"]})


if __name__ == "__main__":
    unittest.main()
