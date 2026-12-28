"""StepStone and Arbeitsagentur, searched for Berlin roles with fixed search words.

Only these words leave the app, never the board, CV or saved filters. StepStone runs
through Firecrawl, costs credits and stays off until FIRECRAWL_API_KEY is set.
"""

import gzip
import json
import os
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from urllib.parse import urlsplit
from uuid import uuid4
from zoneinfo import ZoneInfo

import requests

from . import providers, screening

STEPSTONE = "StepStone search"  # Forwarded alerts already use the label "Stepstone".
AGENCY = "Arbeitsagentur"
# Five of these per working day take turns, which fits Firecrawl's 1,000 free credits a month.
STEPSTONE_WORDS = (
    "Operational Excellence",
    "AI Transformation",
    "Customer Experience Manager",
    "Process Excellence",
    "KI-Manager",
    "Change Management",
    "Senior Program Manager",
    "Digitale Transformation",
)
PAID_SEARCHES_PER_DAY = 5
AGENCY_WORDS = (
    "Process Excellence",
    "Prozessmanagement",
    "AI Transformation",
    "Customer Experience",
    "Program Manager",
    "KI-Manager",
    "AI Manager",
    "Operational Excellence",
    "Lean Management",
    "Prozessmanager",
    "Change Manager",
    "Digitale Transformation",
    "Digitalisierung",
    "KI Projektmanager",
    "AI Enablement",
    "Künstliche Intelligenz",
    "Service Excellence",
)
# Firecrawl charges 5 credits per StepStone search and per full ad.
PAID_ADS_PER_DAY = 3
AGENCY_PAGES_PER_SCAN = 40
AGENCY_SITE = "https://www.arbeitsagentur.de"
AGENCY_API = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs"


def enabled():
    return [AGENCY, STEPSTONE] if os.getenv("FIRECRAWL_API_KEY") else [AGENCY]


def today():
    return datetime.now(ZoneInfo("Europe/Berlin")).date()


def working_day():
    return today().weekday() < 5


def stepstone_words():
    weeks, day = divmod(today().toordinal() - 1, 7)
    first = (weeks * 5 + min(day, 4)) * PAID_SEARCHES_PER_DAY  # Counts working days only.
    return [STEPSTONE_WORDS[(first + i) % len(STEPSTONE_WORDS)] for i in range(PAID_SEARCHES_PER_DAY)]


def cache_seconds():
    """Pay for StepStone searches once per working day. Weekends reuse Friday's list."""
    return {AGENCY: 7200, STEPSTONE: (20 if working_day() else 72) * 3600}


def request(method, url, limit=4_000_000, timeout=providers.TIMEOUT, headers=None, **kwargs):
    headers = {"User-Agent": "CareerDesk/1.0 (personal job search)", **(headers or {})}
    with requests.request(
        method, url, headers=headers, timeout=timeout, allow_redirects=False, stream=True, **kwargs
    ) as resp:
        if resp.status_code != 200:
            raise ValueError("Source unavailable")
        raw = bytearray()
        for part in resp.iter_content(65536):
            raw.extend(part)
            if len(raw) > limit:
                raise ValueError("Search response too large")
        return json.loads(raw)


def firecrawl(calls):
    """Run StepStone tools in one request. Results keep the order of the calls."""
    tools = [{"provider": "stepstone-de", "capability": name, "options": options} for name, options in calls]
    try:
        data = request(
            "POST",
            "https://api.firecrawl.dev/v2/scrape",
            timeout=(8, 90),
            headers={"Authorization": "Bearer " + os.environ["FIRECRAWL_API_KEY"], "x-request-id": str(uuid4())},
            json={"alexandria": tools},
        )
    except requests.RequestException:
        # A timed-out request may still be billed, so the feed reader must not repeat it.
        raise ValueError("Firecrawl did not answer") from None
    return data["data"]["alexandria"]


def search(source):
    yield from agency_jobs() if source == AGENCY else stepstone_jobs()


def agency_jobs():
    from . import discovery as d

    seen = set()
    for words in AGENCY_WORDS:
        data = request(
            "GET",
            AGENCY_API,
            headers={"X-API-Key": "jobboerse-jobsuche"},  # Public client name, not a secret.
            params=dict(
                angebotsart=1,
                was=words,
                wo="Berlin",
                umkreis=25,
                veroeffentlichtseit=28,
                pav="false",
                page=1,
                size=50,
            ),
        )
        jobs = data.get("ergebnisliste") or []
        if not jobs and data["maxErgebnisse"]:
            raise ValueError("Unexpected Arbeitsagentur format")
        for j in jobs:
            number = str(j.get("referenznummer") or "")
            if number in seen or not re.fullmatch(r"[\w-]{1,60}", number):
                continue
            seen.add(number)
            towns = [(x.get("adresse") or {}).get("ort") for x in j.get("stellenlokationen") or []]
            towns = sorted(dict.fromkeys(filter(None, towns)), key=lambda town: town != "Berlin")
            yield d.row(
                j.get("firma"),
                j.get("stellenangebotsTitel"),
                ", ".join(towns),
                AGENCY_SITE + "/jobsuche/jobdetail/" + number,
                AGENCY,
                published=(j.get("veroeffentlichungszeitraum") or {}).get("von"),
                snippet=True,
            )


