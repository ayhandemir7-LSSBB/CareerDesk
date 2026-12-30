"""Additional public catalogues. Only registered sites and job paths are fetched."""
import json
import re
from threading import Lock
import time
from functools import lru_cache
from urllib.parse import urlsplit, urljoin, unquote
from xml.etree import ElementTree

import requests

from . import providers, targeting
from .jobs import plain

EMPLOYERS = {
    "Trade Republic": ("Greenhouse", "traderepublicbank"),
    "Vinted": ("Greenhouse", "vinteden"),
    "Urban Sports Club": ("Greenhouse", "usc"),
    "Scalable Capital": ("SmartRecruiters", "ScalableGmbH"),
    "Rasa": ("Ashby", "Rasa"),
    "Zendesk": ("Workday", "zendesk.wd1.myworkdayjobs.com/zendesk"),
}
BOARDS = ("Job Drop Berlin", "GenauJobs", "HV Capital Jobs")
# Restrict every page, including redirects, to these hosts and routes.
SITES = {
    "Klarna": ("jobs.deel.com", r"/klarna/job-details/[\da-f-]+/overview(?:\.md)?"),
    "Babbel": ("jobs.babbel.com", r"/(?:en/)?jobs/[\w%/-]+(?:\?gh_jid=[\da-f-]+)?"),
    "Just Eat Takeaway": ("careers.justeattakeaway.com", r"/global/en/job/[\w%/—–-]+"),
    "Concentrix": ("jobs.concentrix.com", r"/job/\?id=[\w-]+"),
    "Foundever": ("jobs.foundever.com", r"/job/[\w%&+.,'()/-]+"),
    "Teleperformance": ("jobs-tp.career.softgarden.de", r"/jobs/\d+/[\w%&+.,'()/-]+"),
    "TTEC": ("www.ttecjobs.com", r"/en/job/[\w%/-]+"),
    "Bolt": ("bolt.eu", r"/en/careers/positions/[\da-f-]+/"),
    "Job Drop Berlin": ("jobdropberlin.com", r"/jobs/[\w%-]+"),
    "GenauJobs": ("genaujobs.de", r"/jobs/[\w%-]+"),
    "HV Capital Jobs": ("jobs.hvcapital.com", r"/companies/[\w%-]+/jobs/[\w%-]+"),
}
EMPLOYERS.update({name: ("Employer", host) for name, (host, _) in SITES.items() if name not in BOARDS})
NEW = frozenset(EMPLOYERS) | set(BOARDS)


def valid(name, url):
    host, pattern = SITES[name]
    base = "https://" + host
    return (url.startswith(base + "/") and re.fullmatch(pattern, url[len(base):])
            and not re.search(r"\.\.|[\\?#\x00-\x20]", unquote(urlsplit(url).path)))


@lru_cache(maxsize=32)
def policy(site, hour):
    from .discovery import download

    raw = download(site + "/robots.txt", 400000).decode("utf-8-sig", "replace")
    if not re.search(r"(?im)^\s*user-agent:", raw):
        raise ValueError("Site policy unavailable")
    return raw


_hv_lock = Lock()
_hv_time = 0.0


