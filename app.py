"""Single-user Gradio workspace. Run python app.py --open for local use."""
import os
os.environ["GRADIO_ANALYTICS_ENABLED"] = "False"
import base64
import getpass
import hashlib
import hmac
import secrets
import json
from datetime import date
from pathlib import Path
import re
import sys
import tempfile
from time import monotonic
from collections import deque
from functools import lru_cache
from threading import RLock
import gradio as gr
import site_icons
from backend.documents import render, log_export, named_role
from backend import ai, budget, providers, requirements
from backend.jobs import read_board, import_posting
from backend.schedule import Search
from backend.discovery import rate, owner_facts, rejections, company_key, this_year
from backend.mailer import Mail
from backend.reading import Readings

ROOT = Path(__file__).resolve().parent
COMPASS = site_icons.FAVICON
# Gradio omits the workspace title and custom head on its sign-in screen.
LOGIN_MESSAGE = (
    '<style>@media (pointer:coarse) { input { font-size:16px!important } }</style>'
    "<style>" + (ROOT / "frontend/login.css").read_text() + "</style>"
    '<span id="spree">'
    '<span class="brand"><img src="/favicon.png" width="44" height="44" alt="">Career Desk</span>'
    '<span class="headline">Your next move,<br>in focus.</span>'
    '<span class="summary">Find roles, tailor your CV and track<br>applications in one place.</span>'
    + (ROOT / "frontend/spree.svg").read_text() +
    '</span>'
    '<span class="welcome" role="heading" aria-level="1">Welcome back</span>'
    'Sign in to your private workspace.'
)
DATA = Path(os.environ.get("DESK_DATA", ROOT / "private" / "workspace")).resolve()
STATE = DATA / "desk.json"
CAREER = DATA / "career_projects.json"
CAREER_FIELDS = ("title", "field", "summary", "part", "source", "from", "to", "accent", "wash",
                 "tags", "screens", "flow", "cover", "images")
LOCK = RLock()
CLOUD = any(os.getenv(k) for k in ("DESK_CLOUD", "RENDER", "RENDER_SERVICE_ID"))
STAGES = {"new", "shortlisted", "applied", "interview", "offer", "withdrawn", "rejected", "dismissed"}

# Only these demo folders can be fetched from the signed-in portfolio.
_GALLERY = ROOT / "frontend" / "github"
PACKAGED_ALBUMS = ("spreekorb", "fix", "canyon", "podcast", "silver", "desk", "mapper", "worth")
PACKAGED_COVERS = (*PACKAGED_ALBUMS, "plus")
# The HTML component uses no gr.State. Authentication and the board live elsewhere.
SESSION_CAPACITY = 64


@lru_cache(maxsize=1)
def portfolio_covers():
    """One small response for the grid. Full albums and private views stay on demand."""
    return {name: base64.b64encode((_GALLERY / name / "cover.webp").read_bytes()).decode("ascii")
            for name in PACKAGED_COVERS}


def check_webp(view):
    """A picture that does not come from the repository must be a complete WebP file."""
    raw = base64.b64decode(view, validate=True)
    if raw[:4] != b"RIFF" or raw[8:12] != b"WEBP" or int.from_bytes(raw[4:8], "little") + 8 != len(raw):
        raise ValueError("A private picture is missing or damaged.")


@lru_cache(maxsize=1)
def portfolio_images(album):
    if album == "plus":
        # The Plus repository is private. Keep its two demo views out of the
        # public source tree and the initial HTML sent to the browser.
        views = (os.environ.get("DESK_PLUS_MAP_WEBP", ""),
                 os.environ.get("DESK_PLUS_PLAYER_WEBP", ""))
        for view in views:
            check_webp(view)
        return {str(i): view for i, view in enumerate(views, 1)}
    if album not in PACKAGED_ALBUMS:
        raise ValueError("This project has no screenshots available.")
    return {str(i): base64.b64encode((_GALLERY / album / f"{i}.webp").read_bytes()).decode("ascii")
            for i in range(1, 4)}


def career_projects(case=None, text_only=False):
    """Pictures and texts of the career projects. One private file next to the board, never in the repository."""
    projects = json.loads(CAREER.read_text(encoding="utf-8"))["projects"] if CAREER.exists() else {}
    if case is not None:
        return {str(i): view for i, view in enumerate(projects[case]["images"], 1)}
    return {key: {k: v for k, v in t.items() if k != "images" and not (text_only and k == "cover")} for key, t in projects.items()}


