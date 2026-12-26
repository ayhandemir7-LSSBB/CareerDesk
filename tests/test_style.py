"""Gradio writes the style rules out again from the browser's copy of style.css.

A shorthand with var() that another value of the same kind then changes gets lost on the way.
"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSS = (ROOT / "frontend/style.css").read_text(encoding="utf-8")


class Style(unittest.TestCase):
    def test_no_rule_that_gradio_would_lose(self):
        parts = "(top|right|bottom|left|width|style|color|size|weight)"
        lost = r"(?<![-\w])(border|background|margin|padding|font|outline):[^;{}]*var\([^{}]*[;{]\s*\1-" + parts + ":"
        self.assertEqual([found.group(0) for found in re.finditer(lost, CSS)], [])

    def test_sticky_bars_stay_in_view(self):
        self.assertIn(".gradio-container:has(#career-desk) { overflow:clip }", CSS)

    def test_fields_do_not_make_an_iphone_zoom(self):
        rule = "@media (pointer:coarse) { %s { font-size:16px!important } }"
        self.assertIn(rule % "#career-desk :is(input,textarea,select)", CSS)
        self.assertIn(rule % "input", (ROOT / "app.py").read_text(encoding="utf-8"), "The sign-in page has no style.css")


if __name__ == "__main__":
    unittest.main()
