"""Public employer feeds and links that the owner pastes.

The daily search asks registered sites and validated tenant names only. A pasted link may
lead to any public page: read_page() starts there and open_page() holds the safety checks.
"""

import base64
from contextlib import contextmanager
import ipaddress
import json
import os
import re
import socket
import subprocess
import time
import xml.etree.ElementTree as ET
from fnmatch import fnmatchcase
from functools import lru_cache
from urllib.parse import urljoin, urlsplit, parse_qs, unquote
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup
from requests.utils import requote_uri
from .jobs import plain, read_board

# Tested against public board responses. Slugs are case-sensitive.
# Workday employers are only listed if the robots.txt of their job site allows robots.
CATALOG = {
    "Accor": ("SmartRecruiters", "AccorHotel"),
    "Alan": ("Ashby", "alan"),
    "Andercore": ("Ashby", "andercore"),
    "Asana": ("Greenhouse", "asana"),
    "Blacklane": ("Greenhouse", "blacklane"),
    "Braze": ("Greenhouse", "braze"),
    "Canonical": ("Greenhouse", "canonical"),
    "Cloudflare": ("Greenhouse", "cloudflare"),
    "Cohere": ("Ashby", "cohere"),
    "Contentful": ("Greenhouse", "contentful"),
    "Databricks": ("Greenhouse", "databricks"),
    "Datadog": ("Greenhouse", "datadog"),
    "Deepgram": ("Ashby", "deepgram"),
    "Elastic": ("Greenhouse", "elastic"),
    "ElevenLabs": ("Ashby", "elevenlabs"),
    "Figma": ("Greenhouse", "figma"),
    "Freenow": ("Greenhouse", "freenow"),
    "GitLab": ("Greenhouse", "gitlab"),
    "Grafana Labs": ("Greenhouse", "grafanalabs"),
    "Helsing": ("Ashby", "helsing"),
    "Intercom": ("Greenhouse", "intercom"),
    "Lalamove": ("Lever", "lalamove"),
    "LangChain": ("Ashby", "langchain"),
    "Lemonade": ("Ashby", "lemonade"),
    "Linear": ("Ashby", "linear"),
    "LiveKit": ("Ashby", "livekit"),
    "METRO": ("SmartRecruiters", "METROMAKRO"),
    "MongoDB": ("Greenhouse", "mongodb"),
    "Notion": ("Ashby", "notion"),
    "Okta": ("Greenhouse", "okta"),
    "Omio": ("SmartRecruiters", "Omio"),
    "OpenAI": ("Ashby", "openai"),
    "Palantir": ("Lever", "palantir"),
    "Parloa": ("Ashby", "parloa"),
    "Perplexity": ("Ashby", "perplexity"),
    "Pigment": ("Lever", "pigment"),
    "Pinterest": ("Greenhouse", "pinterest"),
    "Pleo": ("Ashby", "pleo"),
    "PostHog": ("Ashby", "posthog"),
    "Ramboll": ("SmartRecruiters", "Ramboll3"),
    "Red Bull": ("SmartRecruiters", "RedBull"),
    "Reddit": ("Greenhouse", "reddit"),
    "Replit": ("Ashby", "replit"),
    "RevenueCat": ("Ashby", "revenuecat"),
    "Sopra Steria": ("SmartRecruiters", "SopraSteria1"),
    "Stripe": ("Greenhouse", "stripe"),
    "Supabase": ("Ashby", "supabase"),
    "Synthesia": ("Ashby", "synthesia"),
    "Tipico": ("SmartRecruiters", "Tipico"),
    "Turner & Townsend": ("SmartRecruiters", "TurnerTownsend"),
    "Twilio": ("Greenhouse", "twilio"),
    "Upvest": ("Ashby", "upvest"),
    "Wooga": ("Greenhouse", "wooga"),
    "zooplus": ("SmartRecruiters", "zooplusSE"),
    "Hugging Face": ("Workable", "huggingface"),
    "bunq": ("Recruitee", "bunq"),
    "Merantix Momentum": ("Personio", "merantix-momentum"),
    "getquin": ("Personio", "getquin"),
    "A11": ("Greenhouse", "projectaservicesgmbhcokg"),
    "Amazon / AWS": ("Amazon", "DEU"),
    "GEA": ("Workday", "gea.wd3.myworkdayjobs.com/GEACareers"),
    "Boston Scientific": ("SuccessFactors", "jobs.bostonscientific.com"),
    "Schaeffler": ("SuccessFactors", "jobs.schaeffler.com"),
    "Paradox Interactive": ("Teamtailor", "career.paradoxplaza.com"),
    "Personio": ("Personio", "personio"),
    "Merantix": ("Personio", "merantix"),
    "1KOMMA5°": ("Personio", "1komma5grad"),
    "Thermondo": ("Personio", "thermondo"),
    "gridX": ("Personio", "gridx"),
    "Vivira": ("Personio", "vivira"),
    "Everphone": ("Personio", "everphone"),
    "voiio": ("Personio", "voiio"),
    "Solactive": ("Personio", "solactive"),
    "Instaffo": ("Personio", "instaffo"),
    "Ergotopia": ("Personio", "ergotopia"),
    "Accenture": ("Workday", "accenture.wd103.myworkdayjobs.com/AccentureCareers"),
    "Airbnb": ("Greenhouse", "airbnb"),
    "Amcor": ("SuccessFactors", "jobs-sf.amcor.com"),
    "BestSecret": ("SuccessFactors", "careersportal.bestsecret.com"),
    "BEW Berliner Energie und Wärme": ("SmartRecruiters", "BEW"),
    "BLP Digital": ("Ashby", "blp-digital"),
    "Circle K": ("Workday", "circlek.wd3.myworkdayjobs.com/CircleKStoreJobs"),
    "Clariness": ("Greenhouse", "clariness"),
    "EPI Company": ("Teamtailor", "careers.epicompany.eu"),
    "Holafly": ("Teamtailor", "careers.holafly.com"),
    "immowelt": ("Ashby", "immowelt"),
    "IONOS": ("Greenhouse", "ionos2"),
    "LGC Group": ("SmartRecruiters", "LGCGroup"),
    "NiCE": ("Greenhouse", "nice"),
    "Prior Labs": ("Ashby", "prior-labs"),
    "rebuy": ("Recruitee", "rebuy"),
    "Resonance": ("Ashby", "resonance"),
    "Rohlik Group": ("Ashby", "rohlik"),
    "Shine": ("Teamtailor", "careers.shine.co"),
    "Solaris": ("Greenhouse", "solarisbank"),
    "Springer Nature": ("Workday", "springernature.wd3.myworkdayjobs.com/SpringerNatureCareers"),
    "Sunday Natural": ("Ashby", "sunday-natural"),
    "Takeda": ("Workday", "takeda.wd502.myworkdayjobs.com/External"),
    "Vestas": ("SuccessFactors", "careers.vestas.com"),
    "Voyfai": ("Ashby", "voyfai"),
    "yoummday": ("Ashby", "yoummday"),
}
TYPES = {"Workday", "Personio", "SuccessFactors", "Amazon", "Teamtailor", "Workable", "Recruitee"}
PAGES = {
    "careers.bunq.com": "bunq",
    "jobs.sap.com": "SAP",
    "jobs.bostonscientific.com": "Boston Scientific",
    "jobs.schaeffler.com": "Schaeffler",
    "www.gea.com": "GEA",
    "jobs.zalando.com": "Zalando",
    "flix.careers": "Flix",
    "berlinstartupjobs.com": "Berlin Startup Jobs",
    "www.amazon.jobs": "Amazon / AWS",
    "amazon.jobs": "Amazon / AWS",
    "careers.oracle.com": "Oracle",
    "career.paradoxplaza.com": "Paradox Interactive",
    "jobs.bayer.com": "Bayer",
    "jobs.bmwgroup.com": "BMW",
    "careers.allianz.com": "Allianz",
    "jobs.siemens-energy.com": "Siemens Energy",
    "careers.microsoft.com": "Microsoft",
    "www.google.com": "Google",
    "jobs.bosch.com": "Bosch",
    "careers.salesforce.com": "Salesforce",
    "jobs.pwc.de": "PwC",
    "careers.ey.com": "EY",
    "jobs-sf.amcor.com": "Amcor",
    "careersportal.bestsecret.com": "BestSecret",
    "careers.vestas.com": "Vestas",
}
SLUG = r"[a-z0-9][a-z0-9-]{0,61}"
TIMEOUT = (8, 12)