def check(site, path):
    global _hv_time
    if not providers.permitted(policy(site, int(time.time() // 3600)), path):
        raise ValueError("Page unavailable to automated readers")
    if site == "https://jobs.hvcapital.com":
        # The board specifies one second between requests, including details.
        with _hv_lock:
            time.sleep(max(0, _hv_time + 1 - time.monotonic()))
            _hv_time = time.monotonic()


def index(name, path):
    from .discovery import download

    site = "https://" + SITES[name][0]
    check(site, path)
    return download(site + path, 3_000_000)


def detail(job):
    """The job board may change a slug. Recheck the destination before following."""
    name = job["originSource"]
    url = job["url"] + (".md" if name == "Klarna" else "")
    site = "https://" + SITES[name][0]
    for _ in range(3):
        if not valid(name, url):
            raise ValueError("Unrecognised posting link")
        check(site, url[len(site):])
        with requests.get(url, headers={"User-Agent": "CareerDesk/1.0 (personal job search)"},
                          timeout=providers.TIMEOUT, allow_redirects=False, stream=True) as response:
            if response.is_redirect:
                url = urljoin(url, response.headers["Location"])
                continue
            if response.status_code in (404, 405, 410):
                return {}
            if response.status_code != 200:
                raise ValueError("Job unavailable")
            raw = response.raw.read(3_000_001, decode_content=True)
            if len(raw) > 3_000_000:
                raise ValueError("Job too large")
            return parse_detail(name, url, raw)
    raise ValueError("Too many redirects")


def parse_detail(name, url, raw):
    if name == "Klarna":
        return {"description": plain(raw.decode("utf-8"))[:25000]}
    with providers.parsed_page(raw) as page:
        if name == "Babbel":
            job = json.loads(page.select_one("#app")["data-page"])["props"]["job_object"]
            return dict(title=job["title"], location=job["address"], description=plain(job["content"])[:25000])
        job = next(providers.standard_data(page, url, name), None)
        if not job:
            raise ValueError("Structured job unavailable")
        fields = {k: job[k] for k in ("description", "title", "location") if job[k]}
        if name == "HV Capital Jobs" and job["company"] != name:
            fields["company"] = job["company"]
        return fields


def xml_links(raw):
    if b"<!DOCTYPE" in raw.upper():
        raise ValueError("Unsupported sitemap")
    for item in ElementTree.fromstring(raw).findall("./{*}url/{*}loc"):
        if item.text:
            yield item.text.strip()


def sitemap(name):
    from .discovery import row

    path = "/en/sitemap.xml" if name == "TTEC" else "/sitemap.xml"
    for url in xml_links(index(name, path)):
        if not valid(name, url):
            continue
        parts = unquote(urlsplit(url).path).strip("/").split("/")
        if name == "Babbel":
            location, title = parts[-3:-1]
            url = url.replace(".com/jobs/", ".com/en/jobs/") + "?gh_jid=" + parts[-1]
        elif name == "TTEC":
            location, title = parts[2:4]
        else:
            # TP's sitemap omits the location. Resolve only potential matches.
            location, title = "", parts[-1]
        yield row(name, title.replace("-", " ").strip(), location.replace("-", " "), url, name, ref="page")


def takeaway(name):
    from .discovery import row

    base = "/global/en/germany"
    seen = set()
    links = {url.split("/")[-2]: url for url in xml_links(index(name, "/global/en/sitemap.xml"))
             if valid(name, url)}
    for offset in range(0, 100, 10):
        path = base + (f"/1000?from={offset}&rk=l-germany&s=1" if offset else "")
        raw = index(name, path).decode("utf-8").split("phApp.ddo = ", 1)[1]
        data = json.JSONDecoder().raw_decode(raw)[0]["eagerLoadRefineSearch"]
        before = len(seen)
        for job in data["data"]["jobs"]:
            key = job["jobSeqNo"]
            if key in seen:
                continue
            url = links.get(key)
            if not url:
                continue
            seen.add(key)
            yield row(name, job["title"], ", ".join(job.get("multi_location") or [job["city"]]),
                      url, name, published=job.get("postedDate"), ref="page")
        if len(seen) >= int(data["totalHits"]):
            return
        if before == len(seen) or offset + 10 >= int(data["totalHits"]):
            break
    raise ValueError("Incomplete country index")


def bolt(name):
    from .discovery import row

    site = "https://bolt.eu"
    path = "/en/careers/positions/"
    seen = set()
    for number in range(1, 11):
        before = len(seen)
        raw = index(name, path + (f"?page={number}" if number > 1 else ""))
        with providers.parsed_page(raw) as page:
            for card in page.select('div[class*="_AccordionItem"]'):
                anchor = card.select_one('a[href^="/en/careers/positions/"][href$="/"]')
                button = card.select_one("button")
                if not anchor or not button:
                    continue
                url = site + anchor["href"]
                fields = list(button.stripped_strings)
                if len(fields) >= 3 and valid(name, url) and url not in seen:
                    seen.add(url)
                    yield row(name, fields[0], ", ".join(fields[2:]), url, name, ref="page")
            if before == len(seen):
                raise ValueError("Repeated or unreadable page")
            if not page.select_one(f'a[href="?page={number+1}"]'):
                return
    raise ValueError("Position page limit reached")


def listings(name):
    from .discovery import row

    site = "https://" + SITES[name][0]
    if name in ("Babbel", "TTEC", "Teleperformance"):
        yield from sitemap(name)
    elif name == "Just Eat Takeaway":
        yield from takeaway(name)
    elif name == "Bolt":
        yield from bolt(name)
    elif name == "Klarna":
        text = index(name, "/klarna/llms.txt").decode("utf-8")
        for title, url, location in re.findall(r"(?m)^- \[(.+?)\]\((https://[^)]+)\): (.+?) ·", text):
            if valid(name, url):
                yield row(name, title, location, url, name, ref="page")
    elif name == "Concentrix":
        with providers.parsed_page(index(name, "/de/job-search/?country=Germany")) as page:
            jobs = json.loads(page.select_one("#jobsData").string)["data"]
            for job in jobs:
                code = job["ats_external_id"]
                url = site + "/job/?id=" + str(code)
                if not code or not valid(name, url) or job["country"] != "Germany":
                    continue
                place = job.get("location") or job.get("city") or ""
                if job.get("remote_type") == "fully_remote":
                    place += ", Germany Remote"
                yield row(name, job["job_title"], place, url, name, job.get("long_description"),
                          job.get("created_at"))
    elif name == "Foundever":
        with providers.parsed_page(index(name, "/go/Jobs-in-Berlin/9252500/")) as page:
            for card in page.select("tr.data-row"):
                link = card.select_one("a.jobTitle-link[href]")
                loc = card.select_one(".jobLocation")
                if link and loc and valid(name, site + link["href"]):
                    yield row(name, link.get_text(strip=True), loc.get_text(strip=True),
                              site + link["href"], name, ref="page")
    elif name == "HV Capital Jobs":
        yield from portfolio(name)
    elif name in BOARDS:
        yield from category_pages(name)


def category_pages(name):
    from .discovery import row

    seen = set()
    drop = name == "Job Drop Berlin"
    paths = (("operations-jobs-berlin", "customer-success-jobs-berlin", "english-speaking-ai-jobs-berlin",
              "english-speaking-senior-jobs-berlin") if drop else
             ("customer-success-jobs-in-berlin", "operations-supply-chain-jobs-in-berlin",
              "strategy-consulting-jobs-in-berlin", "data-science-ai-jobs-in-berlin"))
    selector = "a.rd-flw-row[href]" if drop else "div.slide"
    for path in paths:
        with providers.parsed_page(index(name, "/" + path)) as page:
            cards = page.select(selector)
            if not cards:
                raise ValueError("Missing job list")
            for card in cards:
                anchor = card if drop else card.select_one("h3.title a[href]")
                company = card.select_one(".rd-flw-row-co" if drop else ".company-text strong")
                title = card.select_one(".rd-flw-row-title") if drop else anchor
                loc = card.select_one(".loc")
                if not (anchor and title and company):
                    continue
                url = "https://" + SITES[name][0] + anchor["href"]
                if not valid(name, url) or url in seen:
                    continue
                seen.add(url)
                # Some cards expose only a short language quote. Preserve the
                # employer's words for screening, never score them as a full ad.
                badge = card.select_one(".badge[title]") if not drop else None
                quote = badge["title"].split("\n", 1)[0][:175] if badge else ""
                yield row(company.get_text(strip=True), title.get("title") or title.get_text(" ", strip=True),
                          loc.get_text(" ", strip=True) if loc else "Berlin", url, name, quote, ref="page")


def cached_detail(folder, job):
    # Index titles and locations can be abbreviated. Replay the same verified
    # fields on a cache hit, including a location missing from TP's sitemap.
    from .discovery import stable, replace

    file = folder / (stable("detail-v1:" + job["url"]) + ".txt")
    try:
        age = time.time() - file.stat().st_mtime
        if age < 86400:
            data = json.loads(file.read_bytes())
            # An explicitly unavailable ad can be retried on the next feed refresh.
            if data == {} and age < 1200:
                return {}
            fields = {"title", "location", "description", "company"}
            if isinstance(data, dict) and data.get("description") and fields.issuperset(data):
                return data
    except (OSError, ValueError):
        pass
    data = detail(job)
    if not data or data.get("description"):
        replace(file, json.dumps(data, ensure_ascii=False).encode())
    return data


def portfolio(name):
    """The public homepage exposes one batch. Also check the published job sitemap."""
    from .discovery import row, norm

    seen = set()
    with providers.parsed_page(index(name, "/jobs")) as page:
        data = json.loads(page.select_one("#__NEXT_DATA__").string)["props"]["pageProps"]
        for job in data["initialState"]["jobs"]["found"]:
            org = job["organization"]
            url = "https://" + SITES[name][0] + "/companies/" + org["slug"] + "/jobs/" + job["slug"]
            loc = ", ".join(job["locations"])
            if job.get("workMode") == "remote":
                loc += " Remote"
            if valid(name, url):
                seen.add(url)
                yield row(org["name"], job["title"], loc, url, name, ref="page")
    for url in xml_links(index(name, "/sitemap.xml")):
        if url in seen or not valid(name, url):
            continue
        slug = url.rsplit("/", 1)[-1]
        title = norm(re.sub(r"^\d+-", "", unquote(slug)))
        if not (targeting.SERVICE.search(title) or targeting.ADDITIONAL.search(title)
                or re.search(r"\b(?:(?:process|operational) excellence|process (?:improvement|automation)|"
                             r"continuous improvement|support automation|conversational ai|agentic ai|"
                             r"ai (?:adoption|automation|enablement|integration|transformation|consultant))\b", title)):
            continue
        seen.add(url)
        # A URL is only a hint. Never return the slug as a posting.
        org = url.split("/companies/")[1].split("/")[0]
        yield row(org.replace("-", " "), title, "", url, name, ref="page", fromSitemap=True)
