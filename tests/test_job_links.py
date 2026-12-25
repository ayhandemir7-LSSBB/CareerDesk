"""The link import against invented pages. No network and no key."""

import io
import json
import socket
import unittest
from unittest.mock import patch

import requests

from backend import ai, discovery, providers
from backend.jobs import resolve_public

TEXT = "Lead the redesign of our service processes. You bring five years of experience with lean methods. " * 3
JOB = {"@type": "JobPosting", "title": "Process Lead &#8211; Service", "description": "<p>" + TEXT + "</p>",
       "hiringOrganization": {"name": "Cedar Works"}, "jobLocation": {"address": [{"addressLocality": "Berlin", "addressCountry": "DE"}]}}
AD = {"title": "Process Lead", "location": {"name": "Berlin"}, "content": TEXT, "company_name": "Linden Tools",
      "absolute_url": "https://careers.linden.example/jobs?gh_jid=4711"}
FOUND = {"company": "Alder Works", "title": "Quality Lead", "location": "Hamburg", "description": TEXT, "assistant": True}


def labelled(*jobs):
    return "".join('<script type="application/ld+json">' + json.dumps(job) + "</script>" for job in jobs)


def answer(body="", status=200, **headers):
    reply = requests.Response()
    reply.status_code, reply.raw = status, io.BytesIO(body.encode())
    reply.headers.update(headers)
    return reply