def optional_sources():
    from . import german_boards
    from .alerts import configured

    names = ["Jobicy", *german_boards.enabled()]
    if os.getenv("ADZUNA_APP_ID") and os.getenv("ADZUNA_APP_KEY"):
        names.append("Adzuna")
    if configured():
        names.append("Forwarded alerts")
    return names


def additional(source):
    from . import discovery as d
    from . import german_boards

    if source == "Forwarded alerts":
        from .alerts import messages

        yield from messages()
    elif source in (german_boards.AGENCY, german_boards.STEPSTONE):
        yield from german_boards.search(source)
    elif source == "Jobicy":
        for j in d.get("https://jobicy.com/api/v2/remote-jobs", geo="germany", count=50)["jobs"]:
            yield d.row(
                j["companyName"],
                j["jobTitle"],
                (j.get("jobGeo") or "") + " Remote",
                j["url"],
                source,
                j["jobDescription"],
                j.get("pubDate"),
            )
    elif source == "Adzuna":
        for term in (
            "process excellence",
            "AI transformation",
            "operational excellence",
            "program manager",
            "continuous improvement",
        ):
            data = d.get(
                "https://api.adzuna.com/v1/api/jobs/de/search/1",
                app_id=os.environ["ADZUNA_APP_ID"],
                app_key=os.environ["ADZUNA_APP_KEY"],
                what=term,
                where="Berlin",
                results_per_page=50,
            )
            for j in data["results"]:
                yield d.row(
                    j["company"]["display_name"],
                    j["title"],
                    j["location"]["display_name"],
                    j["redirect_url"],
                    source,
                    j["description"],
                    j.get("created"),
                    snippet=True,
                )


