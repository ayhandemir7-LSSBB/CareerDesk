# <img src="brand/compass.svg" alt="" width="40" height="40" align="absmiddle"> Career Desk

**A private job search workspace for finding roles, tailoring applications and tracking interviews.**

I built Career Desk to answer a question I kept asking during my job search in Berlin. **Is this role worth an hour of tailoring?** I want to work in English without relocating. When a listing says “German is a plus,” I still want to see it. When it requires fluent German, I want to know before I start writing.

[Watch the video](#one-morning-with-career-desk) · [Try the demo](#clone-and-adapt-career-desk) · [See how scoring works](#what-changes-a-recommendation) · [Adapt the search to your priorities](docs/README.md#change-the-search-and-scoring)

![Today shows Sam's next step, the Cedar Works application, with Match 90, Fit 91 and Win 60. Below it are a follow-up and two saved roles.](brand/screenshots/career-today.png)

*The screenshots use fictional data. The [starter board](docs/demo-board.json) includes Sam Taylor, four roles and four project examples. You can try it locally without an email connection or API key.*

## One morning with Career Desk

<a href="docs/usage-video/career-desk-usage-video-720p.mp4?raw=true"><img src="docs/usage-video/preview.gif" width="300" alt="Animated preview. 18,489 job posts checked, 7 new matches, the Match and Fit scores of one role, the suggested next step on Today, and the line: It's made to apply well."></a>

**[Download the narrated video](docs/usage-video/career-desk-usage-video-720p.mp4?raw=true)** · 2 min 30 sec · English subtitles · 9 MB · [full HD, 27 MB](docs/usage-video/career-desk-usage-video.mp4?raw=true)

It follows my search on 20 December 2026, from 18,489 job posts to seven new matches, then through scores, tailored drafts, follow-ups and reports. Narration by [elevenlabs.io](https://elevenlabs.io).

*The video shows my own board. The application log in it is blurred. The screenshots on this page use fictional data and show the scores from before the December 2026 update.* [Script, subtitles and audio](docs/usage-video/README.md)

## From a morning search to a shortlist

In **Find jobs**, choose a focus such as operational excellence, customer experience or AI transformation. Narrow the search by location, title, employer or keyword. Run it once or save a daily schedule.

| Where a role comes from | How it gets into Career Desk |
| --- | --- |
| **118 employer boards** | The default list includes Bosch, DeepL and GEA. Connectors read public listings from Greenhouse, Ashby, Workday, Personio and other hiring systems. |
| **Five job feeds** | Arbeitnow, Berlin Startup Jobs, Remotive, Jobicy and Arbeitsagentur broaden the search beyond the employer list. |
| **Stepstone search, optional** | Searches Berlin roles through Firecrawl once per working day. It costs credits and is off until you add your own key. [Set it up](docs/daily-search.md#arbeitsagentur-and-stepstone). |
| **Stepstone, LinkedIn, Glassdoor and Indeed** | Open a separate search or forward job alerts to an optional dedicated mailbox. An alert link needs a complete posting before it can earn a recommendation. |
| **A vacancy you found yourself** | Use **Add posting** with an employer link, including a Workday application link. If the page blocks access, paste the description or read a screenshot. Review the extracted text before saving. |

Career Desk checks for duplicates and skips roles already on your board, in your archive or in Trash, even when another job site lists them. **Search details** distinguishes a source that returned no matches from one that failed. It also shows which sources contributed new strong matches over the last seven days.

<details>
<summary><strong>See the search filters and a daily result</strong></summary>

![Find jobs with the Berlin area, remote work in Europe and nine areas of work selected.](brand/screenshots/career-filters.png)

In this simulated search, two of five postings qualified as strong, two needed a closer look and one was excluded. The Cedar Works card quotes the employer's language requirement.

![Daily results for five fictional postings. Cedar Works is a strong match with German optional and a tool requirement to verify.](brand/screenshots/career-search.png)

</details>

<details>
<summary><strong>See the optional morning email</strong></summary>

The hosted search defaults to **08:00 Berlin time**. The email lists up to ten new roles, with strong matches first. Up to three roles that need review can fill unused places. “New” refers to the search history, so a first run can include older postings.

The Google connection sends the summary to your own account without reading your inbox. You can pause email while keeping daily search on. Forwarded job alerts use a separate mailbox. [Set up daily search and email](docs/daily-search.md#schedule-and-email).

<img src="brand/screenshots/career-email.png" width="510" alt="Example digest with two strong matches, two roles to check and links to the original postings.">

</details>

## What changes a recommendation?

Take the **Operational Excellence Lead** role at Cedar Works. Keep the title, responsibilities and Berlin location the same. Change only the final sentence of the [sample posting](docs/demo-board.json).

| Final sentence | Match | Fit | Win | Daily result |
| --- | ---: | ---: | ---: | --- |
| “German is a plus.” | 87 | 92 | 55 · High | Strong |
| No language statement | 87 | 92 | 55 · High | Strong |
| “A master's degree in chemistry is required.” | 87 | 55 | 20 · Low | Check |
| “Fluent German is required.” | 30 | 39 | 15 · Low | Excluded |
| “Relocation to Munich is mandatory.” | 20 | 39 | 15 · Low | Excluded |

**Match** asks whether the posting describes your kind of work. **Fit** asks what your profile proves. It compares degrees, years, languages, licences, team size and tools with the facts in your CV. One missing must-have caps Fit at 55. Each finding quotes the original sentence, and you can correct your facts under **Your data**. **Win** starts from Fit and drops for open requirements, a stretch in seniority and recent rejections by the same employer. The app shows it as low, medium or high until ten interviews are recorded. It is **not** a chance of getting hired.

Strong recommendations need a complete posting, Berlin-compatible work, no mandatory German, no missing must-have and scores of at least **60 Match, 65 Fit and 15 Win**. An unstated working language carries no penalty. Confirm the team's language before applying. A preferred office location stays eligible when attendance there is optional.

Saved and applied roles are rescored when the board loads or saves. An **≈** marks an estimate from a title, summary or partial posting. Add the full text to refresh it. [Read the screening and feedback rules](docs/daily-search.md#eligibility).

## Write for the job in front of you

Cedar Works wants to reduce repeat customer contacts. Sam's strongest example shows how assigning one owner to each refund cut repeat contacts by 18%. The posting also requires Power BI, which Sam's profile doesn't document. **Prepare application** flags that gap for review.

![The Cedar Works cover letter connects Sam's refund project to a proposed first step. Document readiness is 84 out of 100 and flags Power BI.](brand/screenshots/career-letter.png)

Switch to **Senior Supplier Quality Manager** at Finch Assembly. The same profile now leads with incoming parts checks that reduced assembly stoppages from six a month to two.

- **CV** selects up to four highlights from your career history and projects. Inspect the sources, change the focus or edit the wording.
- **Cover letter and outreach** draw on relevant examples and suggest what you could do first in the role.
- **Document readiness** checks skill coverage, evidence and letter specificity. It flags repeated wording across applications. This is a local editing aid. An employer's applicant tracking system may evaluate the file differently.

<details>
<summary><strong>See the CV editor and how to review a draft</strong></summary>

![CV editor showing the headline, summary and four editable highlights selected for Cedar Works.](brand/screenshots/career-cv.png)

Open **Portfolio** to review project stories. In **GitHub**, switch between screenshot previews and a compact list. Search by skill or project, then open a walkthrough to compare the screens with its process map. The starter board uses four fictional career projects.

Check every claim and open **Original posting** to compare the requirements. The PDF exporter checks that the CV fits two pages and the letter fits one. Reopening a draft preserves your edits. [How evidence selection, overlap warnings and draft updates work](docs/application-drafts.md).

</details>

## Follow up and learn from your applications

You submit the application yourself. Set the stage to **Applied** and record the date. **Follow-ups** brings it back after seven days unless you choose another review date. Career Desk never contacts employers.

**Analysis** lets you compare application volume, scores and outcomes by period, employer and role. A rejection after a final interview still counts as reaching that round in the funnel.

<details>
<summary><strong>See an eight-week application history and reporting options</strong></summary>

![Analysis for a larger fictional board with 48 applications across eight weeks, weekly totals, average scores and a breakdown by current status.](brand/screenshots/career-analysis.png)

The **Caseworker report** produces a bilingual German and English PDF or a CSV log. Each row contains the application date, employer, title and status. Scores, notes and interview history stay private. Review the export before sharing it.

Move a saved role or application to **Your data → Trash** to remove it from reports and reminders. You can restore it or permanently delete it in a separate step.

</details>

## Clone and adapt Career Desk

Career Desk is a single-user Python and Gradio app. The local installation uses your own data folder. Search requests go to job sites. Matching and drafting run inside the app without sending your CV to an external language model.

### 1. Run the demo

Use Git and Python 3.11 or 3.12 on macOS or Linux. PDF generation needs Arial on macOS or Liberation Sans on Linux (`fonts-liberation2` on Debian). Screenshot reading additionally needs Tesseract with English and German language data.

```sh
git clone https://github.com/ayhandemir7-LSSBB/CareerDesk.git
cd CareerDesk
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
export DESK_DATA="$PWD/private/demo"
python app.py --set-login
python app.py --open
```

Sign in with your new local login. Choose `docs/demo-board.json` from the cloned folder and click **Open workspace**. Try **Today → View role → Prepare application**. Compare Cedar Works with Finch Assembly under **Saved roles**. The jobs and achievements are fictional. Never submit the sample documents.

### 2. Make a separate private copy

Stop the demo with **Ctrl+C**. From the repository root, copy the example to the ignored `private/` folder.

```sh
mkdir -p private
cp -i docs/demo-board.json private/my-board.json
```

Edit **only the private copy**. Set `jobs` and `trash` to empty arrays. Replace Sam's contact details, history, highlights, projects, themes and figures with your own verified information. [Follow the profile guide](docs/README.md#prepare-a-personal-board) before importing. If you already have a compatible Career Desk backup, use it instead.

**The ranking and PDF checks still reflect my own job search.** Changing the profile alone leaves the Berlin and language rules in place. If the example's protected claims don't apply to you, [adapt the validation rules](docs/README.md#change-the-search-and-scoring) before using the documents.

### 3. Start your own board

```sh
export DESK_DATA="$PWD/private/personal"
python app.py --set-login
python app.py --open
```

Import your private JSON into this empty workspace. Select your filters in **Find jobs**. Local scheduling starts off and only runs while the server is running.

For later sessions, activate the virtual environment, set `DESK_DATA` to the same personal folder and run `python app.py --open`. Use **Your data → Download backup** before making changes. Backups contain readable personal data. Keep them out of GitHub.

[Customise the rules, run tests or host your own instance](docs/README.md)
