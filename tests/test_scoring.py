"""Quality checks for Match, Fit and Win. The person, employers and postings are invented."""

import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from backend import discovery as d
from backend import german_boards, requirements
from backend.schedule import Search
from tests import golden_set

YEAR = 2026.9
PROFILE = {
    "sections": [
        ["section", "Professional Experience"],
        ["role", "Continuous Improvement Lead, Example Retail (2016 to 2024)"],
        ["body", "Led process improvement and Lean Six Sigma projects for customer service in five countries."],
        ["body", "Managed programmes with a yearly value of EUR 4 million."],
        ["role", "Quality Engineer, Example Works (2008 to 2016)"],
        ["body", "Quality management on two assembly lines and with suppliers. Led a 60-person department."],
        ["section", "Certifications"],
        ["body", "Lean Six Sigma Black Belt. KI-Manager (IHK)."],
        ["section", "Education"],
        ["body", "Bachelor of Science in Mechanical Engineering"],
        ["section", "Languages"],
        ["body", "English, Spanish. Tools: Python."],
    ]
}
FACTS = requirements.record(PROFILE, YEAR)
TASKS = """About the role
You will lead process improvement projects across our customer operations.
You will run Lean Six Sigma workshops and map processes with each team.
You will introduce AI automation for the service desk and measure the results.
You will coordinate the transformation roadmap with senior stakeholders.
You will report progress and risks to the leadership team every month.
What you bring
"""
USUAL = "5+ years of experience in process improvement.\nExcellent communication skills in English.\n"


def posting(ask="", title="Operational Excellence Lead", **fields):
    row = dict(title=title, company="Sample AG", location="Berlin", source="Greenhouse",
               url="https://example.org/1", description=TASKS + USUAL + ask)
    return {**row, **fields}


def rate(ask="", facts=FACTS, rejections=0, **fields):
    return d.rate(posting(ask, **fields), facts=facts, rejections=rejections)


def tier(scores, **fields):
    return d.tier(dict(posting(**fields), scores=scores))