def save_career_projects(projects):
    """Replace the private file after a check. The board, the evidence and saved drafts stay as they are."""
    with LOCK:
        known = {c["id"] for c in read()["profile"].get("cases", [])}
        if not projects or not set(projects) <= known:
            raise ValueError("This file does not match the career projects on your board.")
        for t in projects.values():
            texts = [t[k] for k in ("title", "field", "summary", "part", "source")]
            if not all(isinstance(x, str) and x and len(x) < 1000 for x in texts):
                raise ValueError("A project in this file has no complete text.")
            if not all(re.fullmatch("#[0-9a-f]{6}", t[k]) for k in ("accent", "wash")):
                raise ValueError("A project in this file has an unknown colour.")
            if len(t["images"]) != len(t["screens"]):
                raise ValueError("A project in this file has a missing picture.")
            for view in (t["cover"], *t["images"]):
                check_webp(view)
        known = {key: {k: t[k] for k in CAREER_FIELDS if k in t} for key, t in projects.items()}
        raw = json.dumps({"projects": known}, ensure_ascii=False).encode("utf-8")
        if len(raw) > 12_000_000:
            raise ValueError("Project pictures exceed 12 MB.")
        _replace(CAREER, raw)
    return len(projects)


def remove_legacy_method(job):
    """Clean old backups and change summaries without touching other history."""
    job.pop("method", None)
    if "logChanges" not in job:
        return
    kept = []
    for entry in job["logChanges"]:
        parts = entry["summary"].split(" · ")
        if "Method updated" in parts:
            parts = [part for part in parts if part != "Method updated"]
            if not parts:
                continue
            entry = dict(entry, summary=" · ".join(parts))
        kept.append(entry)
    job["logChanges"] = kept


def migrate_workspace():
    # One atomic revision before accepting edits. An old open tab must reload.
    with LOCK:
        if not STATE.exists():
            return
        original = json.loads(STATE.read_text(encoding="utf-8"))
        clean = read()
        if clean["jobs"] != original["jobs"]:
            store(clean, original["revision"])


def validate(state):
    if (not isinstance(state, dict) or state.get("version") != 1
            or not isinstance(state.get("jobs"), list) or not isinstance(state.get("profile"), dict)):
        raise ValueError("Choose a Career Desk private import or backup file.")
    p = state["profile"]
    if (len(p["head"]) != 4 or len(p["points"]) != 4 or len(p["sections"]) < 20 or not p["intro"]
            or not p.get("rules") or not p.get("example") or len(p["themes"]) != 6 or not isinstance(state["boards"], str)):
        raise ValueError("The career profile is incomplete.")
    if not isinstance(state.get("trash", []), list):
        raise ValueError("Invalid Trash contents.")
    records = state["jobs"] + state.get("trash", [])
    if len({r["id"] for r in records}) != len(records):
        raise ValueError("Duplicate record IDs found. Keep the existing file.")
    for row in records:
        remove_legacy_method(row)
        if row["stage"] not in STAGES or not all(isinstance(row[k], str) for k in
                ("id", "company", "title", "location", "description", "note", "url", "source", "date")):
            raise ValueError("Invalid job entry. Check the backup file.")
    return state


def read():
    if not STATE.exists():
        return None
    data = validate(json.loads(STATE.read_text(encoding="utf-8")))
    # An existing installation can pick up the optional private project index
    # without a database migration. It travels with normal user backups.
    additions = DATA / "portfolio.json"
    if additions.is_file() and "builds" not in data["profile"]:
        profile = json.loads(additions.read_text(encoding="utf-8"))
        data["profile"]["builds"] = profile["builds"]
        data["profile"]["github"] = profile["github"]
    return data


def store(data, expected):
    with LOCK:
        current = read()
        if (current["revision"] if current else -1) != expected:
            raise ValueError("Your board changed in another tab. Reload this page before saving.")
        validate(data)
        if current and (current["profile"] != data["profile"] or
                        current.get("trash", []) != data.get("trash", []) or
                        not {j["id"] for j in current["jobs"]} <= {j["id"] for j in data["jobs"]}):
            raise ValueError("Saving would overwrite your profile or remove an application.")
        return _write_validated(data, expected)


def _write_validated(data, expected):
    """Atomic replacement. Both callers hold LOCK and check the revision."""
    data["revision"] = expected + 1
    raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
    if len(raw) > 24_000_000:
        raise ValueError("Board exceeds 24 MB. Shorten the new posting.")
    _replace(STATE, raw)
    return data["revision"]


