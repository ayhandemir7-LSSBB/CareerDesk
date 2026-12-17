# Career Desk

A single-user Gradio application for reviewing jobs, tracking applications and preparing PDF drafts. All matching and drafting run from the private profile and local rules. Public feeds supply job searches. The optional Google sender only receives the daily summary and never reads the inbox.

## Open on a Mac

Open **Start_Career_Desk.command** from Finder using Terminal. A code editor will display the file instead of launching the app. It uses the existing bootcamp Python environment when present, otherwise it builds a virtual environment using python3. The launcher starts at http://127.0.0.1:7863/ and uses the next free port if necessary. Leave the Terminal window open while working. The Mac app only listens on the loopback address and requires a login. On first launch choose a username and password. Run `python app.py --set-login` from the project directory and restart to change them. The password verifier is stored separately from your backups in private/workspace/login.json. Application data and exported backups are not encrypted.

On a fresh installation, choose the private import JSON file in the opening screen. Existing Mac installations keep their board in private/workspace/desk.json. Before upgrading an older instance, stop it and move its desk.json and optional portfolio.json into private/workspace/. The source archive deliberately excludes it. Store the JSON and all backups privately. The file is unencrypted.

For manual setup, use Python 3.11, install requirements.txt, then run `python app.py --open`. The renderer needs Arial on macOS or Liberation Sans on Linux. No server starts until you run the launcher or Python entry point.

## The Today page

Start on **Today**. The first suggestion opens a draft, a role or a scheduled follow-up. It uses saved statuses and dates. The queue opens the lists behind each count. **How it works** explains the workflow and links to each screen.

Use **Saved roles** for new opportunities, the shortlist and drafts. **Applications** contains submitted roles. Its tabs also give access to closed entries and all roles. **Follow-ups** shows reviews due. Use **Review in 7 days** after checking for a reply.

**Portfolio** searches career projects, bootcamp work and independent builds together. GitHub lists linked examples. The profile button opens the full account. This is a curated index. It does not synchronise with GitHub. An installation can load the optional private portfolio.json alongside its desk.json. The combined backup carries the projects into a new installation.

## A normal work session

1. Open **Find jobs** and choose **Search now**. Select areas or locations to narrow results. Use **Titles, companies & keywords** for extra filters. A match needs one selection from each active group. Keywords separated by commas search title or company. Check remote eligibility and language requirements at the source.
2. Select **Save role**, or use **Add posting** with an employer link and the job text. Greenhouse, Lever, Ashby and SmartRecruiters links can fill the fields. Paste the description for other sites. Search **All roles** first for an existing application. The duplicate check considers similar company and job names or the same link.
3. Review the evidence and gaps. Match measures overlap with six skill areas. Fit considers discipline, level and location. Win estimates competitive standing on the shortlist. Scores are out of 100. Original Fit and Win scores take precedence independently. Other scores are rule-based estimates. Match and Win stay blank for a short posting without a recorded value. Company tier is ignored. Review the original text to verify language, level and tools before applying. Use **Portfolio** to search the project index.
4. Open **Prepare application** after entering at least 180 characters of posting text. Check that the input really is complete. A saved summary can be shorter than the full vacancy. Review the headline, evidence and letter. Change the evidence focus and click **Rebuild drafts** to replace the current edits. Save your changes before leaving. Use the CV and cover letter tabs for individual PDF downloads. The renderer refuses overflow. Check the files before applying.
5. You decide whether to apply. Record the date, stage and next review in **Tracking**. **Follow-ups** shows applications after seven days unless you set a different review date. The app never contacts employers.
6. Download the private JSON from **Your data** regularly. Import on an empty installation only. A second tab with older changes is prevented from overwriting the first one.

## Render deployment

The Docker blueprint requests one paid Starter web service in Frankfurt with a 1 GB persistent disk. Review costs before provisioning. Changing from local to hosted use does not sync the two copies. Import the latest local backup once and use one instance as the working board.

- Add the source files to a private Git repository, keeping render.yaml and Dockerfile in its root. Keep private data, backups, documents and credentials outside the repository. The Docker context also restricts files to the runtime code.
- Create a Blueprint in Render from that repository. Set DESK_USER and a unique DESK_PASSWORD inside Render. Use a long random password. The minimum length is eight characters. Six failed attempts in one minute pause sign-in for the remainder of the window. The app refuses cloud startup without both settings and the DESK_DATA path. It reads PORT from Render.
- Sign in over HTTPS, then import the private backup. Verify counts, download a sample PDF and check persistence after a restart. Hosting uses a public web address with a login screen. The single process writes its JSON file under /var/data. Keep your separate backups.

