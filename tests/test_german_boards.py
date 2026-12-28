"""StepStone and Arbeitsagentur with recorded response shapes. No live requests or real keys."""

import json
import os
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

import requests

from backend import discovery as d
from backend import german_boards as g
from backend import providers

KEY = {"FIRECRAWL_API_KEY": "test-key"}
FRIDAY, SATURDAY, MONDAY = date(2026, 12, 18), date(2026, 12, 19), date(2026, 12, 21)
BODY = "Lead process excellence and continuous improvement with Lean Six Sigma across our teams. " * 5
AD = "https://www.stepstone.de/stellenangebote--Example-Berlin-Example-GmbH--{}-inline.html"
PAGE = "https://www.arbeitsagentur.de/jobsuche/jobdetail/"


def agency_job(number="10000-1-S", title="Process Excellence Manager", firm="Beispiel GmbH", towns=("Berlin",)):
    return {
        "stellenangebotsTitel": title,
        "stellenlokationen": [{"adresse": {"plz": "10117", "ort": x, "land": "DEUTSCHLAND"}} for x in towns],
        "veroeffentlichungszeitraum": {"von": "2026-12-18"},
        "firma": firm,
        "referenznummer": number,
    }


def stepstone_job(number, title="Process Excellence Lead", firm="Example GmbH", snippet="Short summary."):
    return {
        "company": firm,
        "date_posted": "2026-12-17T16:03:06.727Z",
        "id": str(number),
        "location": "Berlin, hybrid",
        "match": "main",
        "snippet": snippet,
        "title": title,
        "url": AD.format(number),
    }


def lead(number, source=g.STEPSTONE, **fields):
    url = AD.format(number) if source == g.STEPSTONE else PAGE + str(number)
    job = d.row("Example " + str(number), "Process Excellence Lead", "Berlin", url, source, "Short.", snippet=True)
    return {**job, "rank": 20, "tags": [], **fields}


class Reply:
    def __init__(self, data, status=200):
        self.data, self.status_code = json.dumps(data).encode(), status

    def __enter__(self):
        return self

    def __exit__(self, *_):
        pass

    def iter_content(self, _):
        yield self.data