def _replace(path, raw):
    DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=DATA, delete=False) as f:
        f.write(raw)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)


def change_record(action, job_id, expected):
    """Move one record using only the server copy. Never accept a replacement board here."""
    with LOCK:
        data = read()
        if not data or data["revision"] != expected:
            raise ValueError("Your board changed. Reload before changing a record.")
        jobs, trash = data["jobs"], data.setdefault("trash", [])
        source = jobs if action == "trash" else trash
        record = next((item for item in source if item["id"] == job_id), None)
        if record is None:
            raise ValueError("Record unavailable. Reload your board.")
        if action == "trash":
            trash.insert(0, record)
        elif action == "restore":
            jobs.insert(0, record)
        elif action != "purge":
            raise ValueError("Unknown record operation.")
        source.remove(record)
        validate(data)
        ratings = board_ratings(data)
        _write_validated(data, expected)
        return {"state": data, "ratings": ratings}


def trash_saved(ids, expected):
    """Move the ticked saved roles to Trash in one step. An application can never be removed here."""
    with LOCK:
        data = read()
        if not data or data["revision"] != expected:
            raise ValueError("Your board changed. Reload before deleting roles.")
        picked = [job for job in data["jobs"] if job["id"] in ids and job["stage"] in ai.SAVED]
        if not picked or len(picked) != len(set(ids)):
            raise ValueError("Tick saved roles only, then try again.")
        data["jobs"] = [job for job in data["jobs"] if job not in picked]
        data["trash"] = picked + data.get("trash", [])
        validate(data)
        ratings = board_ratings(data)
        _write_validated(data, expected)
        return {"state": data, "ratings": ratings}


def board_rating(job, facts=None, rejected=0, reading=None):
    """Compare the vacancy with the private career profile. Keep historical values intact."""
    current = {key: job.get(key, "") for key in
               ("title", "location", "description", "snippet", "source", "preferencePoints")}
    named = named_role(current["title"]) and any(c.isalpha() for c in current["title"])
    score = rate(current, allow_partial=named, facts=facts, rejections=rejected, reading=reading)
    if score["full"]:
        basis = "posting"
    elif not named:
        basis = "missing_title"
        score.update(match=None, fit=None, win=None)
    elif not current["description"].strip():
        basis = "title"
    else:
        basis = "summary" if current["source"] == "Archived summary" else "partial"
    score.update(model="berlin-english-v2", basis=basis,
                 provisional=basis in ("title", "summary", "partial"))
    return score


def board_ratings(data):
    facts = owner_facts(data.get("profile"))
    history = rejections(data["jobs"], date.today())
    result = {}
    for job in data["jobs"]:
        # An entry never counts against itself.
        own = rejections([job], date.today())
        count = history.get(company_key(job.get("company")), 0) - sum(own.values())
        result[job["id"]] = board_rating(job, facts, count, readings.score(job))
    return result


def my_facts():
    data = read()
    return owner_facts(data["profile"]) if data else None


def posting_reader():
    """The assistant finds the fields of a posting. Without a key, the written rules have to do."""
    if not ai.enabled():
        return None
    data = read()
    name = data["profile"]["head"][0] if data else ""
    return lambda text: ai.read_posting(text, name)


def save_facts(values, expected):
    """Change the scoring facts only. The rest of the profile stays protected."""
    with LOCK:
        data = read()
        if not data or data["revision"] != expected:
            raise ValueError("Your board changed. Reload before changing your facts.")
        data["profile"]["facts"] = requirements.corrections(data["profile"], values, this_year())
        validate(data)
        ratings = board_ratings(data)
        _write_validated(data, expected)
        return {"state": data, "ratings": ratings}


