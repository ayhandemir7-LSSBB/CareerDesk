"""Public and synthetic fixtures only. No account or network access required."""

import copy
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, MagicMock

import requests
from bs4 import BeautifulSoup
from backend import alerts, discovery as d, providers
from backend.jobs import resolve_public
from backend.schedule import Search, digest

BODY = (
    "Own operational excellence, lean six sigma, process improvement and automation. "
    "Lead AI adoption, customer experience, change management, governance, "
    "strategy and cross-functional program management for a manufacturing business. "
)
EN = "English is our working language."


def role(i=0, text=EN, loc="Berlin", **kwargs):
    j = d.row(
        "Test",
        "Senior Process Excellence Lead " + str(i),
        loc,
        "https://example.org/" + str(i),
        "Greenhouse",
        BODY + text,
        new=True,
        tags=["Process excellence"],
    )
    return dict(j, **kwargs)


def report(jobs):
    return dict(
        checked=len(jobs),
        at="2026-12-19 08:00",
        sources=[],
        jobs=jobs,
        baseline=True,
        kind="daily",
    )


class Eligibility(unittest.TestCase):
    def test_requirements(self):
        for phrase in (
            "Fluent German is required.",
            "You must speak German and English.",
            "German is a must.",
            "German-speaking team.",
            "C1 Deutsch in Wort und Schrift",
            "Du sprichst fließend Englisch und Deutsch.",
            "Native German required, French is a plus.",
            "German is mandatory and French would be a plus.",
            "You will conduct all client workshops in German.",
            "Fließende Deutschkenntnisse in Wort und Schrift. Englischkenntnisse von Vorteil.",
            "German optional. All meetings are in German.",
            "German as a working language.",
            "You communicate well in English and German (other languages are a plus).",
            "Sehr gute mündliche Ausdrucksfähigkeit in deutscher und englischer Sprache.",
            "Englisch B2 und Deutsch fließend.",
            "Exzellente Deutschkenntnisse (Polnischkenntnisse von Vorteil, aber nicht erforderlich)",
            "Fluent German (French is a plus)",
        ):
            with self.subTest(phrase=phrase):
                s = d.rate(role(text=EN + " " + phrase))
                self.assertEqual(s["work"]["languageState"], "blocked")
                self.assertLessEqual(s["match"], 30)
                self.assertLessEqual(s["fit"], 39)
                self.assertTrue(s["work"]["languageEvidence"])
        self.assertEqual(
            d.rate(role(title="German-speaking Process Lead"))["work"]["languageState"],
            "blocked",
        )

    def test_negations(self):
        for phrase in (
            "German is not required.",
            "German B2 preferred.",
            "No German required.",
            "Knowledge of German is a major advantage.",
            "German is a plus.",
            "Deutschkenntnisse sind von Vorteil.",
            "German is not a requirement.",
            "Fluent German not required.",
            "We comply with German employment law.",
            "Du beherrschst Englisch und im Idealfall auch Deutsch fließend.",
            "German and additional European languages are a plus.",
            "We support you with a German course.",
            "Fluent German and/or French is preferred.",
            "Deutschkenntnisse (von Vorteil)",
            "Languages (German or French are a plus)",
        ):
            with self.subTest(phrase=phrase):
                s = d.rate(role(text=EN + " " + phrase))
                self.assertEqual(s["work"]["languageState"], "ok")
                self.assertGreaterEqual(s["match"], 75)

    def test_a_lower_level_is_checked_not_excluded(self):
        for phrase, label in (
            ("German B1 is required.", "German B1 required"),
            ("Deutschkenntnisse (mind. B2) in Wort und Schrift.", "German B2 required"),
            ("English C1 and B2 German required.", "German B2 required"),
            ("Gute Polnischkenntnisse und Deutschkenntnisse (mindestens B2) oder sehr gute Deutschkenntnisse (Polnisch von Vorteil)", "German B2 required"),
            ("English and French and/or German speaker.", "Check the German level"),
            ("Fluent German (or French) required.", "Check the German level"),
            ("Near-native English and working knowledge of German.", "Check the German level"),
        ):
            with self.subTest(phrase=phrase):
                j = role(text=EN + " " + phrase)
                j["scores"] = d.rate(j)
                self.assertEqual(j["scores"]["work"]["languageState"], "review")
                self.assertEqual(j["scores"]["checks"][0], label)
                self.assertEqual(d.tier(j), "review")

    def test_unconfirmed(self):
        for text in (
            "",
            "Please send your CV in English.",
            "Fluent English.",
            "Find more English speaking jobs in Germany.",
        ):
            j = role(text=text)
            s = d.rate(j)
            self.assertEqual(s["work"]["languageState"], "unknown")
            for k in ("match", "fit", "win"):
                self.assertEqual(s[k], d.rate(role())[k])
            self.assertTrue(d.recommend(dict(j, scores=s)))
            self.assertIn(
                "Working language unconfirmed",
                digest(report([j]), "https://example.org")["html"],
            )

    def test_locations(self):
        for loc, extra, want in [
            ("Berlin hybrid", "", "ok"),
            ("Berlin or Munich", "", "ok"),
            ("Remote Europe", "", "review"),
            ("Remote Germany", "", "ok"),
            ("Germany · Remote", "", "ok"),
            ("Remote", "Candidates must live in Spain.", "blocked"),
            ("Remote EU", "Work from anywhere in Germany.", "ok"),
            ("Remote", "You must live in Belgium.", "review"),
            ("Potsdam", "", "nearby"),
            (
                "Munich, Germany · Remote",
                "Three days per week at the Munich office are mandatory.",
                "blocked",
            ),
            ("Germany, remote", "Office attendance required.", "review"),
            ("Hamburg", "", "blocked"),
            ("Berlin", "You must relocate to Frankfurt.", "blocked"),
            ("Berlin", "Three days at the Berlin office.", "ok"),
        ]:
            with self.subTest(loc=loc, extra=extra):
                s = d.rate(role(text=EN + " " + extra, loc=loc))
                self.assertEqual(s["work"]["locationState"], want)
                if want == "blocked":
                    self.assertLessEqual(s["match"], 20)
                elif want != "ok":
                    self.assertLessEqual(s["match"], 69)

    def test_saved_history(self):
        h = role(
            text="German is a must.",
            id="123",
            stage="applied",
            fit="87",
            win="45",
            match="93",
        )
        saved = copy.deepcopy(h)
        s = d.rate(h)
        self.assertEqual((s["match"], s["fit"], s["win"]), (93, 87, 45))
        self.assertEqual(saved, h)
        self.assertEqual(s["work"]["languageState"], "blocked")

    def test_duplicates(self):
        a = role(1, title="Operational Excellence Lead - German Speaking", loc="Munich")
        b = role(2, title="Operational Excellence Lead")
        self.assertFalse(d.identities(a) & d.identities(b))
        self.assertFalse(d.identities(b) & d.identities(role(3, title=b["title"], loc="Hamburg")))
        c = role(5, title=b["title"], ref="12", description="Different text")
        self.assertFalse(d.identities(c) & d.identities(dict(c, ref="13", url="https://example.org/6")))
        self.assertTrue(d.identities(c) & d.identities(dict(c, url=c["url"] + "/apply?utm_source=xyz")))

    def test_digest(self):
        items = [role(i) for i in range(14)] + [
            role(80, "German is a must."),
            role(81, loc="Munich"),
        ]
        msg = digest(report(items), "https://example.org")
        dom = BeautifulSoup(msg["html"], "html.parser")
        self.assertEqual(len(dom.find_all("a", string="Open posting")), 10)
        for part in ("html", "body"):
            self.assertNotIn("Lead 80", msg[part])
            self.assertNotIn("Lead 81", msg[part])
        empty = digest(
            report([role(text="German C1"), role(10, text="", loc="Europe Remote")]),
            "https://example.org",
        )
        self.assertIn("0 new matches", empty["subject"])
        self.assertIn("Check before applying", empty["html"])
        self.assertNotIn("Lead 0", empty["body"])

    def test_no_enrichment_cutoff(self):
        jobs = [role(i, ref=str(i), description="") for i in range(165)]

        def detail(j):
            return dict(j, description=BODY + EN)

        with (
            tempfile.TemporaryDirectory() as td,
            patch.object(d, "BOARDS", {"Test": ("Greenhouse", "test")}),
            patch.object(d, "REGIONAL", ()),
            patch.object(d, "feed", return_value=jobs),
            patch.object(d, "details", side_effect=detail) as call,
        ):
            s = Search(Path(td), lambda: {"jobs": []}, True)
            s.start("daily", sync=True)
            self.assertFalse(s.error)
            self.assertEqual(call.call_count, 165)
            self.assertTrue(all(j["description"] for j in s.reports["daily"]["jobs"]))
            s.start("daily", sync=True)
            self.assertEqual(call.call_count, 165)
            self.assertFalse(any(j["new"] for j in s.reports["daily"]["jobs"]))

    def test_feedback_and_recovery(self):
        j = role()
        with (
            tempfile.TemporaryDirectory() as td,
            patch.object(d, "run", side_effect=lambda *a: report([copy.deepcopy(j)])),
        ):
            s = Search(Path(td), lambda: {"jobs": []}, True)
            j["description"] = ""
            s.start("daily", sync=True)
            j["description"] = BODY + EN
            s.start("daily", sync=True)
            self.assertTrue(s.reports["daily"]["jobs"][0]["new"])
            v = s.feedback("daily", j["url"], "Wrong location")
            self.assertEqual(v["report"]["jobs"][0]["tier"], "excluded")
            s = Search(Path(td), lambda: {"jobs": []}, True)
            self.assertEqual(s.status("daily")["report"]["jobs"][0]["tier"], "excluded")
            self.assertEqual(s.feedback("daily", j["url"], "")["report"]["jobs"][0]["tier"], "strong")
            s.feedback("daily", j["url"], "Too technical")
            self.assertEqual(s.decorate(report([role(1)]))["jobs"][0]["scores"]["feedback"], -2)
            self.assertEqual(
                s.decorate(report([role(1, "German is a must.")]))["jobs"][0]["tier"],
                "excluded",
            )
            with self.assertRaises(ValueError):
                s.feedback("daily", "https://invalid", "Wrong location")


