"""Optional dedicated, read-only alert mailbox. Never use the delivery token or personal mailbox."""

import email
import email.policy
import imaplib
import os
import re
import ssl
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit, parse_qs, urlencode, unquote
from .providers import parsed_page
from .screening import clean

DOMAINS = {
    "stepstone.de": "Stepstone",
    "linkedin.com": "LinkedIn",
    "indeed.com": "Indeed",
    "indeed.de": "Indeed",
    "glassdoor.de": "Glassdoor",
    "glassdoor.com": "Glassdoor",
    "englishjobs.de": "EnglishJobs.de",
    "wellfound.com": "Wellfound",
    "arbeitsagentur.de": "Agentur für Arbeit",
    "europa.eu": "EURES",
}
REQUIRED = ("DESK_ALERTS_HOST", "DESK_ALERTS_USER", "DESK_ALERTS_PASSWORD")


def configured():
    return os.getenv("DESK_ALERTS_DEDICATED") == "yes" and all(os.getenv(k) for k in REQUIRED)


def provider(url):
    from .discovery import safe

    if not safe(url):
        return None
    h = urlsplit(url).netloc.lower()
    return next(
        (v for k, v in DOMAINS.items() if h in (k, "www." + k, "de." + k, "jobs." + k, "eures." + k)), None
    )


def extract(link, title="", context=""):
    """Read identifiers locally. A forwarded email is a lead, never full evidence."""
    from .discovery import row

    name = provider(link)
    if not name:
        return
    u = urlsplit(link)
    args = parse_qs(u.query)
    codes = {
        k: args[k][0] for k in ("jk", "vjk", "jobId", "jobListingId", "currentJobId", "id", "jl") if k in args
    }
    if (
        not re.search(
            r"/(?:stellenangebote--|jobs?/view/|jobs?/\d|job-listing/|rc/clk|viewjob|jobsuche/jobdetail/|job/|job-details/)",
            u.path,
            re.I,
        )
        and not codes
    ):
        return
    path = re.sub("^/comm/jobs/view/", "/jobs/view/", u.path) if name == "LinkedIn" else u.path
    url = "https://" + u.netloc + path + ("?" + urlencode(codes) if codes else "")
    slug = unquote(u.path.rsplit("/", 1)[-1])
    company = ""
    city = ""
    m = re.match(r"stellenangebote--(.+?)--\d+", slug, re.I)
    if m:
        words = re.split(
            r"-(Berlin|Hamburg|Muenchen|Munich|Potsdam|Deutschlandweit|Remote|Frankfurt|Leipzig|Koeln)-",
            m[1],
            maxsplit=1,
            flags=re.I,
        )
        if len(words) == 3:
            company = words[2].replace("-", " ")
            city = words[1]
        if not title or re.search("view job|ansehen|anzeigen|details|mehr erfahren|zur stelle", title, re.I):
            title = words[0].replace("-", " ")
    if not city:
        city = next(
            (
                x
                for x in ("Berlin", "Potsdam", "Germany Remote", "Remote", "Hamburg", "Munich")
                if x.casefold() in clean(context + " " + title)
            ),
            "",
        )
    if not title:
        title = re.sub(r"-?\d+$", "", slug).replace("-", " ").strip()
    if not title or len(title) > 245:
        return
    if not company and name == "LinkedIn" and " at " in title:
        title, company = title.rsplit(" at ", 1)
    return row(company or name, title, city, url, name, snippet=True)


def parse_message(raw):
    msg = email.message_from_bytes(raw, policy=email.policy.default)
    body = msg.get_body(preferencelist=("html", "plain"))
    if not body:
        return
    text = body.get_content()
    if body.get_content_type() == "text/html":
        with parsed_page(text) as soup:
            for a in soup.select("a[href]")[:120]:
                container = a.find_parent(["li", "article", "td", "p", "div"]) or a
                j = extract(a["href"], a.get_text(" ", strip=True), container.get_text(" ", strip=True)[:350])
                if j:
                    yield j
    else:
        for m in re.finditer(r"https://[^\s<>]+", text):
            ctx = text[max(0, m.start() - 120) : m.start()].strip()
            j = extract(m[0].rstrip(").,"), ctx.splitlines()[-1] if ctx else "", ctx)
            if j:
                yield j


def messages():
    if not configured():
        return
    start = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%d-%b-%Y")
    with imaplib.IMAP4_SSL(
        os.environ[REQUIRED[0]], ssl_context=ssl.create_default_context(), timeout=12
    ) as box:
        box.login(os.environ[REQUIRED[1]], os.environ[REQUIRED[2]])
        if box.select("INBOX", readonly=True)[0] != "OK":
            raise ValueError("Alert folder unavailable")
        ok, ids = box.uid("search", None, "SINCE", start)
        if ok != "OK":
            raise ValueError("Alert search failed")
        found = ids[0].split()
        partial = len(found) > 50
        for uid in reversed(found[-50:]):
            ok, rows = box.uid("fetch", uid, "(BODY.PEEK[]<0.750000>)")
            if ok != "OK":
                partial = True
                continue
            raw = next((r[1] for r in rows if isinstance(r, tuple)), b"")
            if not raw or len(raw) >= 750000:
                partial = True
                continue
            try:
                items = list(parse_message(raw))
                if not items:
                    partial = True
                yield from items
            except (TypeError, LookupError, ValueError, UnicodeError):
                partial = True
        if partial:
            raise ValueError("Some alerts could not be read")


def find_copy(lead, reports):
    """Use a unique, full employer copy when title and employer both agree."""
    from .discovery import stable

    def title(x):
        return re.sub(r"\b(?:[mfwxd] [mfwxd] [mfwxd]|all genders)\b", "", clean(x)).strip()

    matches = {}
    for report in reports:
        for j in (report or {}).get("jobs", []):
            if j.get("snippet") or len(j.get("description", "")) < 180:
                continue
            if (
                title(j["title"]) == title(lead["title"])
                and clean(lead["company"]) == clean(j["company"])
                and (not lead["location"] or clean(lead["location"]) in clean(j["location"]))
            ):
                matches[stable(j["url"])] = j
    if len(matches) == 1:
        j = next(iter(matches.values()))
        return {k: j[k] for k in ("url", "company", "title", "description", "source", "location")}
    return lead