def save_skills(lines, expected):
    """Change the skill lines of the CV only. The rest of the profile stays protected."""
    with LOCK:
        data = read()
        if not data or data["revision"] != expected:
            raise ValueError("Your board changed. Reload before changing your CV.")
        profile, lines = data["profile"], [" ".join(line.split()) for line in lines if line.strip()]
        if not 1 <= len(lines) <= 8 or not all(re.fullmatch(r"[^:]{2,35}: .{2,140}", line) for line in lines):
            raise ValueError("Write one to eight lines such as “Data & Tools: SQL · Excel”, each up to 140 characters after the colon.")
        rows = profile["sections"]
        first = next((i for i, row in enumerate(rows, 1) if row[0] == "section" and re.search("skills|competenc", row[1], re.I)), None)
        if first is None:
            raise ValueError("Your CV has no section for skills.")
        last = next((i for i in range(first, len(rows)) if rows[i][0] != "skill"), len(rows))
        rows[first:last] = [["skill", line] for line in lines]
        # The export rules decide whether the CV still fits on two pages.
        head = profile["head"]
        cv = [["name", head[0]], ["tag", head[1]], ["contact", head[2]], ["links", head[3]], ["section", "EXECUTIVE SUMMARY"],
              ["body", profile["intro"]], *(["lead", text] for text in profile["points"]), *rows]
        render([{"kind": row[0], "text": row[1] if len(row) > 1 else ""} for row in cv], 2, profile["rules"])
        validate(data)
        ratings = board_ratings(data)
        _write_validated(data, expected)
        return {"state": data, "ratings": ratings}


def check_score_coverage(data):
    """Startup diagnostic. Only aggregate counts go to the service log."""
    if not data:
        return
    scores = board_ratings(data)
    complete = sum(s["full"] for s in scores.values())
    provisional = sum(s["provisional"] for s in scores.values())
    missing = sum(s["basis"] == "missing_title" for s in scores.values())
    gaps = sum(s["basis"] != "missing_title" and any(s[k] is None for k in ("match", "fit", "win"))
               for s in scores.values())
    print(f"Score coverage: full={complete} provisional={provisional} missing_title={missing} gaps={gaps}")


search = Search(DATA, read, CLOUD)
mail = Mail(search)
readings = Readings(DATA, read, search)
search.reading, mail.ready = readings.score, readings.ready


def ai_status():
    """The panel "AI" under Your data: the switch, this month's estimated cost and the AI reading."""
    now = budget.status() if os.getenv("OPENAI_API_KEY") else {"state": "none"}
    return {**now, **readings.status(), "paused": ai.paused()}


def import_knowledge(pack):
    """Keep local source material separate from the profile used for AI readings."""
    def check(condition):
        if not condition:
            raise ValueError("Choose a valid private CV and case studies file.")

    def line(value):
        return isinstance(value, str) and 0 < len(value.strip()) <= 5500

    check(isinstance(pack, dict) and pack.get("format") == "career-desk-private-v1")
    raw = json.dumps(pack, ensure_ascii=False).encode()
    check(len(raw) <= 2_000_000 and set(pack) == {"format", "cv", "studies"})
    cv, studies = pack["cv"], pack["studies"]
    check(isinstance(studies, list) and len(studies) <= 500)
    for row in studies:
        check(isinstance(row, dict) and set(row) == {"title", "source", "passages"}
              and line(row["title"]) and line(row["source"])
              and isinstance(row["passages"], list) and row["passages"] and all(map(line, row["passages"])))
    check(isinstance(cv, dict) and set(cv) == {"head", "intro", "bullets", "sections"})
    for key, size in (("head", 4), ("bullets", 3)):
        check(isinstance(cv[key], list) and len(cv[key]) == size and all(map(line, cv[key])))
    check(line(cv["intro"]) and isinstance(cv["sections"], list))
    rows = [dict(kind=k, text=v) for k, v in zip(("name", "tag", "contact", "links"), cv["head"])]
    rows[0]["layout"] = "portfolio-2027"
    rows.extend([dict(kind="section", text="EXECUTIVE SUMMARY"), dict(kind="body", text=cv["intro"])])
    rows.extend(dict(kind="lead", text=t) for t in cv["bullets"])
    for item in cv["sections"]:
        check(isinstance(item, list) and len(item) == 2)
        kind, text = item
        check((kind == "page" and text == "") or
              (kind in ("firm", "role", "section", "body", "bullet", "skill", "foot") and line(text)))
        rows.append(dict(kind=kind, text=text))
    render(rows, 2, {})  # A broken replacement must leave the previous version intact.
    with LOCK:
        data = read()
        check(data and data["profile"]["head"][0].strip().casefold() == cv["head"][0].strip().casefold())
        _replace(DATA / "knowledge.json", raw)
    return {"count": len(studies)}


def private_knowledge(data):
    path = DATA / "knowledge.json"
    if not data or not path.is_file():
        return None
    try:
        pack = json.loads(path.read_text(encoding="utf-8"))
        if pack["cv"]["head"][0].strip().casefold() == data["profile"]["head"][0].strip().casefold():
            return pack
    except (ValueError, KeyError, TypeError, IndexError, AttributeError, OSError):
        pass
    return None