def stepstone_id(url):
    u = urlsplit(url or "")
    found = re.search(r"--(\d{5,12})-inline\.html$", u.path)
    return found[1] if found and u.netloc == "www.stepstone.de" else None


def earlier(file, rows):
    """Words take turns, so keep what the other words found in the last seven days."""
    try:
        old = json.loads(gzip.decompress(file.read_bytes()))
    except (OSError, ValueError, EOFError):
        return []
    found = {row["url"] for row in rows}
    oldest = (today() - timedelta(days=7)).isoformat()
    return [
        row for row in old
        if row.get("asked", "") > oldest and row["words"] not in stepstone_words() and row["url"] not in found
    ]


def stepstone_jobs():
    from . import discovery as d

    seen = set()
    failed = False
    asked = stepstone_words()
    calls = [("jobs/search_jobs", {"keyword": words, "location": "Berlin"}) for words in asked]
    for words, result in zip(asked, firecrawl(calls)):
        if result.get("error"):
            failed = True
            continue
        for j in result["data"]["jobs"]:
            number = stepstone_id(j["url"])
            if not number or number in seen:
                continue
            seen.add(number)
            yield d.row(
                re.sub(r"_\d{4}-\d\d-\d\d.*", "", j["company"]),  # Some names carry a time stamp.
                j["title"],
                j["location"],
                j["url"].split("?")[0],
                STEPSTONE,
                j.get("snippet"),
                j.get("date_posted"),
                snippet=True,
                words=words,
                asked=today().isoformat(),
            )
    if failed:
        raise ValueError("A StepStone search failed")


def agency_text(url):
    from . import discovery as d

    providers.allowed(AGENCY_SITE, urlsplit(url).path)
    job = providers.page_data(d.download(url, 5_000_000), url, "")
    # Only the structured posting names an employer. Other page text is not the ad.
    return job["description"] if job["company"] else ""


def complete(folder, matches, saved, match):
    """Turn leads into full postings. Free copies come first, then a few paid StepStone ads."""
    from . import discovery as d

    file = folder / "full-ads.json"
    try:
        ads = json.loads(file.read_text())
    except (OSError, ValueError):
        ads = {}
    before = len(ads)
    day = today().isoformat()

    def leads(source):
        found = [j for j in matches if j["source"] == source and j.get("snippet")]
        return sorted(found, key=lambda j: (-j["rank"], j["url"]))

    def fill(job):
        text = ads.get(job["url"], {}).get("text", "")
        if len(text) >= 180:
            job.update(description=text, snippet=False)
            job.update(match(job) or {})

    def read(job):
        try:
            text = agency_text(job["url"])
            if text:
                ads[job["url"]] = {"at": day, "text": text}
        except Exception:
            pass  # Keep the link as a lead.

    free = [j for j in leads(AGENCY) if j["url"] not in ads][:AGENCY_PAGES_PER_SCAN]
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(read, free))
    for job in leads(AGENCY):
        fill(job)

    full = [j for j in matches if not j.get("snippet") and len(j.get("description", "")) >= 180]
    copies = {key: j for j in full for key in d.identities(j)}
    for job in leads(STEPSTONE):
        copy = next((copies[key] for key in sorted(d.identities(job)) if key in copies), None)
        if copy:
            fields = ("url", "company", "title", "description", "source", "location")
            job.update({k: copy[k] for k in fields}, snippet=False)
        else:
            fill(job)

    left = PAID_ADS_PER_DAY - sum(ad["at"] == day and "paid" in ad for ad in ads.values())
    if os.getenv("FIRECRAWL_API_KEY") and working_day() and left > 0:
        known = set().union(*(d.identities(j) for j in saved))
        roles = d.index_roles(saved)
        wanted = []
        for job in leads(STEPSTONE):
            keys = d.identities(job)
            checks = screening.assess(job)
            if job["url"] in ads or known & keys or d.known_role(job, roles) or "blocked" in (checks["languageState"], checks["locationState"]):
                continue
            known |= keys
            wanted.append(job)
        wanted = wanted[:left]
        try:
            calls = [("jobs/get_job", {"job_id": stepstone_id(j["url"])}) for j in wanted]
            for job, result in zip(wanted, firecrawl(calls) if calls else []):
                if result.get("error"):
                    continue
                text = result["data"].get("description") or ""
                text = d.plain(re.sub(r"\*\*|^#+ ", "", text, flags=re.M))[:25000]
                # Remember an empty ad too, so it is never paid for twice.
                ads[job["url"]] = {"at": day, "text": text, "paid": True}
                fill(job)
        except Exception:
            pass  # Keep the links as leads.

    if len(ads) != before:
        oldest = (today() - timedelta(days=90)).isoformat()
        ads = {url: ad for url, ad in ads.items() if ad["at"] >= oldest}
        d.replace(file, json.dumps(ads, ensure_ascii=False).encode())
