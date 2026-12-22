"""Public employer feeds and user-supplied links. Only registered sites and
validated tenant names can be requested. Never follow user-supplied redirects.
"""

import base64
import json
import os
import re
import subprocess
import xml.etree.ElementTree as ET
from functools import lru_cache
from urllib.parse import urlsplit, parse_qs, unquote
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup
from .jobs import plain

# Tested against public board responses. Slugs are case-sensitive.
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
    "adelphi": ("Personio", "adelphi"),
    "Instaffo": ("Personio", "instaffo"),
    "Ergotopia": ("Personio", "ergotopia"),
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
        for offset in range(0, 400, 20):
            with requests.post(
                base + "/wday/cxs/" + tenant + "/" + site + "/jobs",
                json=dict(appliedFacets={}, limit=20, offset=offset, searchText="Berlin"),
                timeout=TIMEOUT,
                allow_redirects=False,
                stream=True,
            ) as resp:
                if resp.status_code != 200:
                    raise ValueError("Workday search unavailable")
                raw = resp.raw.read(2_000_001, decode_content=True)
                if len(raw) > 2_000_000:
                    raise ValueError("Search response too large")
                data = json.loads(raw)
            for j in data["jobPostings"]:
                path = j.get("externalPath", "")
                if not path.startswith("/job/"):
                    continue
                yield d.row(
                    company, j["title"], j["locationsText"], base + "/" + site + path, provider, ref="page"
                )
            if not data["jobPostings"] or offset + len(data["jobPostings"]) >= int(data["total"]):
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
    import time

    if not robots(site, int(time.time() / 3600)).can_fetch("CareerDesk", site + path):
        raise ValueError("This site restricts automated reading. Paste the vacancy text.")


def page_data(raw, url, company):
    from .discovery import row

    soup = BeautifulSoup(raw, "html.parser")
    for el in soup.select('script[type="application/ld+json"]'):
        try:
            obj = json.loads(el.string or "")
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
            return row(
                (org.get("name") if isinstance(org, dict) else "") or company,
                j["title"],
                ", ".join(dict.fromkeys(loc)),
                url,
                "Employer site",
                desc,
                j.get("datePosted"),
            )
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
    work = re.fullmatch("(" + SLUG + r")\.wd\d{1,2}\.myworkdayjobs\.com", host)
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
        j = get(site + "/wday/cxs/" + tenant + "/" + route[1] + route[2])["jobPostingInfo"]
        if not j.get("jobDescription"):
            raise ValueError("Workday did not return this description. Paste the posting text.")
        loc = ", ".join([j.get("location") or "", *(j.get("additionalLocations") or [])]).strip(", ")
        return row(
            j.get("company") or tenant.upper(),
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


def from_text(text):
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
    return fields
