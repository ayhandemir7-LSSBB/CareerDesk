"""Use an isolated temporary database. No public network or real server is required."""
import base64
import io
import json
import os
import re
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import gradio as gr
from fastapi.testclient import TestClient
from pypdf import PdfReader
import app
from backend import jobs


class TestCareerDesk(unittest.TestCase):
    def setUp(self):
        self.home = tempfile.TemporaryDirectory()
        self.addCleanup(self.home.cleanup)
        for key, path in (("DATA", Path(self.home.name)), ("STATE", Path(self.home.name) / "desk.json")):
            mock = patch.object(app, key, path)
            mock.start()
            self.addCleanup(mock.stop)

    def test_cloud_fail_closed(self):
        with patch.object(app, "CLOUD", True), patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                app.access()
            os.environ.update(DESK_USER="test", DESK_PASSWORD="a-placeholder-credential")
            with self.assertRaises(RuntimeError):
                app.access()
            os.environ["DESK_DATA"] = str(app.DATA)
            self.assertTrue(app.access()("test","a-placeholder-credential"))

    # This test counts tries. The slow hash of the real sign-in is in test_login and test_cloud_fail_closed.
    @patch.object(app, "_digest", lambda password, salt: password.encode() + salt)
    def test_limit(self):
        time = [0]
        login = app.limited_auth("tester","fake-only-for-tests",lambda:time[0])
        for _ in range(6):
            self.assertFalse(login("tester","invalid"))
        self.assertFalse(login("tester","fake-only-for-tests"))
        time[0] = 62
        self.assertTrue(login("tester","fake-only-for-tests"))

    def test_login(self):
        with patch.object(app, "CLOUD", False), patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                app.access()
            app.configure_local("tester", "only-for-local-tests")
            check = app.access()
            self.assertFalse(check("tester", "wrong"))
            self.assertFalse(check("other", "only-for-local-tests"))
            self.assertTrue(check("tester", "only-for-local-tests"))
            self.assertNotIn("only-for-local-tests", (app.DATA / "login.json").read_text())

    def test_gh(self):
        item = {"title": "Head of Operations", "absolute_url": "https://example.com/1",
                "content": "&lt;p&gt;Lead AI delivery&lt;/p&gt;", "location": {"name": "Berlin"}}
        self.assertEqual(jobs.listing("n26", item)["description"], "Lead AI delivery")
        with patch.object(jobs, "read_board", return_value=[item]) as board:
            self.assertEqual(jobs.resolve("https://job-boards.greenhouse.io/n26/jobs/123?x=5"), item)
            board.assert_called_once_with("n26", "123")
            for bad in ["https://example.com/", "http://boards.greenhouse.io/n26/jobs/1",
                        "https://job-boards.greenhouse.io.fake.com/n26/jobs/1"]:
                with self.assertRaises(ValueError):
                    jobs.resolve(bad)
        with self.assertRaises(ValueError):
            jobs.read_board("../invalid")

    def test_portfolio_albums(self):
        names = {"spreekorb", "fix", "canyon", "podcast", "silver", "desk", "mapper", "worth"}
        self.assertEqual(set(app.PACKAGED_ALBUMS), names)
        covers = app.command({"action": "portfolio_covers"})["images"]
        self.assertEqual(set(covers), names | {"plus"})
        self.assertEqual(base64.b64decode(covers["plus"], validate=True),
                         (app.ROOT / "frontend/github/plus/cover.webp").read_bytes())
        self.assertEqual(set((app.ROOT / "frontend/github/plus").glob("*.webp")),
                         {app.ROOT / "frontend/github/plus/cover.webp"})
        self.assertLess(sum(map(len, covers.values())), 330_000)
        for name in names:
            frames = app.command({"action": "portfolio_images", "album": name})["images"]
            self.assertEqual(set(frames), {"1", "2", "3"})
            self.assertEqual(len(set(frames.values())), 3)
            for image in [covers[name], *frames.values()]:
                data = base64.b64decode(image, validate=True)
                self.assertEqual(data[:4], b"RIFF")
                self.assertEqual(data[8:12], b"WEBP")
        for value in ("", None, [], "../private/workspace", "desk/1.webp", "unknown", "covers", "oido"):
            self.assertIn("error", app.command({"action": "portfolio_images", "album": value}))

    def test_plus_screens_are_private_and_validated(self):
        app.portfolio_images.cache_clear()
        self.addCleanup(app.portfolio_images.cache_clear)
        views = app.portfolio_images("desk")
        payload = {"action": "portfolio_images", "album": "plus"}
        with patch.dict(os.environ, {"DESK_PLUS_MAP_WEBP": views["1"], "DESK_PLUS_PLAYER_WEBP": ""}):
            self.assertIn("error", app.command(payload))
            os.environ["DESK_PLUS_PLAYER_WEBP"] = views["2"][:-8]
            self.assertIn("error", app.command(payload))
            os.environ["DESK_PLUS_PLAYER_WEBP"] = views["2"]
            self.assertEqual(app.command(payload)["images"], {"1": views["1"], "2": views["2"]})

    def test_career_projects_stay_in_one_private_file(self):
        picture = app.portfolio_covers()["podcast"]
        project = dict(title="Faster depot", field="Logistics", summary="Less walking.", part="I led it.", source="Example",
                       accent="#123456", wash="#abcdef", screens=[["Result", "The proof"]], cover=picture, images=[picture], demo=["javascript:x"])
        send = lambda **values: app.command({"action": "save_career_projects", "projects": {"T1": {**project, **values}}})
        with tempfile.TemporaryDirectory() as folder, patch.object(app, "DATA", Path(folder)), \
                patch.object(app, "CAREER", Path(folder) / "career_projects.json"), \
                patch.object(app, "read", return_value={"profile": {"cases": [{"id": "T1"}]}}):
            self.assertEqual(app.command({"action": "career_projects"}), {"projects": {}})
            for bad in (dict(title=""), dict(part=None), dict(accent="red;x"), dict(images=[]), dict(cover=picture[:-8]),
                        dict(images=["<svg/>"]), dict(images=[7])):
                self.assertIn("error", send(**bad), bad)
            self.assertIn("error", app.command({"action": "save_career_projects", "projects": {"T9": project}}))
            self.assertIn("error", app.command({"action": "save_career_projects", "projects": {}}))
            self.assertEqual(list(Path(folder).iterdir()), [], "A refused file leaves nothing behind")
            self.assertEqual(send(), {"count": 1})
            shown = app.command({"action": "career_projects"})["projects"]["T1"]
            self.assertEqual((shown["title"], "images" in shown, "demo" in shown), ("Faster depot", False, False))
            self.assertEqual(app.command({"action": "career_images", "id": "T1"}), {"images": {"1": picture}})
            self.assertIn("error", app.command({"action": "career_images", "id": "../desk"}))

    def test_session_and_import(self):
        ui = app.make_app()
        app.configure_local("test-user", "only-for-local-tests")
        ui.auth = app.access()
        ui.auth_message = app.LOGIN_MESSAGE
        # launch() normally populates the theme before serving signed-in HTML.
        ui.theme = gr.themes.Default()
        ui.config = ui.get_config_file()
        ui.favicon_path = str(app.COMPASS)
        ui.blocked_paths = [str(app.DATA)]
        api = gr.routes.App.create_app(ui, app_kwargs=app.site_icons.app_options())
        client = TestClient(api)
        # Browser tabs and the login banner fetch the same public icon before sign-in.
        def check_icons():
            head = client.get("/").text.split("</head>")[0][:512]
            self.assertIn("<title>Career Desk</title>", head)
            self.assertIn('<link rel="icon" href="/favicon.png">', head)
            self.assertIn('href="/career-desk-compass-180.png"', head)
            for path, size in (("/favicon.png", 64), ("/favicon.ico", 64),
                               ("/career-desk-compass-180.png", 180), ("/apple-touch-icon.png", 180)):
                response = client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.headers["content-type"], "image/png")
                self.assertEqual(response.content[16:24], size.to_bytes(4, "big") * 2)
        check_icons()
        signed_out = client.get("/").text
        self.assertIn("Your next move,", signed_out)
        self.assertIn("viewBox", signed_out)
        self.assertIn("#spree .headline", signed_out)
        icon = client.get("/favicon.ico")
        self.assertEqual(icon.status_code, 200)
        self.assertEqual(icon.headers["content-type"], "image/png")
        self.assertEqual(icon.content, app.COMPASS.read_bytes())
        endpoint = "/gradio_api/component_server"
        def send(**params):
            return client.post(endpoint, json=dict(session_hash="test", component_id=next(iter(ui.blocks)),
                                                    fn_name="command", data=params))
        self.assertIn(send(action="load").status_code, [401, 403])
        self.assertIn(send(action="portfolio_images", album="desk").status_code, [401, 403])
        self.assertIn(send(action="portfolio_images", album="plus").status_code, [401, 403])
        self.assertIn(send(action="portfolio_covers").status_code, [401, 403])
        self.assertIn(send(action="career_projects").status_code, [401, 403])
        login = client.post("/login", data={"username": "test-user", "password": "only-for-local-tests"})
        self.assertEqual(login.status_code, 200)
        check_icons()
        reply = send(action="load")
        self.assertEqual(reply.status_code, 200, reply.text[:120])
        self.assertIsNone(reply.json()["state"])
        config = client.get("/config")
        self.assertEqual(config.status_code, 200)
        self.assertIn("career-desk", config.text)
        if not Path("private/workspace/desk.json").exists():
            return
        data = json.loads(Path("private/workspace/desk.json").read_text())
        self.assertNotIn(data["profile"]["head"][2], config.text)
        self.assertEqual(send(action="save", expected=-1, state=data).json()["revision"], 0)
        self.assertIn("error", send(action="save", expected=-1, state=data).json())
        records = send(action="load").json()["state"]
        self.assertEqual(len(records["jobs"]), len(data["jobs"]))
        self.assertIn("error", send(action="save", expected=0, state={**data, "jobs": []}).json())
        self.assertEqual(send(action="save", expected=0, state=data).json()["revision"], 1)
        self.assertIn(client.get("/gradio_api/file="+str(app.STATE)).status_code, [403, 404])
        if Path(".build/tests.json").exists():
            rows = json.loads(Path(".build/tests.json").read_text())[0]["cv"]
            self.assertTrue(base64.b64decode(send(action="pdf", kind="cv", rows=rows).json()["bytes"]).startswith(b"%PDF-"))

    @unittest.skipUnless(Path(".build/tests.json").exists(), "Run node tests/test.js with the private import first.")
    def test_pdfs(self):
        rules = json.loads(Path("private/workspace/desk.json").read_text())["profile"]["rules"]
        for pair in json.loads(Path(".build/tests.json").read_text()):
            for name, rows in pair.items():
                pages = 2 if name=="cv" else 1
                pdf = PdfReader(io.BytesIO(app.render(rows, pages, rules)))
                self.assertEqual(len(pdf.pages), pages)
                if name == "cv":
                    text = "\n".join(p.extract_text() for p in pdf.pages)
                    self.assertTrue(all(word in text for word in (rules["total"], rules["control"], rules["opportunity"], "synthetic")))
                    self.assertNotIn("Machine Learning Specialty", text)

    def test_pdfs_are_black_and_white(self):
        rules = dict(total="$9M", control="$3M", opportunity="$8M")
        kinds = ("name", "tag", "contact", "links", "subject", "section", "firm", "role", "italic", "lead", "bullet", "skill", "letter", "foot")
        text = "Label: CAREER TRAJECTORY $9M $3M, $8M opportunity, synthetic test with 45% "
        rows = [dict(kind=kind, text=text * 2, balanced=True) for kind in kinds]
        for pages, extra in ((1, []), (2, [dict(kind="page", text=""), rows[9]])):
            for page in PdfReader(io.BytesIO(app.render(rows + extra, pages, rules))).pages:
                colours = re.findall(rb"([\d.]+) ([\d.]+) ([\d.]+) (?:rg|RG)\b", page.get_contents().get_data())
                self.assertTrue(colours)
                self.assertTrue(all(red == green == blue for red, green, blue in colours))

    def test_document_spacing_and_overflow(self):
        rules = dict(total="$9M", control="$3M", opportunity="$8M")
        rows = [dict(kind="name", text="Sample Applicant", balanced=True),
                dict(kind="section", text="CAREER TRAJECTORY"),
                dict(kind="lead", text="Delivery: Verified $9M total and $3M control gap."),
                dict(kind="body", text="The $8M opportunity is separate. This was a synthetic test."),
                dict(kind="page", text=""),
                dict(kind="section", text="PRIOR EXPERIENCE")]
        # At the larger spacing this block overflows. At normal size it fits.
        rows.extend(dict(kind="bullet", text=f"Example {i} from the earlier work history.") for i in range(50))
        doc = PdfReader(io.BytesIO(app.render(rows, 2, rules)))
        self.assertEqual(len(doc.pages), 2)
        self.assertIn("Example 49", doc.pages[-1].extract_text())
        with self.assertRaisesRegex(ValueError, "overflows"):
            app.render(rows + rows[-10:], 2, rules)
        with self.assertRaisesRegex(ValueError, "locked impact"):
            app.render(rows, 2, {**rules, "control": "$6M"})

    def test_activity_intervals(self):
        from datetime import date
        from backend.documents import _activity_bins
        for to,unit in [("2026-01-03","day"),("2026-02-13","week"),("2026-12-11","month"),("2028-07-04","year")]:
            start,end=date(2025,12,30),date.fromisoformat(to)
            title,items=_activity_bins(start,end,[(start,),(end,),(end,)])
            self.assertEqual(title[1],unit)
            self.assertEqual(sum(v for _,v in items),3)
            self.assertEqual(items[0][1],1)
            self.assertEqual(items[-1][1],2)
            self.assertIn(0,[v for _,v in items])

    def test_cleanup_once(self):
        sample = dict(revision=2, version=1, boards="", profile=dict(head=[1]*4, points=[1]*4,
                      sections=[1]*20, intro="x", rules={"x":1}, example="x", themes=[1]*6),
                      jobs=[dict(id="1",company="A",title="B",date="2025-03-08",location="",note="keep",
                                 description="",url="",source="",stage="applied",method="online",fit=75,
                                 logChanges=[dict(summary="Method updated"),
                                             dict(summary="Applied · Method updated · Date recorded")])])
        app.STATE.write_text(json.dumps(sample))
        app.migrate_workspace()
        app.migrate_workspace()
        saved=json.loads(app.STATE.read_text())
        self.assertEqual(saved["revision"],3)
        self.assertEqual(saved["jobs"][0]["logChanges"],[dict(summary="Applied · Date recorded")])
        self.assertNotIn("method",saved["jobs"][0])
        self.assertEqual(saved["jobs"][0]["note"],"keep")
        self.assertEqual(saved["jobs"][0]["fit"],75)
        with self.assertRaises(ValueError):
            app.store(sample,2)
        app.store(sample,3)
        self.assertNotIn("method",json.loads(app.STATE.read_text())["jobs"][0])

    def test_application_log(self):
        import csv
        sample={"profile":{"head":["Example User"]},"revision":5,"jobs":[
            dict(id=str(i),date="2025-03-08",company="=test; sample",title=f"Sales & Ops <Manager> {i}",
                 method="online",stage="rejected",note="Private secret",fit=99)
            for i in range(32)]}
        req=dict(action="application_log",revision=5,format="pdf",start="2025-03-01",
                 end="2025-03-31",ids=[j["id"] for j in sample['jobs']])
        with patch.object(app,"read",return_value=sample):
            result=app.command(req)
            doc=PdfReader(io.BytesIO(base64.b64decode(result["bytes"])))
            text=" ".join(page.extract_text() for page in doc.pages)
            self.assertGreater(len(doc.pages),1)
            self.assertEqual(text.count('Sales & Ops'),32)
            self.assertNotIn("Private secret",text)
            self.assertIn("Absage",text)
            for k in ["Online","Bewerbungsart","Method"]:
                self.assertNotIn(k,text)
            cover=doc.pages[0].extract_text()
            for item in ["Bewerbungen pro Woche","Cumulative applications","Current status","Wochen mit Bewerbungen"]:
                self.assertIn(item,cover)
            for item in ["Match","Win","Fit","secret","Sales & Ops"]:
                self.assertNotIn(item,cover)
            plain=app.command(dict(req,format="log_pdf"))
            self.assertEqual(len(PdfReader(io.BytesIO(base64.b64decode(plain["bytes"]))).pages),len(doc.pages)-1)
            subset=app.command(dict(req,ids=["0"],start="2025-03-08",end="2025-03-08"))
            summary=PdfReader(io.BytesIO(base64.b64decode(subset["bytes"]))).pages[0].extract_text()
            self.assertIn("Bewerbungen pro Tag",summary)
            self.assertIn("Selected applications",summary)
            csvfile=base64.b64decode(app.command(dict(req,format="csv"))["bytes"]).decode("utf-8-sig")
            rows=list(csv.reader(io.StringIO(csvfile),delimiter=";"))
            self.assertEqual(len(rows),33)
            self.assertTrue(all(len(r)==4 for r in rows))
            self.assertNotIn("Method",csvfile)
            self.assertNotIn("Online",csvfile)
            self.assertEqual(rows[1][1],"'=test; sample")
            self.assertNotIn("Private secret",csvfile)
            for rev in [dict(revision=3),dict(ids=[]),dict(ids=['1','1']),dict(start="2025-03-09")]:
                self.assertIn("error",app.command(dict(req,**rev)))
            for invalid in [dict(title="Position not named in email"),dict(stage="dismissed"),dict(stage="new"),dict(date=""),dict(date="2099-01-01")]:
                with patch.dict(sample["jobs"][0],invalid):
                    self.assertIn("error",app.command(req))

if __name__ == "__main__":
    unittest.main()