class GermanBoards(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.match = lambda j: d.match(j, d.options({}))
        self.on(FRIDAY)

    def on(self, day):
        p = patch.object(g, "today", return_value=day)
        p.start()
        self.addCleanup(p.stop)

    def complete(self, jobs, saved=()):
        g.complete(self.root, jobs, list(saved), self.match)
        return jobs

    def test_stepstone_needs_a_key(self):
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(providers.optional_sources(), ["Jobicy", g.AGENCY])
            with patch.object(g, "firecrawl") as paid:
                self.complete([lead(1000001)])
            paid.assert_not_called()
        with patch.dict(os.environ, KEY, clear=True):
            self.assertIn(g.STEPSTONE, providers.optional_sources())

    def test_docker_build_includes_every_backend_module(self):
        root = Path(g.__file__).parents[1]
        allowed = (root / ".dockerignore").read_text().split()
        for module in (root / "backend").glob("*.py"):
            self.assertIn("!backend/" + module.name, allowed)

    def test_agency_search(self):
        pages = [{"maxErgebnisse": 0}] * len(g.AGENCY_WORDS)
        pages[0] = {
            "maxErgebnisse": 3,
            "ergebnisliste": [
                agency_job(towns=("Hamburg", "Berlin")),
                agency_job("../bad"),
                agency_job("10000-2-S"),
            ],
        }
        pages[1] = {"maxErgebnisse": 1, "ergebnisliste": [agency_job()]}
        with patch.object(requests, "request", side_effect=[Reply(x) for x in pages]) as call:
            jobs = list(d.feed(g.AGENCY))
        self.assertEqual([j["url"] for j in jobs], [PAGE + "10000-1-S", PAGE + "10000-2-S"])
        self.assertEqual(jobs[0]["location"], "Berlin, Hamburg")
        self.assertEqual((jobs[0]["company"], jobs[0]["published"]), ("Beispiel GmbH", "2026-12-18"))
        self.assertTrue(self.match(jobs[0]))
        sent = [c.kwargs["params"]["was"] for c in call.call_args_list]
        self.assertEqual(sent, list(g.AGENCY_WORDS))
        self.assertFalse(call.call_args.kwargs["allow_redirects"])

    def test_agency_format_change_is_a_failure(self):
        with patch.object(requests, "request", return_value=Reply({"maxErgebnisse": 40, "renamed": []})):
            self.assertRaises(ValueError, list, d.feed(g.AGENCY))
        with patch.object(requests, "request", return_value=Reply({}, 403)):
            self.assertRaises(ValueError, list, d.feed(g.AGENCY))

    def test_agency_page_text(self):
        posting = {
            "@type": "JobPosting",
            "title": "Lead",
            "description": BODY,
            "hiringOrganization": {"name": "Beispiel GmbH"},
        }
        page = '<script type="application/ld+json">' + json.dumps(posting) + "</script>"
        with patch.object(providers, "allowed") as rules, patch.object(d, "download", return_value=page.encode()):
            self.assertEqual(g.agency_text(PAGE + "10000-1-S"), BODY.strip())
            rules.assert_called_once_with(g.AGENCY_SITE, "/jobsuche/jobdetail/10000-1-S")
        other = "<h1>Hinweis</h1><main>" + "Diese Seite enthält keine Stellenanzeige. " * 9 + "</main>"
        with patch.object(providers, "allowed"), patch.object(d, "download", return_value=other.encode()):
            self.assertEqual(g.agency_text(PAGE + "10000-1-S"), "")

    def test_stepstone_search(self):
        found = {"jobs": [stepstone_job(1000001, firm="Example GmbH_2026-12-23-21:48:29.346"), dict(stepstone_job(1000002), url="https://example.org/1")]}
        reply = Reply({"data": {"alexandria": [{"data": found}, {"data": found}, {"data": {"jobs": []}}]}})
        with patch.dict(os.environ, KEY), patch.object(requests, "request", return_value=reply) as call:
            jobs = list(g.search(g.STEPSTONE))
        self.assertEqual([j["url"] for j in jobs], [AD.format(1000001)])
        self.assertEqual(jobs[0]["company"], "Example GmbH")
        self.assertTrue(jobs[0]["snippet"])
        call.assert_called_once()
        self.assertEqual(call.call_args.args, ("POST", "https://api.firecrawl.dev/v2/scrape"))
        self.assertEqual(call.call_args.kwargs["headers"]["Authorization"], "Bearer test-key")
        self.assertFalse(call.call_args.kwargs["allow_redirects"])
        tools = call.call_args.kwargs["json"]["alexandria"]
        self.assertEqual([x["options"]["keyword"] for x in tools], list(g.stepstone_words()))

    def test_stepstone_words_take_turns(self):
        days = [date(2026, 12, day) for day in (17, 18, 21, 22, 23)]  # A weekend in between.
        with patch.object(g, "today", side_effect=days):
            asked = [g.stepstone_words() for _ in days]
        for first, second in zip(asked, asked[1:]):  # Two working days cover every word.
            self.assertEqual(set(first + second), set(g.STEPSTONE_WORDS))
        self.assertEqual({len(set(words)) for words in asked}, {5})
        ads, longest_month = g.PAID_ADS_PER_DAY, 23  # Working days.
        self.assertLessEqual(5 * (len(asked[0]) + ads) * longest_month, 1000)  # Free credits a month.
        friday = g.stepstone_words()
        self.on(SATURDAY)
        self.assertEqual(g.stepstone_words(), friday)

    def test_results_of_the_other_words_stay_for_a_week(self):
        def answer(calls):  # One ad per word, with a new number every day.
            words = [g.STEPSTONE_WORDS.index(options["keyword"]) for _, options in calls]
            return [{"data": {"jobs": [stepstone_job(g.today().day * 100000 + i)]}} for i in words]

        counts = []
        with (
            patch.object(g, "firecrawl", side_effect=answer),
            patch.object(providers, "optional_sources", return_value=[g.STEPSTONE]),
        ):
            # A word that is asked again replaces its old ad. After a longer break nothing old is left.
            for day in (MONDAY, date(2026, 12, 22), date(2026, 12, 23), date(2026, 12, 31)):
                self.on(day)
                rows = d.cache_rows(self.root, g.STEPSTONE, d.time.time() + 86400)[0]
                self.assertEqual(len({j["url"] for j in rows}), len(rows))
                counts.append(len(rows))
        self.assertEqual(counts, [5, 8, 8, 5])

    def test_paid_search_is_cached_and_not_repeated(self):
        cache = self.root / "sources"
        rows = [lead(1000001)]
        with patch.dict(os.environ, KEY), patch.object(providers, "additional", return_value=rows) as paid:
            with patch.object(providers, "optional_sources", return_value=[g.STEPSTONE]):
                now = d.time.time()
                self.assertFalse(d.cache_rows(cache, g.STEPSTONE, now)[1])
                self.assertTrue(d.cache_rows(cache, g.STEPSTONE, now + 19 * 3600)[1])
                self.assertFalse(d.cache_rows(cache, g.STEPSTONE, now + 21 * 3600)[1])
                self.on(SATURDAY)
                self.assertTrue(d.cache_rows(cache, g.STEPSTONE, now + 60 * 3600)[1])
            self.assertEqual(paid.call_count, 2)
        with (
            patch.dict(os.environ, KEY),
            patch.object(providers, "optional_sources", return_value=[g.STEPSTONE]),
            patch.object(requests, "request", side_effect=requests.ReadTimeout("slow")) as call,
        ):
            self.assertRaises(ValueError, d.cache_rows, self.root / "empty", g.STEPSTONE, 0)
            call.assert_called_once()

    def test_one_failed_stepstone_search_is_partial(self):
        reply = [{"data": {"jobs": [stepstone_job(1000001)]}}, {"error": {"code": "x"}}, {"data": {"jobs": []}}]
        with (
            patch.object(g, "firecrawl", return_value=reply),
            patch.object(providers, "optional_sources", return_value=[g.STEPSTONE]),
        ):
            rows, reused, partial = d.cache_rows(self.root, g.STEPSTONE, 0)
        self.assertEqual((len(rows), reused, partial), (1, False, True))

    def test_paid_ads_have_a_daily_limit(self):
        def ads(calls):
            return [{"data": {"description": "## Role\n\n**Lead** " + BODY}} for _ in calls]

        with patch.dict(os.environ, KEY), patch.object(g, "firecrawl", side_effect=ads) as paid:
            jobs = self.complete([lead(1000000 + i, rank=i) for i in range(5)])
            self.assertEqual([j["snippet"] for j in jobs], [True, True, False, False, False])
            self.assertTrue(jobs[4]["description"].startswith("Role\nLead Lead process"))
            self.assertTrue(d.rate(jobs[4])["full"])
            again = self.complete([lead(1000000 + i, rank=i) for i in range(5)])
            self.assertEqual([j["snippet"] for j in again], [True, True, False, False, False])
            self.assertEqual(paid.call_count, 1)
            self.on(SATURDAY)
            self.complete([lead(1000000 + i, rank=i) for i in range(5)])
            self.assertEqual(paid.call_count, 1)
            self.on(MONDAY)
            later = self.complete([lead(1000000 + i, rank=i) for i in range(5)])
            self.assertFalse(any(j["snippet"] for j in later))
            self.assertEqual([len(c.args[0]) for c in paid.call_args_list], [3, 2])

    def test_paid_ads_skip_what_is_known_or_excluded(self):
        saved = [d.row("Example 1000001", "Process Excellence Lead", "Berlin", AD.format(1000001), "Manual")]
        jobs = [lead(1000001), lead(1000002, description="Fluent German required."), lead(1000003)]
        with patch.dict(os.environ, KEY), patch.object(g, "firecrawl", return_value=[{"error": {}}]) as paid:
            self.complete(jobs, saved)
            paid.assert_called_once_with([("jobs/get_job", {"job_id": "1000003"})])
            self.assertTrue(all(j["snippet"] for j in jobs))
            self.complete(jobs, saved)
            self.assertEqual(paid.call_count, 2)  # A failed read is not remembered as an empty ad.

    def test_free_copy_comes_before_a_paid_ad(self):
        free = lead("10000-1-S", g.AGENCY, company="Beispiel GmbH")
        paid_lead = lead(1000001, company="Beispiel")
        with (
            patch.dict(os.environ, KEY),
            patch.object(g, "agency_text", return_value=BODY) as page,
            patch.object(g, "firecrawl") as paid,
        ):
            self.complete([free, paid_lead])
            paid.assert_not_called()
            self.assertEqual(paid_lead["url"], free["url"])
            self.assertFalse(paid_lead["snippet"])
            self.complete([lead("10000-1-S", g.AGENCY)])
            page.assert_called_once()

    def test_errors_keep_the_leads(self):
        jobs = [lead(1000001), lead("10000-1-S", g.AGENCY)]
        with (
            patch.dict(os.environ, KEY),
            patch.object(g, "agency_text", side_effect=requests.ConnectionError()),
            patch.object(requests, "request", side_effect=requests.ConnectionError("no route")),
        ):
            self.complete(jobs)
        self.assertTrue(all(j["snippet"] for j in jobs))
        self.assertFalse((self.root / "full-ads.json").exists())

    def test_full_scan(self):
        rows = {
            g.AGENCY: [d.row("Beispiel GmbH", "Process Excellence Lead", "Berlin", PAGE + "1-S", g.AGENCY, snippet=True)],
            g.STEPSTONE: [d.row("Example", "AI Transformation Lead", "Berlin", AD.format(1000001), g.STEPSTONE, "Short.", snippet=True)],
        }
        with (
            patch.dict(os.environ, KEY),
            patch.object(d, "REGIONAL", (g.AGENCY, g.STEPSTONE)),
            patch.object(d, "feed", side_effect=lambda source: rows.get(source, [])),
            patch.object(g, "agency_text", return_value=BODY),
            patch.object(g, "firecrawl", return_value=[{"data": {"description": BODY}}]),
        ):
            report = d.run(self.root, d.options({}), [])
        self.assertEqual({j["source"] for j in report["jobs"]}, {g.AGENCY, g.STEPSTONE})
        self.assertTrue(all(d.rate(j)["full"] for j in report["jobs"]))
        self.assertEqual([s["incomplete"] for s in report["sources"][-2:]], [0, 0])


if __name__ == "__main__":
    unittest.main()