class Requirements(unittest.TestCase):
    def test_facts_come_from_the_cv(self):
        self.assertEqual((FACTS["level"], FACTS["studies"], FACTS["team"]), ("bachelor", ["engineering"], 60))
        self.assertEqual(FACTS["languages"], ["spanish"])
        self.assertIn("KI-Manager (IHK)", FACTS["certificates"])
        self.assertEqual(round(FACTS["areas"]["process"]), 9)
        self.assertIsNone(requirements.record(None, YEAR))

    def test_saved_corrections_win(self):
        facts = requirements.record(dict(PROFILE, facts={"level": "master", "areas": {"sales": 9}}), YEAR)
        self.assertEqual((facts["level"], facts["areas"]["sales"]), ("master", 9))
        self.assertTrue(rate("A master's degree is required.")["checks"])
        self.assertGreater(rate("Master's degree required.", facts=facts)["fit"], 65)

    def test_one_missing_must_have_blocks_a_recommendation(self):
        start = rate()
        self.assertEqual(tier(start), "strong")
        for ask in (
            "A degree in chemistry is required.",
            "Master's degree in business administration.",
            "PhD in a quantitative field.",
            "A valid medical licence is required.",
            "10+ years of experience in roadside assistance.",
            "8+ years of experience in sales leadership.",
            "At least 5 years of experience in HR operations.",
            "Several years of experience in food retail, grocery or gastronomy.",
            "12 to 15 years of experience in supply planning.",
            "Fluent French is required.",
            "Native Dutch speaker.",
            "7+ years of writing production code.",
            "You have managed 14 sites and 1,700 employees.",
            "Full P&L responsibility for a business unit.",
        ):
            with self.subTest(ask):
                scores = rate(ask)
                self.assertLessEqual(scores["fit"], 55)
                self.assertLessEqual(scores["win"], 20)
                self.assertEqual(scores["match"], start["match"])
                self.assertNotEqual(tier(scores), "strong")
                missing = [n for n in scores["requirements"] if n["status"] == requirements.MISSING]
                self.assertEqual(len(missing), 1)
                self.assertTrue(missing[0]["quote"])

    def test_required_german_still_excludes(self):
        scores = rate("German C1 is required.")
        self.assertLessEqual(scores["fit"], 39)
        self.assertEqual(tier(scores), "excluded")

    def test_two_missing_must_haves(self):
        scores = rate("Fluent French is required.\nPhD in a quantitative field.")
        self.assertLessEqual(scores["fit"], 35)
        self.assertLessEqual(scores["win"], 10)

    def test_proven_requirements_pass(self):
        for ask in ("You have managed a team of 50.", "Fluent Spanish is required.",
                    "Bachelor's degree in engineering or a related field.", "Lean Six Sigma Black Belt."):
            with self.subTest(ask):
                scores = rate(ask)
                self.assertFalse([n for n in scores["requirements"] if n["status"] == requirements.MISSING])
                self.assertEqual(tier(scores), "strong")

    def test_nice_to_have_and_employer_facts_do_not_count(self):
        for ask in ("Nice to have\nFluent French.\nPhD.", "French is a plus.",
                    "We are a company with 160 years of experience in roadside assistance.",
                    "Our 1,700 employees work at 14 sites.",
                    "We make recruiting decisions based on your experience and skills.",
                    "Strong experience analyzing organizations across people, processes and technology.",
                    "Background in travel, marketplaces, or a logistics-heavy industry."):
            with self.subTest(ask):
                self.assertEqual(tier(rate(ask)), "strong")

    def test_the_job_title_is_a_requirement(self):
        for title, field in (("Head of Fund Operations", "Finance"), ("Group Product Manager, AI", "Product management"),
                             ("Digital Programs and Webinar Manager", "Marketing"), ("Head of IT Operations", "IT infrastructure"),
                             ("Project Manager - Payroll Transformation", "HR"), ("Senior Revenue Operations Manager", "Sales")):
            with self.subTest(title):
                scores = rate(title=title)
                self.assertIn("Missing: Experience in " + field, scores["checks"])
                self.assertNotEqual(tier(scores, title=title), "strong")
        # A department after a proven focus changes nothing.
        self.assertEqual(tier(rate(title="AI Transformation Lead, Marketing"), title="AI Transformation Lead, Marketing"), "strong")
        accepted = rate("5+ years in product management or operations.", title="Senior Product Manager, Internal Tools")
        self.assertFalse([c for c in accepted["checks"] if c.startswith("Missing")])

    def test_labels_name_the_right_field(self):
        for title, ask, label in (("Berater Finance Transformation & Workday Financial Management", "", "Experience in Finance"),
                                  ("Senior Consultant", "7+ years of experience as an SAP Consultant.", "7+ years in SAP consulting")):
            with self.subTest(title):
                self.assertIn("Missing: " + label, rate(ask, title=title)["checks"])
        # "Steuerer" is a dispatcher, not a tax adviser.
        self.assertFalse([c for c in rate(title="Steuerer im Kundenservice")["checks"] if c.startswith("Missing")])

    def test_one_gap_counts_once(self):
        scores = rate("5+ years of experience in HR.\nExperience in HR.", title="HR Operations Manager")
        self.assertEqual([n["status"] for n in scores["requirements"]].count(requirements.MISSING), 1)
        self.assertEqual(scores["fit"], 55)

    def test_wording_that_is_not_a_requirement(self):
        for ask in ("Although you won't write production code, this role is technical.",
                    "You don't need an engineering background.",
                    "You work closely with engineers without needing to write code yourself.",
                    "Coding skills are not required.",
                    "Initial experience in insurance, finance, process improvement or product topics.",
                    "Du arbeitest mit Entwicklern, ohne selbst zu programmieren.",
                    "You'll help define how fund operations should look in 5 years.",
                    "Coaching experienced fund operations professionals.",
                    "Extras that give you an edge\nSales operations experience.\nFluent French.",
                    "Seen as a strong advantage:\nExperience in grocery.",
                    "Experience working with Sales, Legal and Finance teams.",
                    "PhD or Bachelor's degree in engineering.",
                    "Master's degree or an equivalent combination of qualifications and practical experience.",
                    "Whether cybersecurity or software development, bei uns you can use your expertise.",
                    "Erfahrung in der Pharmaindustrie oder die Motivation, dich in Healthcare einzuarbeiten.",
                    "Mindestens 1 Jahr Erfahrung im Vertrieb oder in einer kundenorientierten Rolle.",
                    "Führungserfahrung über den gesamten Employee Lifecycle, von Recruiting bis Feedback.",
                    "Worked in support functions (Customer Support, People Operations etc).",
                    "It's even better if you have experience in the insurance industry.",
                    "5 Jahre Berufserfahrung im Lieferantenmanagement oder Field Service."):
            with self.subTest(ask):
                self.assertFalse([c for c in rate(ask)["checks"] if c.startswith("Missing")])

    def test_field_named_inside_a_general_requirement(self):
        scores = rate("Experience managing transformation programmes in HR technology.")
        self.assertIn("Missing: Experience in HR", scores["checks"])

    def test_unclear_requirement_is_shown_and_not_capped(self):
        scores = rate("8+ years of experience leading people.")
        self.assertEqual([n["status"] for n in scores["requirements"] if "people" in n["label"]], [requirements.UNCLEAR])
        self.assertTrue(any(c.startswith("Check: ") for c in scores["checks"]))
        self.assertGreater(scores["fit"], 55)

    def test_every_tool_is_compared(self):
        start = rate()
        for tool, name in requirements.TOOL_NAMES.items():
            with self.subTest(tool):
                absent, known = (rate("Good knowledge of " + name + ".", facts=dict(FACTS, tools=t)) for t in ([], [tool]))
                self.assertEqual(absent["checks"], ["Check: " + name])
                self.assertTrue(55 < absent["fit"] < start["fit"] <= known["fit"])
                self.assertEqual((tier(absent), known["checks"]), ("strong", []))

    def test_tools_in_real_sentences(self):
        def tools(ask, *known):
            return [(n["status"], n["label"]) for n in rate(ask, facts=dict(FACTS, tools=list(known)))["requirements"] if n["kind"] == "tool"]
        self.assertEqual(tools("BI tools such as Tableau, PowerBI or Looker are required.", "power bi"), [("met", "Power BI")])
        self.assertEqual(tools("Kenntnisse in Tableau oder Power BI"), [("unclear", "Power BI or Tableau")])
        self.assertEqual(tools("Familiar with Celonis and Signavio.", "celonis"), [("unclear", "Signavio")])
        self.assertEqual(tools("Excel and PowerPoint"), [("unclear", "Excel")])
        self.assertEqual(tools("Advanced Power BI skills, DAX and Power Query.", "power bi"), [("unclear", "Advanced Power BI")])
        self.assertEqual(tools("Good knowledge of Power BI.", "power bi"), [("met", "Power BI")])
        for ask in ("You excel at building relationships.", "Tableau is a plus.", "You will build reports in Power BI.",
                    "You do not need Python.", "We run our finance on SAP."):
            with self.subTest(ask):
                self.assertEqual(tools(ask), [])

    def test_the_rest_is_listed_and_changes_no_score(self):
        scores = rate("Experience and skills\nHands-on experience with railway signalling design.\nYou have sailed tall ships. You planned the routes.\n"
                      "Nice to have:\nExperience in beekeeping.\nWhat we offer\nA bicycle for each employee.")
        self.assertEqual([n["quote"] for n in scores["requirements"] if n["status"] == requirements.UNREAD],
                         ["Hands-on experience with railway signalling design.", "You have sailed tall ships. You planned the routes."])
        self.assertEqual((scores["fit"], scores["win"], scores["checks"]), (rate()["fit"], rate()["win"], []))

    def test_misread_must_haves_are_compared(self):
        """Wordings that the golden set showed as misread. All sentences are invented."""
        for ask, check in (
            ("5+ years of experience in HR (a background in payroll is a plus).", "Missing: 5+ years in HR"),
            ("You have led sales teams in three countries.", "Missing: Experience in Sales"),
            ("Project experience in at least one industry (e.g., insurance, energy or retail).", "Check: Experience in one of the industries named"),
            ("Fundierte Erfahrung mit Cloud-Architekturen.", "Missing: Experience in IT infrastructure"),
            ("Fortgeschrittene Programmierkenntnisse, insbesondere in Python.", "Missing: Experience in Software engineering"),
            ("Direct CSM experience with large clients.", "Missing: Experience in Customer-facing software roles"),
            ("5+ years of experience in legal operations.", "Missing: 5+ years in Law"),
        ):
            with self.subTest(ask):
                self.assertEqual([c for c in rate(ask)["checks"] if ": " in c], [check])

    def test_sentences_that_ask_for_nothing(self):
        for ask in ("What started as the idea of a 19-year-old now serves 50 countries.", "Celebrate 5 years at Sample AG with a paid break.",
                    "5+ years of experience managing large transformation programmes.", "Once you have led your first sales campaign, you train others.",
                    "Lean Six Sigma Green Belt (optional).", "Experience in beekeeping (nice to have)."):
            with self.subTest(ask):
                self.assertEqual((rate(ask)["checks"], tier(rate(ask))), ([], "strong"))

    def test_a_course_without_dates_adds_no_years(self):
        facts = requirements.record(dict(sections=[
            ["section", "Experience"], ["firm", "Sample Academy"], ["role", "Consulting course"], ["bullet", "Built a prototype with language models."],
            ["firm", "Example Retail"], ["role", "Improvement Lead (2020 to 2024)"], ["bullet", "Led process improvement."],
            ["section", "Languages"], ["body", "English (C2) · German (B1+)"]]), YEAR)
        self.assertEqual({a: facts["areas"][a] for a in ("consulting", "ai", "process")}, dict(consulting=None, ai=None, process=5))
        self.assertEqual(facts["german"], "b1")

    def test_a_level_of_german_in_the_cv_is_met(self):
        for level, group, label in (("b1", "strong", "German B1 required · in your CV"), ("a2", "review", "German B1 required"), ("", "review", "German B1 required")):
            with self.subTest(level):
                scores = rate("German B1 is required.", facts=dict(FACTS, german=level))
                self.assertEqual((tier(scores), scores["work"]["language"]), (group, label))

    def test_buttons_of_a_copied_page_are_not_listed(self):
        page = "Operational Excellence Lead\nYour background\nShow how you match this job\nTailor my resume to this job\nAbout the job\n"
        self.assertEqual(rate(description=page + TASKS + USUAL)["requirements"], rate()["requirements"])
        self.assertEqual(rate("All qualified applicants will receive consideration, whatever their background or experience in life.")["requirements"], rate()["requirements"])

    def test_nothing_compared_is_never_strong(self):
        teaser = ("Sample AG looks for a lead for operational excellence. You improve processes with Lean Six Sigma, "
                  "bring AI automation into customer service and lead the transformation program in Berlin. Apply today.")
        for text in (teaser, TASKS + "Deep expertise in actuarial pricing models."):
            with self.subTest(text[:20]):
                scores = rate(description=text)
                self.assertTrue(scores["match"] >= d.MIN_MATCH and scores["fit"] >= d.MIN_FIT and scores["win"] >= d.MIN_WIN)
                self.assertEqual((tier(scores), scores["checks"]), ("review", ["No must-have could be compared. Read the posting"]))

    def test_the_ai_reading_is_half_of_fit_and_the_caps_stay(self):
        def read(ask="", ai=80, knock_out=False, **fields):
            need = dict(kind="reading", status=requirements.MISSING, label="Years in the industry", quote="You know the industry", proof="")
            half = dict(fit=ai, knock_out=knock_out, at="2026-12-27 18:00", requirements=[need, dict(need, status=requirements.UNCLEAR, label="Tools")])
            job = posting(ask, **fields)
            scores = d.rate(job, facts=FACTS, reading=half)
            return scores, d.tier(dict(job, scores=scores)), d.rate(job, facts=FACTS)
        scores, group, rules = read()
        self.assertEqual((scores["fit"], group), (round((rules["fit"] + 80) / 2), "strong"))
        self.assertEqual(scores["reading"], dict(at="2026-12-27 18:00", rules=rules["fit"], ai=80))
        self.assertEqual((scores["match"], scores["checks"][:2]), (rules["match"], ["Missing: Years in the industry", "Check: Tools"]))
        self.assertNotIn("reading", rules)
        # A miss of the written rules caps their half only. A degree or licence that the posting insists on caps the whole Fit.
        self.assertEqual(read("PhD in a quantitative field.", ai=95)[0]["fit"], 75)
        scores, group, _ = read(ai=100, knock_out=True)
        self.assertEqual((scores["fit"], scores["win"], group), (55, 20, "review"))
        for cap, more in ((35, dict(title="Software Engineering Manager")), (45, dict(title="Customer Support Agent")), (39, dict(ask="German C1 is required."))):
            self.assertLessEqual(read(ai=100, **more)[0]["fit"], cap)
        # The reading can compare what the rules could not.
        scores, group, rules = read(description=TASKS + "Curiosity and a sense of humour.")
        self.assertEqual((rules["bare"], scores["bare"], group), (True, False, "strong"))

    def test_without_a_profile_nothing_is_called_missing(self):
        scores = rate("PhD in a quantitative field.", facts=None)
        self.assertFalse([n for n in scores["requirements"] if n["status"] == requirements.MISSING])