def xml(raw):
    if re.search(rb"<!ENTITY|<!DOCTYPE", raw, re.I):
        raise ValueError("Unexpected feed format")
    return ET.fromstring(raw)


def listings(company, provider, slug):
    from . import discovery as d

    if provider == "Personio":
        base = "https://" + slug + ".jobs.personio.de"
        root = xml(d.download(base + "/xml", language="en"))
        for p in root.findall("position"):
            ref = p.findtext("id", "")
            if not ref.isdigit():
                continue
            text = "\n".join(x.text or "" for x in p.findall(".//jobDescription/value"))
            offices = [p.findtext("office", "")] + [
                x.text or "" for x in p.findall(".//additionalOffices/office")
            ]
            yield d.row(
                company,
                p.findtext("name"),
                ", ".join(offices),
                base + "/job/" + ref + "?language=en",
                provider,
                text,
                p.findtext("createdAt"),
                ref="page" if len(plain(text)) < 180 else "",
            )
    elif provider == "Amazon":
        for offset in range(0, 2000, 100):
            data = d.get(
                "https://www.amazon.jobs/en/search.json",
                **{"normalized_country_code[]": "DEU", "offset": offset, "result_limit": 100},
            )
            for j in data["jobs"]:
                loc = [j.get("location") or ""]
                for entry in j.get("locations") or []:
                    try:
                        place = json.loads(entry) if isinstance(entry, str) else entry
                        if place.get("countryIso2a") == "DE":
                            loc.append(place.get("location") or "")
                    except (TypeError, ValueError):
                        continue
                if not any("Berlin" in x or "Virtual" in x for x in loc):
                    continue
                text = "\n".join(
                    j.get(k) or ""
                    for k in ("description", "basic_qualifications", "preferred_qualifications")
                )
                yield d.row(
                    company,
                    j["title"],
                    ", ".join(dict.fromkeys(loc)).replace("Virtual", "Remote"),
                    "https://www.amazon.jobs" + j["job_path"],
                    provider,
                    text,
                    j.get("updated_time"),
                )
            if not data["jobs"] or offset + len(data["jobs"]) >= int(data["hits"]):
                return
        raise ValueError("Amazon result limit reached")
    elif provider in ("SuccessFactors", "Teamtailor"):
        site = "https://" + slug
        path = "/sitemap.xml" if provider == "SuccessFactors" else "/jobs.rss"
        allowed(site, path)
        root = xml(d.download(site + path))
        if root.tag.endswith("urlset"):
            for tag in root.findall(".//{*}loc"):
                url = tag.text or ""
                if url.startswith(site + "/job/Berlin-"):
                    title = unquote(url.split("/job/Berlin-")[1].split("/")[0]).replace("-", " ")
                    yield d.row(company, title, "Berlin", url, provider, ref="page")
        elif root.tag == "rss":
            for item in root.findall(".//item"):
                loc = ", ".join(x.text for x in item.findall(".//{*}location") if x.text and x.text.strip())
                if not loc:
                    loc = ", ".join(x.text for x in item.findall(".//{*}city") if x.text)
                if item.findtext("remoteStatus") == "fully":
                    loc += " Remote"
                yield d.row(
                    company,
                    item.findtext("title"),
                    loc,
                    item.findtext("link"),
                    provider,
                    item.findtext("description"),
                    item.findtext("pubDate"),
                )
        else:
            raise ValueError("No readable public job feed")
    elif provider == "Workday":
        host, site = slug.split("/")
        tenant = host.split(".")[0]
        base = "https://" + host
        offset, total = 0, 0
        pauses = [15, 10, 5]  # Seconds to wait when the site answers "too many requests". After that, the pages read so far are used.
        while offset < 400:
            with requests.post(
                base + "/wday/cxs/" + tenant + "/" + site + "/jobs",
                json=dict(appliedFacets={}, limit=20, offset=offset, searchText="Berlin"),
                timeout=TIMEOUT,
                allow_redirects=False,
                stream=True,
            ) as resp:
                status = resp.status_code
                raw = resp.raw.read(2_000_001, decode_content=True) if status == 200 else b""
            if status == 429 and pauses:
                time.sleep(pauses.pop())
                continue
            if status != 200:
                raise ValueError("Workday search unavailable")
            if len(raw) > 2_000_000:
                raise ValueError("Search response too large")
            data = json.loads(raw)
            for j in data["jobPostings"]:
                path = j.get("externalPath", "")
                if not path.startswith("/job/"):
                    continue
                # A job in several places only says "13 Locations", and some employers name no place here.
                # Then the main city comes from the address: /job/Berlin/AI-Transformation-Lead_R1
                place = j.get("locationsText") or ""
                if not place or re.fullmatch(r"\d+ Locations", place):
                    place = path.split("/")[2].replace("-", " ")
                yield d.row(company, j["title"], place, base + "/" + site + path, provider, ref="page")
            offset += 20
            total = max(total, int(data["total"]))  # Only the first page names the number, the others say 0.
            if not data["jobPostings"] or offset >= total:
                return
        raise ValueError("Workday result limit reached")
    elif provider == "Workable":
        for j in d.get("https://apply.workable.com/api/v1/widget/accounts/" + slug, details="true")["jobs"]:
            loc = ", ".join(
                filter(None, [j.get("city"), j.get("country"), "Remote" if j.get("telecommuting") else ""])
            )
            for place in j.get("locations") or []:
                if isinstance(place, dict) and place.get("countryCode") == "DE":
                    loc += ", " + (place.get("city") or "Germany") + ", Germany"
            yield d.row(
                company,
                j["title"],
                loc,
                j["url"],
                provider,
                "\n".join(j.get(k) or "" for k in ("description", "requirements", "benefits")),
                j.get("published_on"),
            )
    elif provider == "Recruitee":
        for j in d.get("https://" + slug + ".recruitee.com/api/offers/")["offers"]:
            yield d.row(
                company,
                j["title"],
                (j.get("location") or "") + (" Remote" if j.get("remote") else ""),
                j["careers_url"],
                provider,
                (j.get("description") or "") + "\n" + (j.get("requirements") or ""),
                j.get("published_at"),
            )


