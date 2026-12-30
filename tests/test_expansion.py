"""Fictional jobs only. No live searches, credentials or user records."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from backend import career_sources as sources, discovery as d


def vacancy(title, body="", company="Sample", location="Berlin"):
    return d.row(company, title, location, "https://example.org/job/12345", "Arbeitnow", body)


class DiscoveryTests(unittest.TestCase):
    def find(self, title, body="", source="Arbeitnow", **options):
        return d.candidate(vacancy(title, body), d.options(options), source)

    def test_senior_and_applied_ai(self):
        for title in ("Senior Manager, Voice of Customer", "Senior Manager, Service Optimisation",
                      "Principal, Support Excellence", "Senior Program Manager, Service Improvement",
                      "Senior Manager, Customer Insights", "Senior Manager, Care Strategy", "Head of Support",
                      "Director of Service Improvement", "Senior Manager, Global Support",
                      "Senior Manager, Contact Centre Quality", "Bereichsleitung Kundenservice",
                      "AI Adoption Specialist", "Conversational AI Consultant", "Chatbot Implementation Consultant",
                      "Senior Business Analyst Contact Center & KI", "Agentic Customer Service Consultant"):
            with self.subTest(title=title):
                self.assertTrue(self.find(title, source="Vinted"))
        for title in ("Senior Manager, Service Optimization", "Principal, Voice of the Customer",
                      "Senior Manager, Customer Insights", "Senior Manager, Care Strategy"):
            self.assertTrue(self.find(title))

    def test_scope_and_noise(self):
        for title in ("Customer Support Team Lead", "Process Excellence Manager", "CX Lead",
                      "Team Manager Customer Experience", "Senior Team Manager, Customer Support"):
            self.assertFalse(self.find(title, "Supervise the daily shift and answer tickets.", "Vinted"))
            self.assertTrue(self.find(title, "Own the transformation roadmap across multiple markets.", "Vinted"))
        for title in ("Customer Service Agent", "Operations Shift Supervisor", "Senior QA Engineer",
                      "AI Research Scientist", "AI Sales Manager", "Service Desk Agent", "VOC Laboratory Manager",
                      "AI Account Executive", "Senior Manager, Quality Assurance", "Junior AI Consultant",
                      "Senior Manager, IT Service Operations", "Senior Manager, Patient Care Strategy"):
            self.assertFalse(self.find(title, "Test software.", "Vinted"), title)
        self.assertTrue(self.find("Senior Manager, Quality Assurance", "Contact center quality and coaching."))
        self.assertTrue(self.find("Senior Manager, NPS", "Voice of customer and feedback loops."))
        self.assertFalse(self.find("Senior Manager, NPS", "Financial product analytics."))

    def test_legacy_and_filters(self):
        for title in ("Team Manager, Customer Experience", "Director CX", "Lead, Process Excellence"):
            job = vacancy(title)
            old = d.match(job, d.options({}))
            self.assertTrue(old)
            self.assertEqual(self.find(title), old)
        for opts in (dict(focus=["Lean Six Sigma"]), dict(companies=["N26"]),
                     dict(keywords="manufacturing"), dict(titles=["Consultant"])):
            self.assertFalse(self.find("Senior Manager, Customer Insights", **opts))
        self.assertFalse(d.candidate(vacancy("Senior Manager, Customer Insights", location="London"),
                                     d.options({}), "Arbeitnow"))

    def test_incumbent_precedes_new_copy(self):
        job = vacancy("Senior Manager, Customer Experience", "Customer service. " * 40, "Vinted")
        other = dict(job, url="https://careers.vinted.com/jobs/99887", source="Greenhouse")
        with tempfile.TemporaryDirectory() as root, patch.object(d, "REGIONAL", ("Arbeitnow",)), \
                patch.object(d, "feed", side_effect=lambda n: iter([job if n == "Arbeitnow" else other])):
            opts = d.options({"companies": ["Vinted"]})
            for _ in range(2):
                result = d.run(Path(root), opts, [])
                self.assertEqual([j["url"] for j in result["jobs"]], [job["url"]])
                self.assertEqual(result["duplicates"], 1)
            self.assertFalse(d.run(Path(root), opts, [other])["jobs"])

    def test_provisional_rechecked_and_cached(self):
        job = dict(vacancy("Team Manager, Customer Service", company="Vinted"), ref="42")
        with tempfile.TemporaryDirectory() as root, patch.object(d, "REGIONAL", ()), \
                patch.object(d, "feed", return_value=[job]), \
                patch.object(d, "details", return_value={"description": "Handle shift staffing and tickets. " * 12}) as detail:
            for _ in range(2):
                result = d.run(Path(root), d.options({"companies": ["Vinted"]}), [])
                self.assertFalse(result["jobs"])
            self.assertEqual(detail.call_count, 1)




    def test_expanded_scope_requires_evidence(self):
        for title in ("Senior Manager, Customer Experience", "Senior Program Manager, Process Excellence",
                      "Principal, Operational Excellence", "Senior Voice of Customer Manager"):
            self.assertTrue(self.find(title, source="Trade Republic"), title)
        self.assertFalse(self.find("Head of AI Startups", "As a Sales Manager you own a quota.", "Trade Republic"))
        self.assertFalse(self.find("Senior Accounting Manager, Automation", "AI adoption.", "Babbel"))
        self.assertTrue(self.find("Voice of Customer Lead", "Own the transformation roadmap across multiple teams."))
        self.assertFalse(self.find("Voice of Customer Lead", "Coach colleagues and supervise one local shift."))
        self.assertFalse(self.find("Team Manager, Contact Centre", "Use an AI chatbot to answer calls.", "Bolt"))
        self.assertTrue(self.find("Support Automation Consultant", "Integrate conversational AI workflows.", "Bolt"))

    def test_unconfirmed_location_must_not_escape(self):
        source = "HV Capital Jobs"
        url = "https://jobs.hvcapital.com/companies/sample/jobs/54321-senior-manager-customer-experience"
        job = d.row("sample", "senior manager customer experience", "", url, source,
                    ref="page", fromSitemap=True)
        for details in ({}, dict(company="Sample", location="London", title=job["title"]),
                        dict(company="Sample", location="Berlin", title=job["title"])):
            with tempfile.TemporaryDirectory() as root, patch.object(d, "REGIONAL", (source,)), \
                    patch.object(d, "BOARDS", {}), patch.object(d, "feed", return_value=[job]), \
                    patch.object(sources, "cached_detail", return_value=details):
                result = d.run(Path(root), d.options({}), [])
                self.assertEqual(len(result["jobs"]), int(details.get("location") == "Berlin"))
                if result["jobs"]:
                    self.assertNotIn("fromSitemap", result["jobs"][0])
                    self.assertNotIn("_additional", result["jobs"][0])

    def test_language_quote_stays_incomplete(self):
        markup = ('<div class="slide"><span class="company-text"><strong>Example</strong></span>'
                  '<span class="badge" title="German required."></span>'
                  '<h3 class="title"><a href="/jobs/123456">AI Consultant</a></h3>'
                  '<span class="loc">Berlin</span></div>')
        with patch.object(sources, "index", return_value=markup.encode()):
            job = next(d.feed("GenauJobs"))
        self.assertFalse(d.complete(job))
        scored = d.rated_report({"jobs": [job]})["jobs"][0]
        self.assertEqual(scored["tier"], "excluded")
        self.assertIsNone(scored["scores"]["match"])

    def test_new_postings_do_not_take_incumbent_paid_detail_slots(self):
        job = vacancy("Senior Manager, Voice of Customer", company="Vinted")
        with tempfile.TemporaryDirectory() as root, patch.object(d, "REGIONAL", ()), \
                patch.object(d, "feed", return_value=[job]), patch.object(d.german_boards, "complete") as paid:
            result = d.run(Path(root), d.options({"companies": ["Vinted"]}), [])
            self.assertEqual(len(result["jobs"]), 1)
            self.assertEqual(paid.call_args.args[1], [])


class IndexTests(unittest.TestCase):
    def read(self, source, markup):
        with patch.object(sources, "index", return_value=markup.encode()):
            return list(d.feed(source))

    def test_registered_feeds(self):
        self.assertEqual(len(sources.EMPLOYERS), 14)
        self.assertEqual(len(sources.BOARDS), 3)
        self.assertTrue(set(sources.EMPLOYERS) <= d.BOARDS.keys())
        self.assertTrue(set(sources.BOARDS) <= set(d.REGIONAL))
        for name in sources.EMPLOYERS.keys() - sources.SITES.keys():
            with patch.object(d, "employer", return_value=[]) as employer:
                list(d.feed(name))
                employer.assert_called_once_with(name, *sources.EMPLOYERS[name])
        rules = Path(".dockerignore").read_text().splitlines()
        for module in ("targeting", "career_sources"):
            self.assertIn(f"!backend/{module}.py", rules)

    def test_public_board_lists(self):
        markup = ('<a class="rd-flw-row" href="/jobs/senior-cx">'
                  '<span class="rd-flw-row-co">Example</span>'
                  '<span class="rd-flw-row-title">Senior Manager CX</span></a>')
        rows = self.read("Job Drop Berlin", markup)
        self.assertEqual(len(rows), 1)  # Four overlapping categories
        self.assertEqual(rows[0]["company"], "Example")
        markup = ('<div class="slide"><span class="company-text"><strong>Example</strong></span>'
                  '<h3 class="title"><a href="/jobs/example">AI Consultant</a></h3>'
                  '<span class="loc">Berlin, Germany</span></div>')
        rows = self.read("GenauJobs", markup)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["location"], "Berlin, Germany")
        with self.assertRaises(ValueError):
            self.read("GenauJobs", "<div>Sign in</div>")
        listing = dict(organization=dict(name="Sample", slug="sample"), locations=["Berlin"],
                       title="Customer Insights", slug="12345-role")
        data = {"props": {"pageProps": {"initialState": {"jobs": {"found": [listing]}}}}}
        markup = '<script id="__NEXT_DATA__">' + json.dumps(data) + '</script>'
        url = "https://jobs.hvcapital.com/companies/sample/jobs/54321-senior-manager-customer-experience"
        with patch.object(sources, "index", side_effect=[
                markup.encode(), f"<urlset><url><loc>{url}</loc></url></urlset>".encode()]):
            rows = list(d.feed("HV Capital Jobs"))
        self.assertEqual(len(rows), 2)
        self.assertTrue(rows[1]["fromSitemap"])
        self.assertEqual(rows[0]["url"], "https://jobs.hvcapital.com/companies/sample/jobs/12345-role")

    def test_employer_pages(self):
        url = "https://jobs.deel.com/klarna/job-details/ab-123/overview"
        row = self.read("Klarna", f"- [AI Consultant]({url}): Berlin · Full-time · AI")[0]
        self.assertEqual(row["location"], "Berlin")
        self.assertEqual(row["url"], url)
        listing = dict(country="Germany", location="Germany", job_title="AI Consultant", long_description="Duties",
                       remote_type="fully_remote", ats_external_id="R123")
        data = json.dumps(dict(data=[listing]))
        job = self.read("Concentrix", f'<script id="jobsData">{data}</script>')[0]
        self.assertIn("Remote", job["location"])
        self.assertEqual(job["description"], "Duties")
        row = self.read("Foundever", '<tr class="data-row"><td><a class="jobTitle-link" '
                        'href="/job/Berlin-AI/123/">AI Manager</a><span class="jobLocation">Berlin</span></td></tr>')[0]
        self.assertEqual(row["title"], "AI Manager")
        markup = ('<div class="x_AccordionItem"><button><i>AI Lead</i><b>Team</b><i>Berlin</i></button>'
                  '<a href="/en/careers/positions/ab-01/">View role</a></div>')
        self.assertEqual(self.read("Bolt", markup)[0]["title"], "AI Lead")
        with self.assertRaises(ValueError):
            self.read("Bolt", markup + '<a href="?page=2">More</a>')

    def test_sitemap_and_full_descriptions(self):
        for name, path in (("TTEC", "/en/job/berlin/ai-consultant/1/2"),
                           ("Teleperformance", "/jobs/123/AI-Consultant/"),
                           ("Babbel", "/jobs/labs/berlin/AI-Consultant/abc-123")):
            url = "https://" + sources.SITES[name][0] + path
            rows = self.read(name, f'<urlset xmlns="https://example.org"><url><loc>{url}</loc></url></urlset>')
            self.assertEqual(rows[0]["title"].lower(), "ai consultant")
        description = {"@graph": [{"@type": "JobPosting", "title": "AI Consultant", "description": "Deliver AI",
                                  "jobLocation": {"address": {"addressLocality": "Berlin"}}}]}
        markup = '<script type="application/ld+json">' + json.dumps(description) + '</script>'
        details = sources.parse_detail("Teleperformance", "https://example.org/job", markup.encode())
        self.assertEqual(details["location"], "Berlin")
        self.assertEqual(details["description"], "Deliver AI")
        obj = {"title": "AI Consultant", "content": "<p>Integration</p>", "address": "Berlin"}
        markup = "<div id='app' data-page='" + json.dumps({"props": {"job_object": obj}}) + "'></div>"
        self.assertEqual(sources.parse_detail("Babbel", "", markup.encode())["description"], "Integration")

    def test_takeaway_and_cross_site_protection(self):
        name = "Just Eat Takeaway"
        url = "https://careers.justeattakeaway.com/global/en/job/TEST/Manager-—-Berlin"
        item = dict(jobSeqNo="TEST", title="Manager", city="Berlin")
        data = dict(eagerLoadRefineSearch=dict(totalHits=1, data=dict(jobs=[item])))
        with patch.object(sources, "index", side_effect=[
            f"<urlset><url><loc>{url}</loc></url></urlset>".encode(),
            ("phApp.ddo = " + json.dumps(data) + ";").encode()
        ]):
            self.assertEqual(list(d.feed(name))[0]["title"], "Manager")
        for bad in ("https://example.org/jobs/role", "https://genaujobs.de/jobs/%2e%2e",
                    "https://genaujobs.de/jobs/test/apply", "https://genaujobs.de/jobs/test?query=1"):
            self.assertFalse(sources.valid("GenauJobs", bad))
        with patch.object(sources, "check"), patch.object(sources.requests, "get") as get:
            answer = get.return_value.__enter__.return_value
            answer.is_redirect = True
            answer.headers = {"Location": "https://example.org/jobs/other"}
            with self.assertRaises(ValueError):
                sources.detail(dict(originSource="GenauJobs", url="https://genaujobs.de/jobs/sample"))
            self.assertEqual(get.call_count, 1)
            get.return_value.__exit__.assert_called_once()

    def test_policy_and_partial_indexes(self):
        with patch.object(sources, "policy", return_value="User-agent: *\nDisallow: /*?\n"):
            with self.assertRaises(ValueError):
                sources.check("https://genaujobs.de", "/?search=AI")
        page = b'<a class="rd-flw-row" href="/jobs/test"><span class="rd-flw-row-co">Sample</span><span class="rd-flw-row-title">AI Lead</span></a>'
        with tempfile.TemporaryDirectory() as root, patch.object(sources, "index", side_effect=[page, ValueError()]):
            rows, cached, partial = d.cache_rows(Path(root), "Job Drop Berlin", 0)
            self.assertEqual((len(rows), cached, partial), (1, False, True))
            self.assertEqual(list(Path(root).iterdir()), [])