class Scores(unittest.TestCase):
    def test_other_professions(self):
        for title in ("Senior Nurse, Transformation Ward", "Head Chef Process Kitchen", "Senior Accountant AI",
                      "Head of Catering", "Senior Software Engineer, AI Automation",
                      "Elektroniker (m/w/d) in der Automatisierung", "Fachinformatiker Prozessanalyse",
                      "Softwareentwickler Prozessdigitalisierung", "Servicetechniker Automation"):
            with self.subTest(title):
                scores = rate(title=title)
                self.assertLessEqual(scores["fit"], 35)
                self.assertNotEqual(tier(scores, title=title), "strong")

    def test_work_around_a_profession_stays_in(self):
        for title in ("Driver Operations Manager", "Doctor Experience Lead", "Organisationsentwickler Transformation",
                      "Wirtschaftsinformatiker Prozessmanagement"):
            with self.subTest(title):
                self.assertNotIn("Different career track", rate(title=title)["checks"])

    def test_keyword_list_is_not_a_job(self):
        text = "process improvement lean six sigma kaizen ai automation transformation governance quality " * 12
        scores = d.rate(dict(posting(), description=text + "You will drive a forklift."), facts=FACTS)
        self.assertNotEqual(tier(scores), "strong")

    def test_berlin_and_length_earn_no_points(self):
        self.assertEqual(rate(location="Berlin")["fit"], rate(location="Berlin or Munich")["fit"])
        self.assertEqual(rate()["fit"], rate("\nWe offer a pension plan and thirty days of holiday.")["fit"])

    def test_win_sees_what_fit_cannot(self):
        start, again = rate(), rate(rejections=1)
        self.assertEqual(start["fit"], again["fit"])
        self.assertEqual(start["win"] - again["win"], 12)
        self.assertIn("Rejected by this employer in the last six months", again["checks"])
        self.assertEqual([d.win_band(x) for x in (None, 10, 30, 45)], [None, "Low", "Medium", "High"])

    def test_german_posting_asks_for_the_working_language(self):
        text = ("Du leitest die Prozessverbesserung mit unseren Teams und du berichtest an die Leitung. " * 6
                + "Du bringst Erfahrung im Prozessmanagement mit und du arbeitest gerne mit Menschen.")
        scores = d.rate(dict(posting(), description=text), facts=FACTS)
        self.assertIn("Posting is in German. Ask about the working language", scores["checks"])

    def test_rejections_fade(self):
        old = [dict(company="Sample SE", stage="rejected", date="2026-01-05"),
               dict(company="Sample GmbH", stage="rejected", date="2026-11-20"),
               dict(company="Sample AG", stage="applied", date="2026-11-21")]
        self.assertEqual(d.rejections(old, date(2026, 12, 23)), {"sample": 1})

    def test_ranking_starts_with_proof(self):
        rows = [dict(posting("PhD in a quantitative field."), url="https://example.org/a"),
                dict(posting(), url="https://example.org/b")]
        result = d.rated_report(dict(jobs=rows), FACTS, {})["jobs"]
        self.assertEqual([j["url"][-1] for j in result], ["b", "a"])

    def test_german_ad_without_a_level_comes_after_clear_roles(self):
        german = ("Du leitest Projekte zur Prozessverbesserung mit Lean Six Sigma und berichtest an die Leitung. " * 4
                  + "Du führst KI und Automatisierung im Kundenservice ein und begleitest die Transformation. " * 4
                  + "\nDein Profil\nMehrjährige Erfahrung in der Prozessverbesserung.")
        rows = [dict(posting(), url="https://example.org/de", description=german),
                dict(posting("8+ years of experience leading people.", title="Process Manager"), url="https://example.org/en")]
        first, second = d.rated_report(dict(jobs=rows), FACTS, {})["jobs"]
        self.assertEqual((first["tier"], second["tier"]), ("strong", "strong"))
        self.assertGreater(second["scores"]["fit"], first["scores"]["fit"])
        self.assertEqual(second["url"][-2:], "de")