@lru_cache(maxsize=32)
def robots(site, hour):
    from .discovery import download

    rules = RobotFileParser()
    rules.parse(download(site + "/robots.txt", 400000).decode("utf-8", "replace").splitlines())
    return rules


def allowed(site, path):
    if not robots(site, int(time.time() / 3600)).can_fetch("CareerDesk", site + path):
        raise ValueError("This site restricts automated reading. Paste the vacancy text.")


def standard_data(soup, url, company):
    """The JobPosting data that employers add to a page so that Google can list the job."""
    from .discovery import row

    for el in soup.select('script[type="application/ld+json"]'):
        try:
            obj = json.loads(el.string or "", strict=False)
        except ValueError:
            continue
        queue = obj if isinstance(obj, list) else [obj]
        for j in queue:
            if not isinstance(j, dict):
                continue
            if isinstance(j.get("@graph"), list):
                queue.extend(j["@graph"])
            if "JobPosting" not in str(j.get("@type")) or not j.get("title"):
                continue
            loc = []
            for field in ("jobLocation", "applicantLocationRequirements"):
                places = j.get(field) or []
                for item in places if isinstance(places, list) else [places]:
                    if isinstance(item, str):
                        loc.append(item)
                        continue
                    if not isinstance(item, dict):
                        continue
                    addr = item.get("address", item)
                    if isinstance(addr, list):
                        addr = addr[0] if addr else None
                    if isinstance(addr, str):
                        loc.append(addr)
                        continue
                    if not isinstance(addr, dict):
                        continue
                    for k in ("addressLocality", "addressRegion", "addressCountry", "name"):
                        v = addr.get(k)
                        if isinstance(v, dict):
                            v = v.get("name")
                        if isinstance(v, str) and v:
                            loc.append(v)
            if "TELECOMMUTE" in str(j.get("jobLocationType")):
                loc.append("Remote")
            org = j.get("hiringOrganization") or {}
            desc = "\n".join(
                str(j.get(k) or "") for k in ("description", "responsibilities", "qualifications", "skills")
            )
            if not plain(desc):
                continue
            yield row(
                (org.get("name") if isinstance(org, dict) else "") or company,
                j["title"],
                ", ".join(dict.fromkeys(loc)),
                url,
                "Employer site",
                desc,
                j.get("datePosted"),
            )