def command(payload):
    """Only registered via the authenticated Gradio component endpoint."""
    try:
        if isinstance(payload, list) and len(payload) == 1:
            payload = payload[0]
        action = payload["action"]
        if action == "import_knowledge":
            return import_knowledge(payload["pack"])
        if action == "portfolio_covers":
            return {"images": portfolio_covers()}
        if action == "portfolio_images":
            return {"images": portfolio_images(payload.get("album"))}
        if action == "career_projects":
            return {"projects": career_projects(text_only=payload.get("textOnly", False))}
        if action == "career_images":
            return {"images": career_projects(payload["id"])}
        if action == "save_career_projects":
            return {"count": save_career_projects(payload["projects"])}
        if action in ("trash", "restore", "purge"):
            return change_record(action, payload["id"], payload["expected"])
        if action == "facts":
            return {"facts": requirements.overview(read()["profile"], this_year())}
        if action == "save_facts":
            return save_facts(payload["facts"], payload["expected"])
        if action == "save_skills":
            return save_skills(payload["lines"], payload["expected"])
        if action == "load":
            data=read()
            return {"state":data, "knowledge":private_knowledge(data), "ratings":board_ratings(data) if data else {}, "ai":ai.enabled(), "paused":ai.paused(), "limits":ai.LIMITS}
        if action == "ai_status":
            return ai_status()
        if action == "ai_switch":
            budget.switch(payload["on"] is True)
            return {**ai_status(), "ratings": board_ratings(read())}
        if action == "readings":
            return {"readings": list(readings.rows.values())}
        if action == "chat":
            return ai.document_action(payload, read()["profile"]["head"][0])
        if action == "report_paragraph":
            return ai.report_paragraph(payload["note"], read()["profile"]["head"][0])
        if action == "check_duplicates":
            data = read()
            return ai.duplicates(data["jobs"], data["profile"]["head"][0])
        if action == "trash_saved":
            return trash_saved(payload["ids"], payload["expected"])
        if action == "save":
            revision=store(payload["state"], payload["expected"])
            return {"revision":revision, "ratings":board_ratings(payload["state"])}
        if action == "scan":
            return {"jobs": read_board(payload["board"])}
        if action == "fetch":
            job = import_posting(payload["url"],search,posting_reader())
            return {"job":job, "scores":rate(job, facts=my_facts())}
        if action == "read_posting":
            text = providers.ocr(payload["image"]) if payload.get("image") else payload.get("text")
            return {"job":providers.from_text(text,posting_reader())}
        if action == "preview_posting":
            job = {key:str(payload["job"].get(key) or "")[:25000]
                   for key in ("title","location","description","source")}
            job["snippet"] = bool(payload["job"].get("snippet"))
            job["preferencePoints"] = payload["job"].get("preferencePoints", 0)
            return {"scores":board_rating(job, my_facts())}
        if action == "search_feedback":
            return search.feedback(payload["kind"],payload["url"],payload["reason"])
        if action == "search_status":
            kind = "daily" if payload.get("kind") == "daily" else "manual"
            return {**search.status(kind,payload.get("full", True)), "mail": mail.status()}
        if action == "search_now":
            search.start("manual",payload["filters"])
            return search.status(full=False)
        if action == "search_settings":
            search.change(payload["filters"], payload["enabled"], payload["time"], payload.get("emailEnabled"))
            return search.status(full=False)
        if action == "connect_mail":
            return {"script":mail.setup()}
        if action == "copy_digest":
            mail.request_copy()
            return {"mail":mail.status()}
        if action == "stop_mail":
            mail.disconnect()
            return {"mail":mail.status()}
        if action == "application_log":
            result = log_export(read(), payload)
            return {"bytes": base64.b64encode(result).decode("ascii")}
        if action == "pdf":
            result = render(payload["rows"], {"cv": 2, "letter": 1}[payload["kind"]], read()["profile"]["rules"])
            return {"bytes": base64.b64encode(result).decode("ascii")}
        raise ValueError("Unknown request.")
    except ValueError as e:
        return {"error": str(e)[:280]}
    except (KeyError, TypeError, AttributeError, IndexError):
        return {"error": "The data is incomplete. Check your import or reload the workspace."}
    except OSError:
        return {"error": "Could not access private storage. Download your backup before reloading."}