class GoldenSet(unittest.TestCase):
    """The real golden set is private. Here the employers and labels are invented."""
    labels = """strong | Alder | Operational Excellence Lead
        strong | Birch | Process Improvement Manager
        long shot | Cedar | Head of AI Enablement
        long shot | Elm | Transformation Lead
        strong | Finch | Quality Lead"""

    def setUp(self):
        self.backup = dict(
            profile=dict(PROFILE, head=["Pat Example", "", "pat@example.org", ""]),
            jobs=[posting(company="Alder SE", title="Operational Excellence Lead (m/w/d)", note="Call Kim on Monday"),
                  posting("PhD in a quantitative field.", company="Cedar GmbH", title="Head of AI Enablement"),
                  posting("8+ years of experience in sales leadership.", company="Elm", title="Global Transformation Lead"),
                  posting(company="Finch", title="Quality Lead", description="Short text"),
                  posting(company="Finch", title="Quality Lead", source="Archived summary")],
            trash=[posting(company="Birch.de (Berlin)", title="Senior Process Improvement Manager")])

    def test_only_what_scoring_needs_is_kept(self):
        golden, missing = golden_set.build(self.backup, self.labels)
        self.assertEqual(([r["company"] for r in golden["roles"]], missing),
                         (["Alder SE", "Birch.de (Berlin)", "Cedar GmbH", "Elm"], ["Finch, Quality Lead"]))
        for private in ("Pat Example", "pat@example.org", "Kim"):
            self.assertNotIn(private, json.dumps(golden))
        with self.assertRaises(ValueError):
            golden_set.build(self.backup, "maybe | Alder | Operational Excellence Lead")

    def test_a_worse_rule_is_noticed(self):
        golden = golden_set.build(self.backup, self.labels)[0]
        good = dict(kept=2, strong=2, passing=0, long_shots=2, order=1)
        with patch("builtins.print"):
            self.assertEqual((golden_set.measure(golden)[1], golden_set.report(golden)), (good, True))
            with patch.dict(d.ONE_MISSING, fit=100, win=100):  # The cap for a missing must-have is gone.
                self.assertEqual((golden_set.measure(golden)[1]["passing"], golden_set.report(golden)), (2, False))

    def test_the_ai_readings_can_be_measured_too(self):
        golden = golden_set.build(self.backup, self.labels)[0]
        need = dict(label="PhD", quote="PhD in a quantitative field.", kind="must", status="met", fact="Doctorate")
        readings = [dict(company="Cedar GmbH", title="Head of AI Enablement", at="2026-12-27 18:00", complete=True, must_haves=[need])]
        with patch("builtins.print") as log:
            self.assertIs(golden_set.report(golden, readings), False)
        self.assertEqual(log.call_args_list[0].args, ("With an AI reading: 1 of 4 roles",))
        self.assertEqual(golden_set.measure(golden, readings)[1]["passing"], 1)