class RankTests(unittest.TestCase):
    def test_title_and_signal(self):
        for name in (
            "Senior Engineering Manager, AI",
            "Lead TA Operations",
            "Head of Engineering",
        ):
            j = role(title=name)
            self.assertFalse(d.recommend(dict(j, scores=d.rate(j))))
        for sentence in (
            "",
            "English is our corporate language.",
            "Nice to have:\nGerman fluency",
        ):
            j = role(text=sentence)
            self.assertTrue(d.recommend(dict(j, scores=d.rate(j))))
        j = role(text="Nice to have:\nSQL.\nRequirements:\nFluent German.")
        self.assertEqual(d.rate(j)["work"]["languageState"], "blocked")

    def test_cross_feed(self):
        original = role(description=(BODY + EN) * 4, ref="100")
        second = dict(original, url="https://example.org/2", ref="200")
        syndicated = dict(
            original,
            source="Arbeitnow",
            url="https://other.example/job",
            location="Berlin, Remote",
            ref="",
            description=(BODY + EN) * 4 + " Job board",
        )
        with (
            tempfile.TemporaryDirectory() as td,
            patch.object(d, "BOARDS", {"Test": ("Greenhouse", "test")}),
            patch.object(d, "REGIONAL", ("Arbeitnow",)),
            patch.object(
                d,
                "feed",
                side_effect=lambda name: [syndicated] if name == "Arbeitnow" else [original, second],
            ),
        ):
            result = d.run(Path(td), d.DEFAULT, [])
            self.assertEqual(len(result["jobs"]), 2)
            self.assertEqual(result["duplicates"], 1)


