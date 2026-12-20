# Career Desk

**A private workspace for deciding which jobs deserve an application.**

Which roles justify an hour of tailoring, and what evidence from my work would make the strongest case? I built Career Desk to help me make that call while the vacancy is still open.

**Today** brings the next decision to the top. In this example, a promising role already has a draft. I can open the draft or go back to the posting to check a requirement.

![Today suggests finishing the Cedar Works application, with Match 91, Fit 86 and Win 68 above the draft button.](brand/screenshots/career-today.png)

*Both screens use a fictional profile and sample applications. The public repository contains the app code. The working board and career documents stay private.*

## From a listing to an application

1. **Find jobs.** Combine a location with a focus such as operational excellence or continuous improvement. Narrow the search by company or title. For a vacancy found elsewhere, use **Add posting**. Try the employer link, paste the description or read a screenshot. Check the preview before saving.
2. **Check the evidence.** Save a role and review its requirements. A posting can mention Lean Six Sigma throughout and still require a language or tool I lack. The score breakdown flags what to check. **Portfolio** brings up the relevant project examples.
3. **Prepare application.** Choose the evidence to feature and edit the drafts. The renderer checks the two-page CV and one-page cover letter for overflow before producing each PDF. I check the files and submit the application myself.
4. **Track the outcome.** Record the submission date in **Applications**. **Follow-ups** brings it back for review after seven days unless I choose another date. Career Desk never contacts employers.

### What the scores mean

| Score out of 100 | Question it helps answer |
| --- | --- |
| **Match** | How well does the vacancy align with my experience, discipline, seniority and workplace requirements? |
| **Fit** | Do the discipline, seniority and location suit me? |
| **Win** | How competitive might this application be for a shortlist, given the requirements and gaps? |

Win is a ranking aid. A score of 60 does **not** mean a 60% chance of getting hired. The board recomputes all three scores when opened or saved. Original ratings remain available for comparison. The rules cap estimated Win at 70. Employer prestige carries no weight.

**≈ marks provisional scores.** For a named role with only a title, an archived summary or a partial posting, the tracker uses the available text and location. The existing limit of 62 for Fit applies until a full posting is available. Replace the summary with the full posting in **Edit posting** to refresh all three scores. Records missing both a usable title and a posting show **Job title needed**. Daily recommendations still require a complete posting.

## Which applications lead to conversations?

![Analysis shows weekly submission bars for 60 fictional applications, score averages and a breakdown of their current status.](brand/screenshots/career-analysis.png)

Select a week to inspect its applications, then filter by employer or role category. Switch to a cumulative view to see how quickly the total grew. **Current status** shows where each application stands today. The **funnel** preserves the furthest recorded round, including interviews that ended in rejection. Unknown interview histories stay out of the conversation and offer rate denominators.

Each role also has a private **discipline fit** label. Strong means direct experience, Adjacent means transferable experience, and Mismatch means a different discipline. Open a row to see where a label came from or correct it. An edit leaves the numerical scores intact.

### A separate report for an adviser

Choose a period in **Analysis**, open **Caseworker report** and check the selected rows. The German and English PDF includes a chart summary and a dated log. A log-only PDF and a comma-separated values (CSV) file are also available.

Each row contains **submission date, employer, job title and current status**. The PDF has a name and a blank line for the customer number. Private notes, assessments and interview history stay out of the export. Incomplete applications appear under **Review records** until corrected. The user decides what to share.

Use **Delete entry** on a saved or applied role to move it to **Your data → Trash**. Restore keeps its history. Permanent deletion requires a separate confirmation. Deleting a record has no effect on a submission made to an employer.

See [Application drafts](docs/application-drafts.md) for private evidence import, editing, document readiness and repetition checks.

## How it runs

Python and Gradio serve a single-user workspace. JavaScript handles the interactive views and draft selection. Matching and writing use local rules and private project evidence. ReportLab renders the PDFs. The app does not send the CV to job boards or an external language model.

<details>
<summary><strong>Search coverage, daily checks and optional email</strong></summary>

The Berlin search uses registered employer boards and four public job feeds. **Search details** identifies unavailable and partial feeds, missing descriptions and the number of new strong matches per source over seven days. The catalog is a watchlist. A configured source can be unavailable or have no eligible jobs. [Search configuration and tests](docs/daily-search.md) explains the connectors and optional dedicated alert mailbox.