class Duplicates(unittest.TestCase):
    # tests/test_scoring_ui.js reads the same cases, so app and browser agree.
    cases = json.loads((Path(__file__).parent / "duplicates.json").read_text())

    def check(self, kind, expected):
        for group in self.cases:
            index = d.index_roles([group["saved"]])
            for fields in group[kind]:
                with self.subTest(str(fields)):
                    row = {**group["saved"], "url": "https://board.example/x", **fields}
                    self.assertEqual(bool(d.known_role(row, index)), expected)

    def test_same_job_from_another_source(self):
        self.check("same", True)

    def test_different_jobs_stay_separate(self):
        self.check("different", False)

    def test_feed_copy_of_an_employer_posting_is_shown_once(self):
        own = d.row("Sample", "AI Adoption Manager", "Berlin", "https://jobs.sample.example/view/1234567", "Greenhouse",
                    TASKS + USUAL, ref="1234567")
        second = dict(own, url="https://jobs.sample.example/view/7654321", ref="7654321")
        feed = d.row("Sample SE", "AI Adoption Manager (m/w/d)", "Berlin", "https://www.arbeitnow.com/jobs/ai-55667788",
                     "Arbeitnow", "A short summary with other words. " * 8)
        with tempfile.TemporaryDirectory() as folder, patch.object(d, "REGIONAL", ("Arbeitnow",)), patch.object(
            d, "BOARDS", {"Sample": ("Greenhouse", "sample")}
        ), patch.object(d, "feed", side_effect=lambda name: [feed] if name == "Arbeitnow" else [own, second]):
            result = d.run(Path(folder), d.DEFAULT, [])
        self.assertEqual({j["url"] for j in result["jobs"]}, {own["url"], second["url"]})

    def test_search_leaves_out_known_and_deleted_roles(self):
        saved = dict(self.cases[0]["saved"], id="1", description="")
        found = d.row("Sample SE", "AI Adoption Manager (m/w/d)", "Berlin", "https://board.example/99887766",
                      "Arbeitnow", TASKS + USUAL)
        other = d.row("Sampler", "AI Adoption Manager", "Berlin", "https://board.example/11223344", "Arbeitnow", TASKS + USUAL)
        with tempfile.TemporaryDirectory() as folder, patch.object(d, "REGIONAL", ("Arbeitnow",)), patch.object(
            d, "BOARDS", {}
        ), patch.object(d, "feed", return_value=[found, other]):
            desk = Search(Path(folder), lambda: dict(jobs=[], trash=[saved], profile=PROFILE), True)
            desk.start("daily", sync=True)
            self.assertFalse(desk.error)
            jobs = desk.status("daily")["report"]["jobs"]
        self.assertEqual([j["company"] for j in jobs], ["Sampler"])
        self.assertTrue([n for n in jobs[0]["scores"]["requirements"] if n["status"] == requirements.MET])