## Verification

Run `python test_app.py` for the in-process Gradio tests. With the original private snapshot in private/workspace/desk.json, run `node test.js` first to add PDF cases. Use Node 22 or newer and jsdom for `node test_ui.js`. The snapshot tests assume the initial application counts and sample draft. They run against copies in memory or temporary directories. The UI tests use mocked responses. Job-board availability, deployment and real browser startup require a network-enabled runtime.

## Daily search

A single background worker in the Render web process starts at 08:00 Europe/Berlin by default. It catches up after startup if today's check is overdue. The local scheduler starts disabled. Change the time, pause it or save filters in **Find jobs**. Search results, delivery settings and history are on the persistent disk under discovery/. They do not modify desk.json or travel with a board export. A manual search and a daily search have independent histories. First seen means new to this search history, regardless of the listing date. Refresh the browser to see a later completed daily run.

Search uses public employer postings from Greenhouse, Ashby, Lever and SmartRecruiters plus Arbeitnow, Berlin Startup Jobs and Remotive. Data coverage varies. Search details shows unavailable and partial feeds. Listings are cached for 20 minutes for employers, one hour for Arbeitnow, two hours for the Berlin listings and six hours for Remotive. Employer detail requests are bounded. SmartRecruiters focuses on Germany. External search links, including LinkedIn, Stepstone and Glassdoor, open independently and are excluded from the automated counts. The CV is never sent as a search query.

## Optional private delivery

From the hosted app, open the daily settings and choose **Connect Google**. Paste the private script into your own new script.google.com project. Save and run install once using the Google account on the CV. The script checks the day's digest every ten minutes. Google requests permissions for external requests, identifying the current email address, triggers and sending email. It needs no mailbox reading. The report goes to the same account. First connection can send the current day's digest. No mail is sent when daily search is off. Disconnect in Career Desk to invalidate the read-only summary token. Remove the trigger from the Google project to explicitly stop the checks. Keep the script private. Do not commit credentials.

Run python test_search.py to verify filters, source adapters, scheduling, persistence and delivery with isolated fixtures.

## Analysis and application log

Open Analysis or use `?view=analysis`. The time chart uses the actual submission date in the tracker. Choose a bar or current status to narrow the log, then review the selected entries before exporting. A month refers to the Berlin calendar. Employer counts use case-insensitive company names. An employer with two different names can count twice.

The log counts dated applications in Applied, Interview, Offer, Rejected or Withdrawn. It leaves out incomplete entries until you review them. Current statuses can change after the reporting period. New tracking changes are recorded locally in the private job record. Older stage history is not reconstructed. Log application adds an already submitted role to the same tracker. Select a row to edit it or open the full role.

The bilingual A4 PDF and spreadsheet-compatible CSV use the selected records from the current revision. Reports contain submission date, employer, role, method and current status. The PDF also includes your name and a blank line for the customer number. Check employer names and job titles for any personal comments before sharing. Missing methods stay unspecified. Nothing is submitted to an agency. Use a particular form if your adviser requests one.

### Private analytics and caseworker view

The Analysis dashboard starts with dated submissions. Switch between day, Monday-based week and calendar month. Count shows activity per period. Cumulative shows the running total. The three averages divide by the number of calendar days, weeks or months touched, including quiet and partial periods. The timeline retains the full selected period when a bar is selected. The log, scores and detailed charts focus on the selection. The outcome ring retains all statuses for comparison.

Score averages exclude unavailable values and include genuine zeroes. Match measures skill signals. Fit measures alignment and Win estimates competitive standing. Scores use recorded ratings first and otherwise the same estimates as the tracker. A score of 65 in Fit and 55 in Win defines the strong group. The plots group today's ratings by submission date, not by assessment date. The funnel uses the furthest recorded round and counts every application at or above each level. The denominator for conversation and offer rates includes only applications with stage history, even after rejection or withdrawal. The current status chart reports the present stage separately.

Under Your data, Check history previews a private Job Match Board backup. Matching requires the exact ID, date, company and trimmed role. Applying it only fills missing milestones, role categories and discipline labels. The file is parsed in the browser. The original source file stays on the device. Update furthest stage in either tracking editor when recording new activity.

Caseworker report produces a bilingual chart summary and detailed log by default. Log only PDF omits the summary. CSV exports the rows only. The charts use exactly the selected report rows. None of these files includes private assessments, notes or hiring history.