@contextmanager
def parsed_page(raw):
    """Only plain values leave the parser. Break tree cycles even on early return."""
    soup = BeautifulSoup(raw, "html.parser")
    del raw
    try:
        yield soup
    finally:
        # The document root may have no next_element, so decompose() on
        # the root alone can leave entire child trees linked until cyclic GC.
        soup.clear(decompose=True)
        soup.decompose()


def page_data(raw, url, company):
    from .discovery import row

    with parsed_page(raw) as soup:
        for job in standard_data(soup, url, company):
            return job
        title = soup.select_one('h1, [data-careersite-propertyid="title"]')
        loc = soup.select_one(
            '[data-careersite-propertyid="location"],.jobLocation,.job-location,[itemprop=jobLocation]'
        )
        body = soup.select_one(
            '[data-careersite-propertyid="description"],[itemprop=description],.job-description,.jobdescription,.job-body,article,main'
        )
        if not body or not title or len(body.get_text(strip=True)) < 180:
            raise ValueError("Full description unavailable. Paste the vacancy text or choose a screenshot.")
        for node in body.select("nav,footer,script,style,form,aside"):
            node.decompose()
        text = body.get_text("\n", strip=True)
        if company == "GEA":
            text = text.split("Related jobs")[0]
        return row(
            company,
            title.get_text(" ", strip=True),
            loc.get_text(" ", strip=True) if loc else "",
            url,
            "Employer site",
            text,
        )