def make_app():
    with gr.Blocks(title="Career Desk", analytics_enabled=False, fill_width=True) as ui:
        script = "\n".join((ROOT / "frontend" / x).read_text() for x in ("tailoring.js", "engine.js", "interactions.js", "github.js", "assistant.js", "desk.js"))
        gr.HTML(html_template='<div id="career-desk">Opening your workspace…</div>',
                apply_default_css=False, js_on_load=script, server_functions=[command])
    return ui


def _digest(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=2**15, r=8, p=2, maxmem=67108864)


def configure_local(user, password):
    if CLOUD or not user.strip() or len(password) < 8:
        raise ValueError("Choose a local username and at least eight characters.")
    salt = secrets.token_bytes(16)
    record = {"user": user, "salt": salt.hex(), "digest": _digest(password, salt).hex()}
    DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=DATA, delete=False) as out:
        json.dump(record, out)
    os.replace(out.name, DATA / "login.json")


def limited_auth(user, password, clock=monotonic):
    # This app has a single owner and one process. Slow repeated failures across all clients.
    failures = deque()
    lock = RLock()
    salt = secrets.token_bytes(16)
    digest = _digest(password, salt)

    def verify(name, attempt):
        with lock:
            now = clock()
            while failures and now - failures[0] >= 60:
                failures.popleft()
            if len(failures) >= 6 or len(attempt) > 1024:
                return False
            correct = hmac.compare_digest(_digest(attempt, salt), digest)
            if correct and hmac.compare_digest(name.encode(), user.encode()):
                failures.clear()
                return True
            failures.append(now)
            return False
    return verify


def access():
    user, password = os.getenv("DESK_USER"), os.getenv("DESK_PASSWORD")
    if CLOUD or user or password:
        if not (user and user.strip() and password and len(password) >= 8):
            raise RuntimeError("Set DESK_USER and DESK_PASSWORD. Use a unique password with 8 or more characters.")
        if CLOUD and not os.getenv("DESK_DATA"):
            raise RuntimeError("Set DESK_DATA to the persistent disk mount before starting.")
        return limited_auth(user, password)
    login = DATA / "login.json"
    if not login.is_file():
        raise RuntimeError("Set up your login first with python app.py --set-login.")
    record = json.loads(login.read_text())
    salt, digest = bytes.fromhex(record["salt"]), bytes.fromhex(record["digest"])

    def verify(user, password):
        valid = hmac.compare_digest(_digest(password, salt), digest)
        return valid and hmac.compare_digest(user.encode(), record["user"].encode())
    return verify


def setup():
    user = input("Local username: ").strip()
    password = getpass.getpass("Local password: ")
    if password != getpass.getpass("Repeat password: "):
        raise SystemExit("Passwords did not match. No changes were made.")
    configure_local(user, password)
    print("Login saved for this Mac.")


if __name__ == "__main__":
    if "--set-login" in sys.argv:
        setup()
        sys.exit(0)
    if not CLOUD and not os.getenv("DESK_USER") and not (DATA / "login.json").exists():
        setup()
    auth = access()
    budget.FILE = DATA / "ai_usage.json"
    migrate_workspace()
    if CLOUD:
        check_score_coverage(read())
        try:
            print(f"Portfolio ready with {len(portfolio_covers())} project covers.", flush=True)
        except OSError:
            print("Portfolio covers unavailable.", flush=True)
        if os.getenv("DESK_PLUS_MAP_WEBP") or os.getenv("DESK_PLUS_PLAYER_WEBP"):
            try:
                print(f"Portfolio ready with {len(portfolio_images('plus'))} private demo images.", flush=True)
            except ValueError:
                print("Private portfolio images are missing or invalid.", flush=True)
    demo = make_app()
    search.launch()
    readings.launch()
    demo.launch(app_kwargs=site_icons.app_options(mail.route()),css=(ROOT / "frontend" / "style.css").read_text(), server_name="0.0.0.0" if CLOUD else "127.0.0.1",
                state_session_capacity=SESSION_CAPACITY,
                server_port=int(os.environ.get("PORT", "10000")) if CLOUD else None, share=False,
                favicon_path=str(COMPASS), auth=auth, auth_message=LOGIN_MESSAGE,
                inbrowser=not CLOUD and "--open" in sys.argv, blocked_paths=[str(DATA), str(ROOT / "private"), str(ROOT / ".build"), str(ROOT / ".git")],
                show_error=False, footer_links=[], enable_monitoring=False, ssr_mode=False, run_history=False)