class JobLinks(unittest.TestCase):
    def read(self, link, pages, assistant=None, addresses=(), ads=()):
        """Import a link. `pages` is the whole internet, `ads` holds the Greenhouse boards."""
        self.asked = []

        def page(_, url, **options):
            self.assertFalse(options["allow_redirects"])
            self.asked.append(url)
            return answer(**pages[url]) if url in pages else answer(status=404)

        def board(url, **_):
            self.asked.append(url)
            name = url.split("/")[-3]
            return answer(json.dumps(AD)) if name in ads else answer(status=404)

        def lookup(host, port, **_):
            return [(socket.AF_INET, 1, 6, "", (dict(addresses).get(host, "93.184.215.14"), port))]

        with patch.object(requests.Session, "get", page), patch.object(requests, "get", board), \
                patch.object(socket, "getaddrinfo", lookup):
            return resolve_public(link, assistant=assistant)

    def refused(self, message, *args, **kwargs):
        with self.assertRaisesRegex(ValueError, message):
            self.read(*args, **kwargs)

    def test_labelled_data_needs_no_assistant(self):
        url = "https://jobs.cedar.example/de/job/4711001"
        link = url + "?utm_source=linkedin#apply"
        page = '<link rel="canonical" href="' + url + '">' + labelled(JOB)
        job = self.read(link, {link.split("#")[0]: {"body": page}}, assistant=self.fail)
        self.assertEqual((job["company"], job["title"], job["location"], job["url"]),
                         ("Cedar Works", "Process Lead \u2013 Service", "Berlin, DE", url))
        self.assertIn("five years of experience", job["description"])
        self.assertFalse(job.get("assistant"))
        # Some systems write "HR" in the place of the employer. Then the name of the site is right.
        page = '<meta property="og:site_name" content="Cedar Works">' + labelled({**JOB, "hiringOrganization": {"name": "Personal"}})
        self.assertEqual(self.read(url, {url: {"body": page}})["company"], "Cedar Works")

    def test_link_to_the_application_form(self):
        url = "https://jobs.cedar.example/o/process-lead"
        for form in ("/apply", "/c/new?utm_source=linkedin", "/applications/new", "/application/"):
            ad = url + ("?utm_source=linkedin" if "?" in form else "")
            self.assertEqual(self.read(url + form, {ad: {"body": labelled(JOB)}})["company"], "Cedar Works", form)

    def test_a_list_of_jobs_is_not_one_posting(self):
        url = "https://jobs.cedar.example/all"
        self.refused("several jobs", url, {url: {"body": labelled(JOB, {**JOB, "title": "Buyer"})}}, assistant=self.fail)
        self.assertEqual(self.read(url, {url: {"body": labelled(JOB, JOB)}})["company"], "Cedar Works")

    def test_every_redirect_is_checked(self):
        first, last = "https://go.cedar.example/1", "https://jobs.cedar.example/1"
        moved = {"status": 302, "Location": "http://jobs.cedar.example/1"}
        self.assertEqual(self.read(first, {first: moved, last: {"body": labelled(JOB)}})["url"], last)
        for target in ("https://intranet.example/", "https://127.0.0.1/", "https://jobs.cedar.example:8443/", "file:///etc/passwd",
                       "https://user@jobs.cedar.example/", "//intranet.example/x"):
            self.refused("Check the link", first, {first: {"status": 302, "Location": target}},
                         addresses={"intranet.example": "10.0.0.5", "127.0.0.1": "127.0.0.1"})
            self.assertEqual(self.asked, ["https://go.cedar.example/robots.txt", first], target)
        self.refused("does not read pages of LinkedIn", first, {first: {"status": 302, "Location": "https://www.linkedin.com/jobs/view/1"}})
        self.refused("page to page", first, {first: {"status": 302, "Location": first}})

    def test_addresses(self):
        for address in ("127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "::ffff:10.0.0.1"):
            self.refused("Check the link", "https://jobs.cedar.example/1", {}, addresses={"jobs.cedar.example": address})
            self.assertEqual(self.asked, [], address)
        with patch.object(socket, "getaddrinfo", side_effect=socket.gaierror()):
            self.assertFalse(providers.public_address("https://unknown.example/"))

    def test_rules_of_the_site(self):
        rexx = "User-agent: *\nDisallow: /\nAllow: /job/view\n"
        for rules, path, expected in (
            ("", "/job/1", True), (rexx, "/job/view/1", True), (rexx, "/application/1", False),
            ("User-agent: *\r\nDisallow: /*?print=\r\n", "/job/1?print=1", False), ("User-agent: *\nDisallow: /*.pdf$", "/a.pdf?x", True),
            ("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow:\n", "/job/1", True),
            ("# rules\nUser-agent: a\nUser-agent: *\n\nDisallow: /job # all\nSitemap: https://x.example/s.xml", "/job/1", False),
            ("User-agent: CareerDesk\nDisallow: /\n", "/job/1", False), ("<html>Not found</html>", "/job/1", True),
        ):
            self.assertEqual(providers.permitted(rules, path), expected, (rules, path))
        url = "https://jobs.cedar.example/apply/1"
        rules = {"https://jobs.cedar.example/robots.txt": {"body": "User-agent: *\nDisallow: /apply/"}, url: {"body": labelled(JOB)}}
        self.refused("does not let apps read this page.*Fill from pasted text", url, rules)
        self.assertNotIn(url, self.asked)

    def test_clear_messages(self):
        url = "https://jobs.cedar.example/1"
        for status, message in ((404, "no longer online"), (410, "no longer online"), (403, "did not let the app"), (202, "did not let the app")):
            self.refused(message, url, {url: {"status": status, "body": labelled(JOB)}})
        self.refused("too large", url, {url: {"body": "<b>" * 40_001}})
        self.refused("no readable text", url, {url: {"body": "<div id=root></div><script>" + TEXT + "</script>"}}, assistant=self.fail)
        self.refused("does not label its job data", url, {url: {"body": "<h1>Process Lead</h1><main>" + TEXT + "</main>"}})
        for error, message in ((requests.Timeout(), "took too long"), (requests.ConnectionError(), "could not read this page")):
            with patch.object(providers, "open_page", side_effect=error):
                self.refused(message, url, {})

    def test_greenhouse_ad_on_the_site_of_the_employer(self):
        link = "https://careers.linden.example/jobs?gh_jid=4711"
        job = self.read(link, {}, ads=["linden"])
        self.assertEqual((job["company"], job["title"], job["source"]), ("Linden Tools", "Process Lead", "Greenhouse"))
        self.assertEqual(self.asked, [providers.read_board.__globals__["BASE"] + "linden/jobs/4711"])
        # The board has another name than the site. The page tells which one.
        page = '<nav>Jobs</nav><script src="https://boards.greenhouse.io/embed/job_board/js?for=lindengroup"></script>'
        self.assertEqual(self.read(link, {link: {"body": page}}, ads=["lindengroup"])["company"], "Linden Tools")

    def test_assistant_reads_what_is_not_labelled(self):
        url = "https://alder.example/jobs/quality"
        page = ("<title>Quality Lead</title><nav>Menu</nav><script>track()</script><p><b>Quality</b><span>Lead</span>, Hamburg</p>"
                "<ul><li>" + TEXT + "</li></ul><button>Your profile</button><p>Berater<span>*in</span></p><footer>Imprint</footer>")
        texts = []
        job = self.read(url, {url: {"body": page}}, assistant=lambda text: texts.append(text) or FOUND)
        self.assertEqual((job["company"], job["title"], job["location"], job["assistant"]), ("Alder Works", "Quality Lead", "Hamburg", True))
        self.assertEqual(texts[0].splitlines(), ["Quality Lead", "Quality Lead, Hamburg", TEXT.strip(), "Your profile", "Berater*in"])
        # Labelled data always wins. The assistant only fills the gaps.
        page = labelled({**JOB, "jobLocation": None}) + page
        job = self.read(url, {url: {"body": page}}, assistant=lambda text: FOUND)
        self.assertEqual((job["company"], job["location"]), ("Cedar Works", "Hamburg"))
        self.assertIn("redesign", job["description"])

        def broken(text):
            raise ValueError("Could not reach OpenAI.")

        self.assertEqual(self.read(url, {url: {"body": page}}, assistant=broken)["company"], "Cedar Works")
        self.refused("OpenAI", url, {url: {"body": "<p>" + TEXT}}, assistant=broken)

    def test_known_systems(self):
        data = {"jobPostingInfo": {"title": "Lead", "location": "Berlin", "jobDescription": TEXT}, "hiringOrganization": {"name": "Cedar Works GmbH"}}
        with patch.object(discovery, "get", return_value=data) as get:
            job = resolve_public("https://cedar.wd501.myworkdayjobs.com/Jobs/job/Berlin/Lead_1?source=LinkedIn")
        self.assertEqual((job["company"], job["url"]), ("Cedar Works GmbH", "https://cedar.wd501.myworkdayjobs.com/Jobs/job/Berlin/Lead_1"))
        self.assertIn("/wday/cxs/cedar/Jobs/job/Berlin/Lead_1", get.call_args.args[0])
        # The data of an unknown Ashby board knows only the short name.
        url = "https://jobs.ashbyhq.com/cedar/12"
        with patch.object(discovery, "get", return_value={"jobs": [dict(jobUrl=url, title="Lead", location="Berlin", descriptionPlain=TEXT)]}):
            self.assertEqual(self.read(url + "/application?utm_source=x", {url: {"body": labelled(JOB)}})["company"], "Cedar Works")
            self.assertEqual(self.read(url, {})["company"], "cedar")
        with patch.object(discovery, "get", side_effect=ValueError("board is offline")):
            self.assertEqual(self.read(url, {url: {"body": labelled(JOB)}})["title"], "Process Lead \u2013 Service")


class PostingReader(unittest.TestCase):
    PAGE = "\n".join(["Jobs for Sam Taylor", "Search", "Quality Lead (m/f/d)", "Alder Works, Berlin", *["Improve our service every day."] * 8,
                      "Call Mia on 030 1234567", "Similar jobs", "Buyer in Bonn"])
    ANSWER = {"vacancy": True, "company": "Alder Works", "title": "Quality Lead (m/f/d)", "location": "Berlin", "first": 3, "last": 13}

    def ask(self, text=PAGE, **changes):
        with patch.object(ai, "_ask", return_value={**self.ANSWER, **changes}) as ask:
            return ai.read_posting(text, "Sam Taylor"), ask.call_args.args[2][0]["content"]

    def test_posting_stays_word_for_word(self):
        job, sent = self.ask()
        self.assertEqual((job["company"], job["title"], job["location"]), ("Alder Works", "Quality Lead (m/f/d)", "Berlin"))
        self.assertEqual(job["description"].splitlines(), self.PAGE.splitlines()[2:13])
        self.assertIn("\n3 Quality Lead", sent)
        for private in ("Taylor", "1234567"):
            self.assertNotIn(private, sent)

    def test_nothing_is_invented(self):
        job, _ = self.ask(company="Cedar Works", title="Head of Quality", location="Berlin, Germany; Remote")
        self.assertEqual((job["company"], job["title"], job["location"]), ("", "", "Berlin"))
        for first, last in ((0, 0), (9, 2), (900, 901), (-5, -1)):  # Without a usable range the whole text stays.
            self.assertEqual(self.ask(first=first, last=last)[0]["description"], self.PAGE)
        with self.assertRaisesRegex(ValueError, "no single open job"):
            self.ask(vacancy=False)

    def test_pasted_text(self):
        with patch.object(ai, "_ask", return_value=self.ANSWER):
            job = providers.from_text(self.PAGE, lambda text: ai.read_posting(text, ""))
        self.assertEqual((job["company"], job["source"], job["assistant"]), ("Alder Works", "Pasted posting", True))

        def refuses(text):
            raise ValueError("There is no single open job on this page.")

        job = providers.from_text("Company: Example\nTitle: Lead\nJust a part of the requirements", refuses)
        self.assertEqual((job["company"], job["title"], job.get("assistant")), ("Example", "Lead", None))


if __name__ == "__main__":
    unittest.main()