def public_page(link):
    from .discovery import download, get, row, safe

    if not safe(link) or len(link) > 2500:
        raise ValueError("Use the public HTTPS posting link.")
    u = urlsplit(link)
    host = u.netloc.lower()
    site = "https://" + host
    path = u.path.split("/apply/")[0].removesuffix("/apply").rstrip("/")
    if ".." in unquote(path) or "\\" in unquote(path):
        raise ValueError("Check the posting link.")
    work = re.fullmatch("(" + SLUG + r")\.wd\d{1,3}\.myworkdayjobs\.com", host)
    route = re.fullmatch(r"/(?:[a-z]{2}-[A-Z]{2}/)?([\w-]{1,90})(/job/.+)", path)
    if work and route:
        tenant = work[1]
        url = site + path
        ref = re.search(r"(JR-\d+)", path)
        if tenant == "gea" and ref:
            alt = "https://www.gea.com/en/careers/apply-now/item/?job=" + ref[1]
            try:
                j = public_page(alt)
                if not j["location"] and "/Berlin/" in path:
                    j["location"] = "Berlin"
                return j
            except (ValueError, requests.RequestException):
                pass
        data = get(site + "/wday/cxs/" + tenant + "/" + route[1] + route[2])
        j, org = data["jobPostingInfo"], data.get("hiringOrganization") or {}
        if not j.get("jobDescription"):
            raise ValueError("Workday did not return this description. Paste the posting text.")
        loc = ", ".join([j.get("location") or "", *(j.get("additionalLocations") or [])]).strip(", ")
        return row(
            "GEA" if tenant == "gea" else org.get("name") or tenant.upper(),
            j["title"],
            loc,
            url,
            "Workday",
            j["jobDescription"],
            j.get("startDate"),
        )
    personio = re.fullmatch("(" + SLUG + r")\.jobs\.personio\.(?:de|com)", host)
    if personio and re.fullmatch(r"/job/\d+", path):
        for j in listings(personio[1], "Personio", personio[1]):
            if urlsplit(j["url"]).path == path and len(j["description"]) >= 180:
                return j
    recruit = re.fullmatch("(" + SLUG + r")\.recruitee\.com", host)
    if recruit or (host == "apply.workable.com" and re.match("/" + SLUG + "/", path)):
        slug = recruit[1] if recruit else path.split("/")[1]
        tenants = (
            [(name, s) for name, (p, s) in CATALOG.items() if p == "Workable"]
            if slug == "j"
            else [(slug, slug)]
        )
        for name, tenant in tenants:
            for j in listings(name, "Recruitee" if recruit else "Workable", tenant):
                if urlsplit(j["url"]).path.rstrip("/") == path:
                    return j
    known = (
        host in PAGES
        or personio
        or re.fullmatch(SLUG + r"\.(?:teamtailor\.com|successfactors\.(?:com|eu)|oraclecloud\.com)", host)
    )
    if not known:
        raise ValueError("Site not connected. Paste the full vacancy once or choose a screenshot.")
    if host == "www.google.com" and not path.startswith("/about/careers/"):
        raise ValueError("Use the Google Careers listing.")
    args = parse_qs(u.query)
    from urllib.parse import urlencode

    params = {
        k: args[k][0]
        for k in (
            "job",
            "id",
            "jobId",
            "jobid",
            "pid",
            "career_job_req_id",
            "company",
            "lang",
            "language",
            "reqNo",
        )
        if k in args
    }
    canonical = u.path.removesuffix("/apply") + ("?" + urlencode(params) if params else "")
    allowed(site, canonical)
    return page_data(
        download(site + canonical, 5_000_000), site + canonical, PAGES.get(host, host.split(".")[0])
    )


PASTE = " Copy the text of the page and choose Fill from pasted text."
PAGE_LIMIT = 5_000_000
CLOSED = ("LinkedIn", "Stepstone", "Indeed", "Glassdoor")  # never read by this app
# Words that some recruiting systems write in the place of the employer.
NO_EMPLOYER = re.compile(r"personal(?:abteilung)?|human resources|hr|karriere|careers?|jobs?|recruiting", re.I)
BLOCKS = re.compile(rb"(?i)</?(?:br|p|div|li|ul|ol|h[1-6]|table|t[rdh]|d[td]|section|article|header|main)\b")


def public_address(url):
    """Only sites on the public internet. Never this server or a private network."""
    try:
        u = urlsplit(url)
        # The certificate check of HTTPS covers a name that changes its address after this point.
        found = socket.getaddrinfo(u.hostname, 443, type=socket.SOCK_STREAM)
        return u.port in (None, 443) and all(ipaddress.ip_address(x[4][0]).is_global for x in found)
    except (OSError, ValueError):
        return False


def permitted(rules, path):
    """robots.txt as in RFC 9309: of the rules for every reader, the longest match decides."""
    best = 0, True
    groups = r"(?im)((?:^[ \t]*user-agent:.*\s+)+)((?:^(?![ \t]*user-agent:).*\n?)*)"
    for agents, body in re.findall(groups, rules):
        if not re.search(r"(?im):\s*(?:\*|careerdesk)\s*$", agents):
            continue
        for verb, rule in re.findall(r"(?im)^\s*(allow|disallow):[ \t]*([^\s#]+)", body):
            pattern = re.sub(r"([\[?])", r"[\1]", rule)
            pattern = pattern[:-1] if pattern.endswith("$") else pattern + "*"
            if fnmatchcase(path, pattern):
                best = max(best, (len(rule), verb.lower() == "allow"))
    return best[1]


def one_request(web, url, limit):
    """Ask for one address. A redirect is not followed, so open_page() can check it first."""
    with web.get(url, timeout=TIMEOUT, allow_redirects=False, stream=True) as answer:
        body = bytearray()
        for part in answer.iter_content(65536):
            body.extend(part)
            if len(body) > limit:
                break
        return answer, bytes(body)