class SavedFacts(unittest.TestCase):
    def answers(self, **changes):
        shown = requirements.overview(PROFILE, YEAR)
        return dict({k: shown[k] for k in ("level", "team", "leading", "budget", "languages", "tools")},
                    areas={a["id"]: a["years"] for a in shown["areas"]}) | changes

    def test_only_differences_are_kept(self):
        self.assertEqual(requirements.corrections(PROFILE, self.answers(), YEAR), {"areas": {}})
        saved = requirements.corrections(PROFILE, self.answers(leading=9, areas={"sales": 9}), YEAR)
        self.assertEqual(saved, {"leading": 9, "areas": {"sales": 9}})
        facts = requirements.record(dict(PROFILE, facts=saved), YEAR)
        ask = "8+ years of experience in sales leadership.\n8+ years of experience leading people."
        self.assertEqual(tier(rate(ask, facts=facts)), "strong")

    def test_wrong_answers_are_refused(self):
        for change in (dict(leading=-1), dict(team="many"), dict(level="professor"), dict(languages=["klingon"]),
                       dict(areas={"other": 2}), dict(areas={"sales": 99}), dict(budget="yes")):
            with self.subTest(str(change)), self.assertRaises(ValueError):
                requirements.corrections(PROFILE, self.answers(**change), YEAR)