class Imports(unittest.TestCase):
    def test_workday(self):
        url = "https://gea.wd3.myworkdayjobs.com/GEACareers/job/Berlin/Test-Lead_JR-0041684-1/apply"
        with (
            patch.object(providers, "allowed", side_effect=ValueError("no")),
            patch.object(
                d,
                "get",
                return_value={
                    "jobPostingInfo": {
                        "title": "Test Lead",
                        "location": "Berlin",
                        "jobDescription": BODY,
                    }
                },
            ) as get,
        ):
            r = resolve_public(url)
            self.assertNotIn("/apply", r["url"])
            self.assertEqual(r["location"], "Berlin")
            self.assertIn("/wday/cxs/gea/GEACareers/job/Berlin/", get.call_args.args[0])
        with (
            patch.object(providers, "allowed", side_effect=ValueError("no")),
            patch.object(d, "get", side_effect=requests.Timeout()),
        ):
            r = resolve_public(url)
            self.assertTrue(r["snippet"])
            self.assertIsNone(d.rate(r)["match"])
            self.assertIn("job=JR-0041684", r["url"])

    def test_safety(self):
        # Look-alike names never reach a connector. test_job_links.py covers public pages.
        with patch.object(requests, "get") as get, patch("socket.getaddrinfo", side_effect=OSError()):
            for url in (
                "https://127.0.0.1/x",
                "https://example.org/x",
                "https://stepstone.de.evil.test/jobs/view/1",
                "https://gea.wd3.myworkdayjobs.com.bad.test/GEA/job/Berlin/test",
                "https://user@jobs.sap.com/job/1",
                "http://jobs.sap.com/job/1",
                "https://jobs.sap.com:9999/job/1",
                "https://jobs.sap.com/../admin",
            ):
                with self.assertRaises(ValueError, msg=url):
                    resolve_public(url)
            get.assert_not_called()

    def test_personio(self):
        raw = (
            b"<workzag-jobs><position><id>11</id><name>Test Lead</name><office>Berlin</office><jobDescriptions><jobDescription><value>"
            + BODY.encode()
            + b"</value></jobDescription></jobDescriptions></position></workzag-jobs>"
        )
        with patch.object(d, "download", return_value=raw):
            self.assertEqual(
                resolve_public("https://test.jobs.personio.de/job/11?language=en")["location"],
                "Berlin",
            )

    def test_successfactors_and_schema(self):
        src = b"<rss><channel><item><title>Lead</title><link>https://jobs.bostonscientific.com/job/Berlin-Test/</link><location>Berlin</location></item></channel></rss>"
        with (
            patch.object(providers, "allowed"),
            patch.object(d, "download", return_value=src),
        ):
            self.assertEqual(next(d.feed("Boston Scientific"))["location"], "Berlin")
        doc = b'<script type="application/ld+json">{"@graph":[{"@type":"JobPosting","title":"AI Lead","description":"Example","jobLocationType":"TELECOMMUTE","applicantLocationRequirements":{"name":"Germany"}}]}</script>'
        j = providers.page_data(doc, "https://careers.oracle.com/job/11", "Oracle")
        self.assertEqual(j["location"], "Germany, Remote")

    def test_alerts(self):
        url = "https://www.stepstone.de/stellenangebote--AI-Lead-Berlin-Example--12345-inline.html?token=private"
        raw = ('Content-Type: text/html; charset=utf-8\n\n<a href="' + url + '">AI Lead</a>').encode()
        with patch.dict(os.environ, {}, clear=True):
            self.assertFalse(alerts.configured())
            self.assertNotIn("Forwarded alerts", providers.optional_sources())
        lead = next(alerts.parse_message(raw))
        self.assertNotIn("private", lead["url"])
        self.assertEqual(
            (lead["title"], lead["location"], lead["company"]),
            ("AI Lead", "Berlin", "Example"),
        )
        self.assertTrue(lead["snippet"])
        self.assertFalse(d.rate(lead)["full"])
        with patch.object(requests, "get") as get:
            self.assertTrue(resolve_public(url)["snippet"])
            r = resolve_public(url, [report([role(company="Example", title="AI Lead")])])
            self.assertIn("excellence", r["description"])
            get.assert_not_called()
        for u in [
            "https://www.linkedin.com/comm/jobs/view/123",
            "https://de.indeed.com/viewjob?jk=123",
            "https://www.glassdoor.de/job-listing/role.htm?jl=123",
        ]:
            self.assertTrue(alerts.extract(u, "Operations Manager", "Berlin")["snippet"])

    def test_mailbox_read_only(self):
        raw = b'Content-Type: text/html\n\n<a href="https://www.linkedin.com/jobs/view/123">AI Lead at Example</a>'
        box = MagicMock()
        box.select.return_value = ("OK", [])
        box.uid.side_effect = [("OK", [b"4"]), ("OK", [(b"", raw)])]
        env = {k: "test" for k in alerts.REQUIRED}
        env["DESK_ALERTS_DEDICATED"] = "yes"
        with (
            patch.dict(os.environ, env),
            patch.object(alerts.imaplib, "IMAP4_SSL") as server,
        ):
            server.return_value.__enter__.return_value = box
            self.assertEqual(next(iter(list(alerts.messages())))["company"], "Example")
            box.select.assert_called_once_with("INBOX", readonly=True)
            self.assertIn("BODY.PEEK", box.uid.call_args.args[-1])

    def test_paste(self):
        j = providers.from_text(
            "Company: Example\nTitle: Process Excellence Lead\nLocation: Berlin\n" + BODY + EN
        )
        self.assertEqual(j["company"], "Example")
        self.assertEqual(j["title"], "Process Excellence Lead")
        self.assertGreaterEqual(d.rate(j)["match"], 75)
        with self.assertRaises(ValueError):
            providers.ocr("not a valid image")