def open_page(url):
    """Read one public page that the owner asked for. Every redirect passes the same checks."""
    from .alerts import provider
    from .discovery import safe

    rules = {}
    with requests.Session() as web:  # keeps cookies between two redirects
        web.headers["User-Agent"] = "CareerDesk/1.0 (personal job search)"
        for _ in range(7):
            url = url.split("#")[0]
            if not safe(url) or not public_address(url):
                raise ValueError("Check the link. It must start with https:// and lead to a public page.")
            if provider(url) in CLOSED:
                raise ValueError("The app does not read pages of " + provider(url) + "." + PASTE)
            u = urlsplit(url)
            if u.netloc not in rules:
                answer, text = one_request(web, "https://" + u.netloc + "/robots.txt", 400_000)
                rules[u.netloc] = text.decode("utf-8-sig", "replace") if answer.status_code == 200 else ""
            if not permitted(rules[u.netloc], (u.path or "/") + ("?" + u.query if u.query else "")):
                raise ValueError("This site does not let apps read this page." + PASTE)
            answer, raw = one_request(web, url, PAGE_LIMIT)
            target = web.get_redirect_target(answer)
            if target:
                # Some sites name their own page without encryption.
                url = requote_uri(urljoin(url, target)).replace("http://", "https://", 1)
                continue
            if answer.status_code in (404, 410):
                raise ValueError("The site says that this ad is no longer online. Check the link in your browser.")
            if answer.status_code != 200:
                raise ValueError("The site did not let the app read this page." + PASTE)
            # Every tag costs time and memory, and the server has little of both.
            if len(raw) > PAGE_LIMIT or raw.count(b"<") > 40_000:
                raise ValueError("This page is too large for the app." + PASTE)
            return url, raw
    raise ValueError("This link leads from page to page. Open it and copy the address where you end up.")


def greenhouse_ad(links, boards):
    """Many employers show a Greenhouse ad on their own site. The link then holds its number."""
    number = next((n for link in links for n in parse_qs(urlsplit(link).query).get("gh_jid", [])), "")
    for board in dict.fromkeys(boards) if number else ():
        try:
            return read_board(board, number)[0]
        except (ValueError, IndexError):
            continue  # The name was only a guess.


def site_name(soup):
    tag = soup.select_one('meta[property="og:site_name"][content]')
    return tag["content"] if tag else ""


def page_text(raw):
    """The text of a page in lines, the way a person reads it."""
    # Mark where a block starts and ends before the tags disappear.
    with parsed_page(BLOCKS.sub(b"\1\\g<0>", raw)) as soup:
        top = [soup.title.get_text() if soup.title else "", site_name(soup)]
        for tag in soup.select("script,style,noscript,svg,nav,footer,select,title"):
            tag.decompose()
        # Two neighbouring words need a space. "Berater" and "*in" do not.
        text = re.sub(r"(?<=\w)\0+(?=\w)", " ", soup.get_text("\0")).replace("\0", "")
        lines = (" ".join(line.split()) for line in [*top, *text.split("\1")])
        return "\n".join(line for line in lines if line)