class KiManager(unittest.TestCase):
    titles = ("KI-Manager (m/w/d)", "KI-Managerin", "AI Manager", "KI-Beauftragter", "KI-Koordinator", "AI Officer",
              "Leiter KI", "Head of AI", "Manager Künstliche Intelligenz", "KI-Projektmanager", "KI-Referentin",
              "KI-Berater", "AI Governance Manager", "Teamleiter KI")

    def test_titles_are_a_direct_target(self):
        for title in self.titles:
            with self.subTest(title):
                hit = d.match(posting(title=title), d.DEFAULT)
                self.assertTrue(hit)
                self.assertGreaterEqual(hit["rank"], 20)
                self.assertEqual(tier(rate(title=title), title=title), "strong")

    def test_other_functions_are_not_ki_manager_roles(self):
        for title in ("AI Sales Manager", "AI Engineering Manager", "AI Community Manager", "Marketing Manager AI"):
            with self.subTest(title):
                self.assertFalse(requirements.ai_manager(d.norm(title)))

    def test_certificate_counts_as_proof(self):
        without = requirements.record(dict(PROFILE, facts={"certificates": []}), YEAR)
        self.assertGreater(rate(title="KI-Manager")["win"], rate(title="KI-Manager", facts=without)["win"])

    def test_search_words(self):
        self.assertIn("KI-Manager", german_boards.AGENCY_WORDS)
        self.assertIn("KI-Manager", german_boards.STEPSTONE_WORDS)


if __name__ == "__main__":
    unittest.main()