class SourceHistory(unittest.TestCase):
    def test_weekly_unique_counts(self):
        j = role(originSource="Test")
        with (
            tempfile.TemporaryDirectory() as td,
            patch.object(
                d,
                "run",
                side_effect=lambda *a: dict(
                    report([copy.deepcopy(j)]), sources=[dict(name="Test", status="ok")]
                ),
            ),
        ):
            s = Search(Path(td), lambda: {"jobs": []}, True)
            s.start("daily", sync=True)
            self.assertFalse(s.error)
            self.assertEqual(
                s.reports["daily"]["sources"][0]["week"],
                {"new": 1, "strong": 1, "complete": 1, "runs": 1},
            )
            s.start("manual", sync=True)
            self.assertNotIn("week", s.reports["manual"]["sources"][0])


class ImportCache(unittest.TestCase):
    def test_only_complete_imports_are_cached(self):
        from backend.jobs import import_posting

        url = "https://example.org/job"
        with (
            tempfile.TemporaryDirectory() as td,
            patch(
                "backend.jobs.resolve_public",
                side_effect=[role(description="", snippet=True), role()],
            ) as get,
        ):
            s = Search(Path(td), lambda: {"jobs": []}, True)
            self.assertTrue(import_posting(url, s)["snippet"])
            self.assertTrue(import_posting(url, s)["description"])
            self.assertTrue(import_posting(url, s)["cachedImport"])
            self.assertEqual(get.call_count, 2)