An unspecified working language carries no scoring penalty. Mandatory German or relocation excludes a vacancy from the email. You can still inspect it under **Excluded**. **Nearby** covers Berlin surroundings. The main digest requires Match of at least 75, Fit of at least 75 and Win of at least 45. A separate review section can use spare slots, with at most ten postings in total. Feedback is reversible and stays in the private search history.

The hosted scheduler defaults to **08:00 Europe/Berlin** and catches up after a restart. Local scheduling starts off. In **Find jobs**, open the daily schedule, adjust **Daily search**, **Email summary** or the time, then choose **Save daily settings**. The email switch appears when Google is connected. Pausing email keeps that connection and the job search running. Pausing the daily search also pauses its email. Manual and scheduled searches maintain separate histories. “New” means first seen in that history, even if an employer posted the role earlier.

For private delivery, select **Connect Google** in the hosted daily settings. Copy the script into a private Google Apps Script project and run `install` once with the Google account on the CV. The script checks for a digest every ten minutes. It needs permission to identify the account, make external requests, install triggers and send email. It has no inbox access. The first connection can send the current summary to that same account. Disconnect in Career Desk to invalidate the summary token, then remove the trigger in Google to stop the checks.

</details>

<details>
<summary><strong>Local setup and private data</strong></summary>

A working board requires a compatible private Career Desk import or backup in JSON format. It is intentionally excluded from this repository. On macOS, open `Start_Career_Desk.command` with Terminal and leave the window open. For manual setup, use Python 3.11 and Arial on macOS or Liberation Sans on Linux.

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py --set-login
python app.py --open
```

The local server listens on `127.0.0.1`, starting at port `7863`. Import your backup only into an empty workspace. The board lives in `private/workspace/desk.json`. An optional `portfolio.json` sits alongside it. **Your data** exports a combined board backup. Local and hosted copies do not sync.

Keep the workspace and unencrypted backups outside source control. The password verifier stays separate. Search history and delivery settings live under `discovery/` and are excluded from board exports. Before upgrading an older installation, take a backup and stop the app before moving any workspace files.

</details>

<details>
<summary><strong>Deployment, reporting rules and tests</strong></summary>

The [Render blueprint](render.yaml) specifies one paid Docker service in Frankfurt, manual deployment and a 1 GB disk at `/var/data`. Set `DESK_DATA` to the mount path. Configure `DESK_USER` and a strong `DESK_PASSWORD` through the hosting environment. Sign in over HTTPS, import a private backup and verify that the board survives a restart. Keep one writer per disk.

The Ironhack and GitHub tabs share project walkthroughs. Opening a card requests its screenshots through the signed-in app. Set `DESK_PLUS_MAP_WEBP` and `DESK_PLUS_PLAYER_WEBP` on the service to the base64-encoded WebP demo images for the private Plus project. Keep the values outside this repository. The process map remains available without those images.

The dashboard groups by submission date in Berlin. Weeks start on Monday. Activity averages include quiet and partial periods. Score averages omit missing values and retain zeroes. By default, score charts use full postings. Select **Include provisional scores** in Analysis to include estimates. The charts group current scores by submission date. **Your data → Check history** can fill missing classifications and milestones from a matching private board export. The record identifier, employer, title and date must agree.

Run `python -m unittest discover` for the server and search checks. With Node.js 22 or later and `jsdom`, run `node tests/test_github_ui.js`, `node tests/test_interactions.js`, `node tests/test_search_ui.js`, `node tests/test_tailoring.js` and `node tests/test_tailoring_ui.js` without a private workspace. Two other tests use the original private snapshot and its expected counts. With that fixture available, run `node tests/test.js` before the Python tests to include document cases, and run `node tests/test_ui.js` for the full board. Live feed availability and deployment require separate checks.

</details>

## Repository guide

| Folder | Contents |
| --- | --- |
| [backend](backend/) | Job sources, scoring, scheduling, email delivery and document generation |
| [frontend](frontend/) | Workspace interface, browser-side rules and styles |
| [tests](tests/) | Python and JavaScript regression tests. Run the commands above from the repository root. |
| [brand](brand/) | [Product screenshots](brand/screenshots/) with fictional data |
| [docs](docs/) | Business case and compliance documentation |

Keep `app.py` and the macOS launcher at the root. The Docker build includes only runtime files. Keep private application records, CVs, credentials and generated reports outside the tracked folders.