def read_page(link, assistant=None):
    """Any public job page. Labelled job data comes first, the assistant reads what is left.

    `assistant` is a function that finds employer, title, place and posting in a text.
    """
    from .discovery import listing_numbers, row

    def site_names(url):  # careers.example.com gives example, careers
        return urlsplit(url).hostname.split(".")[-2::-1]

    # "Apply" often opens the form. The ad is one step above it.
    link = re.sub(r"/(?:apply|application|applications/new|c/new|bewerben)/?(?=$|[?#])", "", link)
    job = greenhouse_ad([link], site_names(link))
    if job:
        return job
    url, raw = open_page(link)
    boards = re.findall(rb"greenhouse\.io/(?:embed/[^\"'\s]{0,80}?for=|v1/boards/)?([\w-]+)", raw)
    boards = [name.decode() for name in dict.fromkeys(boards)][:4]
    job = greenhouse_ad([url, link], boards + site_names(url))
    if job:
        return job
    with parsed_page(raw) as soup:
        clean = soup.select_one('link[rel="canonical"][href]')
        clean = clean["href"] if clean else ""
        if urlsplit(clean)[:2] == urlsplit(url)[:2] and listing_numbers(clean) & listing_numbers(url):
            url = clean  # the same page without tracking codes
        jobs = list(standard_data(soup, url, ""))
        if len({job["title"] for job in jobs}) > 1:
            raise ValueError("This link leads to several jobs. Open one of them and copy its link.")
        job = jobs[0] if jobs else row("", "", "", url, "Employer site")
        if NO_EMPLOYER.fullmatch(job["company"].strip()):
            job["company"] = site_name(soup)
        for key in ("company", "title", "location"):
            job[key] = " ".join(plain(job[key]).split())
        if len(job["description"]) < 180:
            job["description"] = ""
        if all(job[key] for key in ("company", "title", "location", "description")):
            return job
        if not assistant:
            if not job["description"] and soup.select_one('[itemtype*="JobPosting"]'):
                return page_data(raw, url, "")  # an older way to label the same data
            if not job["description"]:
                raise ValueError("This page does not label its job data." + PASTE)
            return job
    text = page_text(raw)
    if len(text) < 180 and not job["description"]:
        raise ValueError("The site sent no readable text. The ad may be offline, or the page works only in a browser." + PASTE)
    try:
        found = assistant(text)
    except ValueError:
        if not job["description"]:
            raise
        return job  # The labelled data is enough to go on.
    return {**job, **{key: value for key, value in found.items() if not job.get(key)}}


def ocr(encoded):
    """Run local OCR on an authenticated user's resized image, never upload to a service."""
    import io
    from PIL import Image

    if not isinstance(encoded, str) or len(encoded) > 6000000:
        raise ValueError("Choose an image under 4 MB.")
    try:
        raw = base64.b64decode(encoded, validate=True)
        with Image.open(io.BytesIO(raw), formats=("PNG", "JPEG", "WEBP")) as image:
            if image.width * image.height > 9000000:
                raise ValueError("Please crop this screenshot.")
            buf = io.BytesIO()
            image.convert("RGB").save(buf, format="PNG")
        return subprocess.run(
            ["tesseract", "stdin", "stdout", "-l", "eng+deu"],
            input=buf.getvalue(),
            capture_output=True,
            timeout=18,
            check=True,
            env={**os.environ, "OMP_THREAD_LIMIT": "1"},
        ).stdout.decode()[:25000]
    except (OSError, ValueError, subprocess.SubprocessError, Image.DecompressionBombError) as exc:
        raise ValueError("Could not read the screenshot locally. Paste the vacancy text.") from exc


def from_text(text, assistant=None):
    text = str(text or "")[:25000].strip()
    if not text:
        raise ValueError("Paste the complete vacancy or choose a readable screenshot.")
    fields = {"description": text, "source": "Pasted posting"}
    for key, label in (
        ("company", "company|employer|unternehmen"),
        ("title", "title|job title|position|stelle"),
        ("location", "location|standort|ort"),
    ):
        m = re.search(r"^(?:" + label + r")\s*[:|]\s*(.+)$", text, re.I | re.M)
        if m:
            fields[key] = m[1].strip()[:220]
    rows = [x.strip() for x in text.splitlines() if x.strip()][:10]
    if "title" not in fields:
        title = next(
            (
                x
                for x in rows
                if len(x) < 150
                and re.search(
                    r"\b(?:head|manager|lead|director|consultant|expert|specialist|advisor|vice president|berater\w*|leiter\w*)\b",
                    x,
                    re.I,
                )
            ),
            None,
        )
        if title:
            fields["title"] = title
    if not fields.get("location"):
        loc = next(
            (
                x
                for x in rows
                if len(x) < 80
                and re.search(
                    r"\b(?:berlin|remote|potsdam|hamburg|munich|frankfurt|munchen|münchen)\b", x, re.I
                )
            ),
            None,
        )
        if loc:
            fields["location"] = loc
    if "company" not in fields and fields.get("title") in rows:
        i = rows.index(fields["title"])
        candidates = rows[max(0, i - 1) : i] + rows[i + 1 : i + 2]
        org = next(
            (
                x
                for x in candidates
                if x != fields.get("location")
                and len(x) <= 60
                and not re.search(r":|apply|about|stellen|benefit|full.time|\bremote\b", x, re.I)
            ),
            None,
        )
        if org:
            fields["company"] = org
    if assistant:
        try:
            fields.update({key: value for key, value in assistant(text).items() if value})
        except ValueError:
            pass  # The rules above are enough to go on.
    return fields