class PreferenceTests(unittest.TestCase):
    def test_preferred_language_neutral_from_selection_to_email(self):
        for phrase in (
            "Fluent German is a plus.",
            "German B2 preferred.",
            "Good to have: German.",
            "Preferred qualifications:\nFluent German",
            "C1 German is a bonus.",
            "German and English preferred.",
            "B2 German would be great.",
            "Fluent German and French are a plus.",
            "Ideal: German is advantageous.",
            "Fließende Deutschkenntnisse sind kein Muss.",
            "German is optional, English is required.",
            "Proficiency in German would be great to have.",
            "Deutschkenntnisse sind nicht zwingend erforderlich.",
            "",
        ):
            with self.subTest(phrase=phrase):
                hit = d.match(role(text=phrase), d.DEFAULT)
                baseline = d.match(role(text=""), d.DEFAULT)
                self.assertEqual(hit["rank"], baseline["rank"])
                hit["scores"] = d.rate(hit)
                for k in ("match", "fit", "win"):
                    self.assertEqual(hit["scores"][k], d.rate(baseline)[k])
                self.assertTrue(d.recommend(hit))
                self.assertIn(hit["url"], digest(report([hit]), "https://example.org")["body"])

    def test_location_preference_does_not_veto(self):
        for loc, phrase in [
            ("Munich", "Munich preferred. Work from anywhere in Germany."),
            ("Hamburg", "We prefer candidates based in Hamburg."),
            ("Remote Germany", "Three days a week at the Munich office are optional."),
            ("Munich preferred", ""),
            ("Hamburg", "We prefer someone based in Hamburg."),
            ("Munich", "You must live in Munich or Berlin."),
            ("Munich", "Preferred location: Munich."),
            ("Munich", "Work from our Berlin or Munich offices."),
            ("Hamburg", "You must be based in Hamburg or work remotely from Germany."),
            ("Hamburg", "Remote work from Germany is possible."),
            ("Munich", "Relocation to Munich is not required."),
            ("Frankfurt", "Idealerweise wohnst du in Frankfurt."),
            ("Remote Germany", "Two days at the Hamburg office would be nice to have."),
        ]:
            with self.subTest(phrase=phrase):
                j = d.match(role(text=phrase, loc=loc), d.DEFAULT)
                self.assertIsNotNone(j)
                j["scores"] = d.rate(j)
                for k in ("match", "fit", "win"):
                    self.assertEqual(j["scores"][k], d.rate(role(loc="Remote Germany"))[k])
                self.assertTrue(d.recommend(j))
                self.assertIn(j["url"], digest(report([j]), "https://example.org")["body"])

    def test_binding_rules_win(self):
        for loc, phrase in [
            (
                "Berlin",
                "German would be helpful. All customer workshops are in German.",
            ),
            ("Berlin", "German mandatory, English a plus."),
            ("Remote Germany", "Munich preferred. You must relocate to Munich."),
            ("Berlin", "German optional. You must be based in Hamburg."),
            (
                "Remote Germany",
                "Two days in the Hamburg office are required. German is a bonus.",
            ),
            ("Munich", "Remote work from Germany is not possible."),
            ("Munich", "German is a plus. Our office has free coffee."),
            ("Remote Germany", "Wohnsitz in Hamburg ist erforderlich."),
            (
                "Remote Germany",
                "Relocation to Munich is optional but weekly attendance is required in Munich.",
            ),
        ]:
            with self.subTest(phrase=phrase):
                j = role(text=phrase, loc=loc)
                j["scores"] = d.rate(j)
                self.assertEqual(d.tier(j), "excluded")
                self.assertNotIn(j["url"], digest(report([j]), "https://example.org")["body"])

    def test_irrelevant_preferences(self):
        for phrase in (
            "Experience with value-based selling is a plus.",
            "Microsoft Office skills preferred.",
            "Preferred location for salary ranges.",
            "25 vacation days plus public holidays.",
            "Fluent German is a plus, the Munich office provides coffee.",
        ):
            with self.subTest(phrase=phrase):
                self.assertIsNone(d.match(role(text=phrase, loc="Munich"), d.DEFAULT))
