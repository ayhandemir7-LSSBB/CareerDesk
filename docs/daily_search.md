# Daily search and posting imports

[Home](../README.md) · [Setup guide](setup_guide.md) · [Application drafts](application_drafts.md)

**On this page:** [Eligibility](#eligibility) · [The AI reading](#the-ai-reading) · [Schedule and email](#schedule-and-email) · [Sources and limits](#sources-and-limits) · [Add a posting from a link](#add-a-posting-from-a-link) · [Optional job alerts](#optional-job-alerts) · [Arbeitsagentur and Stepstone](#arbeitsagentur-and-stepstone) · [Verification](#verification)

## Eligibility

### Location and working language

The Berlin preset accepts a Berlin worksite or remote work explicitly available in Germany. A workplace described only as preferred or optional stays eligible without a location penalty. The app shows a reminder to confirm Berlin eligibility. Binding office attendance and residency rules take priority. Ambiguous remote or office terms require review. Nearby towns have a separate group. Broad manual location searches remain available. Excluded and incomplete roles stay visible for review when they pass the initial location and role filters.

Unspecified working language has the same numerical treatment as English. German workplace duties or required German exclude a role even if the advertisement is in English. German as a bonus is allowed. A required level up to B2 does not exclude the role. It reaches **Check** at best and shows the level, unless your CV names that level or a higher one. Then it counts as met. A posting that accepts German or another language, or asks for a working knowledge of German, reaches **Check** too. German courses among the benefits are no requirement. Check the evidence shown on each role. Rules can misread unusual wording, and an English advertisement alone cannot confirm a team's working language.

### Match, Fit and Win

| Score | How the points add up | Main caps |
| --- | --- | --- |
| **Match** | Title 30, topics 40, tasks 30 | Mandatory German 30, relocation 20, unconfirmed location 69 |
| **Fit** | Must-haves 50, main tasks 30, level 20. While AI is on, that is one half, and [the AI reading](#the-ai-reading) is the other half. | Written rules: one missing must-have 55, two or more 35, provisional 62 |
| **Win** | Starts from Fit, then deductions | One missing must-have 20, two or more 10 |

Match counts the title (30 points), the range of topics (40) and the share of tasks on those topics (30). German requirements without a level or above B2 cap Match at 30. Relocation caps it at 20 and an unconfirmed location at 69. Berlin and the working language are entry conditions and earn no points.

For Fit, the written rules count the must-haves found in your profile (50 points), the main tasks (30) and the level (20). The app reads degrees, years in a field, languages, licences, team size, budget ownership and tools from the posting and compares them with the facts in your CV. One missing must-have caps their Fit at 55 and Win at 20. Two or more cap their Fit at 35 and Win at 10. The job title counts too. A Head of Fund Operations needs experience in finance, even if the text only speaks of processes. Optional sections, negations and contact with other teams are left out. A course without dates adds no years to the facts. An unclear requirement is shown with its sentence and never caps the score, for example any one of several industries. SQL, Python, Power BI, Tableau, Celonis, Signavio, SAP, Excel and n8n count as unclear when your CV does not name them. Only advanced SQL counts as missing. Power BI in your CV covers reports, not DAX, data models or advanced Power BI. Those are a point to check. Must-haves the app could not compare are listed on the role and change no score. Correct the facts under **Your data → Facts for scoring**. They stay in the private board.

Win starts from Fit. It drops for unclear requirements, a stretch in seniority, a posting written in German and each rejection by the same employer in the last six months. A note asks you to confirm the working language when the text is German and names no level. A certificate that answers the job title, such as KI-Manager (IHK), raises it. The app shows Win as low, medium or high until ten interviews are recorded. Daily recommendations require a full posting. The app treats a description of at least 180 characters as full unless it is flagged as a snippet or archived summary. Check the source text for missing requirements even when the length check passes. A posting in which no must-have could be compared reaches **Check** at best.

### Estimates for incomplete postings

The tracker recalculates Match, Fit and Win on load and save, including historical applications. A named role with partial evidence receives provisional scores marked **≈**, with Fit capped at 62. If both a usable title and a full posting are missing, the tracker shows **Job title needed**. Original scores stay in the private record. Replace a partial description through **Edit posting** to refresh the estimates.

### Recommendations and feedback

A strong recommendation requires Match ≥ 60, Fit ≥ 65, Win ≥ 15 and at least one must-have that could be compared. Results are sorted by Fit, then Win and Match. Postings in German that state no level come after the others. Eligibility and seniority screens still apply. The digest shows up to ten new strong matches. Up to three review candidates with Match and Fit of at least 60 can take unfilled slots. It groups duplicates by employer, title and workplace. A role counts as known when employer and title agree, whatever the company form, gender tag or job site. Two listings on one employer site with different numbers stay separate. For roles that are already saved, use **Saved roles → Check duplicates**. Numerical scores cannot establish eligibility or predict an interview.

Feedback on a role can hide it. Positive and negative votes adjust scores for shared focus areas by two points per vote, up to eight either way. Language and location feedback affects the individual role only. Undo from the same role, including in Excluded. Votes do not override location or German requirements.

### The AI reading

With an OpenAI key, the assistant reads each complete posting in the background, line by line, and compares it with your profile. **While AI is on, half of Fit comes from this reading and half from the written rules.** Match stays with the rules, and Win follows Fit. A role without a reading keeps the Fit of the rules. **Your data → AI → Switch AI off** brings the scores of the written rules back for every role. The monthly limit does the same.

| Point | How it works |
| --- | --- |
| One line, one verdict | The app cuts the posting into its lines, so a bullet stays whole. Only running text, with three or more sentences in a line, is cut into sentences. The model gives one verdict for each line that asks for something. The main requirement of the line decides. |
| Points | In your profile 1, partly 0.5, not there 0. A line that asks for experience, years or a degree counts double. Soft skills and working conditions such as travel are listed and earn no points. The result is the share of all points, less 5, because the model is more generous than the rules. |
| Cap | A missing degree, or a licence or language that the posting insists on, caps Fit at 55 and Win at 20. If the posting accepts another degree that you have, nothing is capped. |
| What the app checks | The model returns line numbers. The app looks up the sentence of the posting and the line of your profile, so neither can be invented. A must-have that is met without a line of your profile becomes **Please check**. |
| What is read | Every role on the board with its full text, then the daily results that are not excluded, incomplete or in a nearby town. After a change of your CV or your facts, everything is read again. The older reading counts until the new one is there. |
| Where you see it | A role shows one list under **What the posting requires**, from the reading or, without one, from the rules. **How to read the scores** names both halves. **Your data → AI → Download reading results** gives you all readings in one private file. |
| Morning email | It waits for the readings of the day, at most half an hour. |
| Drafts | The highlights and the cover letter are [built around the must-haves](application_drafts.md#built-around-the-must-haves) of the reading, without a new request. |
| Pace and cost | One after the other, at most 300 a day, about 0.07 US cents each (measured with 150 postings on 27 December). It stops at 80% of the [monthly limit](setup_guide.md#the-monthly-limit-and-the-switch), so the rest stays free for your drafts. After a problem it waits 15 minutes. After three problems with the same posting it waits until the next day. |

**What is sent.** The posting, the lines of your CV and the facts for scoring. Your name, the contact line, notes, email addresses, phone numbers and links stay in the app.

**How good it is.** Test on 27 December with the [golden set](setup_guide.md#golden-set) and the readings of that evening:

| | Written rules | Half rules, half reading |
| --- | ---: | ---: |
| Strong roles still recommended | 23 of 25 | 24 of 25 |
| Long shots that pass as strong | 3 of 31 | 3 of 31 |
| Fit ranks a strong role above a long shot | 93% | 98% |

The rules and the 5 points were adjusted on the same roles, so new roles are the real test.

## Schedule and email

In **Find jobs**, expand the schedule, set **Daily search** and the Berlin time, then select **Save daily settings**. Scheduling starts off locally. The hosted default is 08:00 Europe/Berlin. The scheduler checks for a missed run on restart and needs a running server. Manual and scheduled searches keep independent histories. The first run may include older roles. A previously incomplete posting can appear as new when its full description arrives.

The optional email connection works on a hosted Render workspace with its HTTPS `.onrender.com` address. The Google account must match the email in the third entry of `profile.head`.

1. Open **Connect Google** in the hosted schedule. Copy the generated script into a new private Google Apps Script project.
2. Run `install` once. The script asks to identify the account, call Career Desk, install a trigger and send email. It has no inbox access. Installation can send today's summary immediately.
3. The trigger checks for a new summary every ten minutes. Use **Email summary** and **Save daily settings** to pause delivery while keeping daily search on. Turning off daily search pauses email too.
4. To remove the connection, choose **Disconnect email** to revoke the token and remove the trigger in Google. Keep the script private because it contains the token.

## Sources and limits

The default configuration monitors 143 employer entries and five job feeds. Greenhouse, Ashby, Lever, SmartRecruiters, Personio XML, Workable, Recruitee, Teamtailor, SuccessFactors feeds, Workday public listings and selected employers use different connectors. The broad job feeds are Arbeitnow, Berlin Startup Jobs, Remotive, Jobicy and Arbeitsagentur. Coverage depends on public access and employer configuration. The list is not a guarantee of full market coverage. An empty successful search and a source failure are shown separately. **Search details** also shows which sources contributed new strong matches over the last seven days.

An employer is on the list only if it has a public job feed that one of these connectors can read. A Workday site must also allow robots in its `robots.txt`. If a Workday job is offered in several places, its list only says "13 Locations", so the app takes the main city from the address of the job. When a Workday site answers "too many requests", the app waits up to three times and then uses the pages it has. The source is marked as partial.

### Add a posting from a link

In **Add posting**, paste the link that opens when you press Apply, or any other public job page, and choose **Fill from link**. The app tries three ways in this order:

| Way | Used for |
| --- | --- |
| Public data of the recruiting system | Greenhouse, also on an employer's own site, Ashby, Lever, SmartRecruiters, Workday, Personio, Workable and Recruitee |
| JobPosting data on the page | Most other employers and job boards. They add it so that Google can list the job. |
| Text of the page | The rest. This needs an OpenAI key. The assistant names the employer, title, place and the first and last line of the posting. The app cuts the text itself, so the posting stays as published, and drops a name that is not on the page. |

**What the app opens:** public HTTPS pages only, never an address in a private network. Every redirect passes the same checks. The app follows the `robots.txt` of the site, names itself as CareerDesk and stops at 5 MB. The checks are in `open_page()` in [providers.py](../backend/providers.py).

**What does not work:** LinkedIn, Stepstone, Indeed and Glassdoor pages, because the app does not read them, pages behind a login, sites that refuse servers and pages that are empty without a browser. The app says so. Copy the whole page into **Job description** and choose **Fill from pasted text**. With an OpenAI key, menus and other jobs are left out.

**Test on the live app, 25 December 2026.** One ad from each of 34 sites, nothing saved. The test counted filled forms, not the correctness of every field.

| Result | Sites |
| --- | ---: |
| Filled from labelled data or the recruiting system | 27 |
| Filled with the assistant | 4 |
| Refused: Pinterest, Welcome to the Jungle and one of three employers on Workday | 3 |

Two more ads were offline, and the app said so. A second Workday employer refused at first and answered about 15 minutes later. Workday sometimes shows a security check, and the app does not try to get past it. Try again after a few minutes, then paste the text.

A Stepstone link still finds the full posting if the daily search has it from another source. Complete imports are cached privately for 24 hours. Check every field before saving. Screenshots are read on the application server without an external service. With an OpenAI key, the recognised text goes to OpenAI like pasted text. The Docker image includes English and German Tesseract data. Local installations can install Tesseract and these language packs separately.

### Optional job alerts

Alerts are disabled by default. Keep the existing Google summary connection send-only. To activate alert intake, use a separate TLS IMAP mailbox dedicated to forwarded job alerts. Do not configure a personal mailbox. Set `DESK_ALERTS_DEDICATED=yes`, `DESK_ALERTS_HOST`, `DESK_ALERTS_USER` and `DESK_ALERTS_PASSWORD` in private service settings and restart the service. Forward only job alerts to that mailbox. Never put credentials in the repository.

Only the latest 50 messages from the past seven days are considered, in read-only mode. Recognized direct job links from Stepstone, LinkedIn, Indeed, Glassdoor and other listed sources are leads. Redirect wrappers and unknown formats may be missed. No applications are submitted. An alert is scored only if a unique complete employer posting is available or its description is added manually. Missing or partial inputs remain visible. Manual search links remain available independently. Adzuna discovery is optional with `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`. Treat its summaries as leads.

### Arbeitsagentur and Stepstone

Both search Berlin with fixed search words in `backend/german_boards.py`, 17 for Arbeitsagentur and eight for Stepstone. Only those words and public posting numbers are sent. The board, CV and saved filters stay in the app.

**Arbeitsagentur** is free and on by default. It covers postings from the last 28 days. The app reads the full text of up to 40 new matches per scan from the public job pages and keeps it for 90 days. The agency publishes no official documentation for this interface, so it can change without notice. The source then shows as failed in **Search details**.

**Stepstone** is off by default. It runs through [Firecrawl](https://docs.firecrawl.dev/features/alexandria) and costs credits on your account. To turn it on, add `FIRECRAWL_API_KEY` to the private service settings and restart the service. Never put the key in the repository. To turn it off, remove the key and restart.

| Action | Limit | Credits |
| --- | --- | --- |
| Search | Five of the eight search words per working day, in turns | 25 |
| Full ads | Three per working day, best matches first | up to 15 |

This is up to 880 credits in a month with 22 working days and 920 with 23. [Firecrawl's free plan](https://www.firecrawl.dev/pricing) had 1,000 credits a month on 28 December 2026, so little is left for anything else on the same account. Each word is searched every one or two working days. Weekend scans reuse Friday's list. Results of the other words stay in the list for up to a week. A failed search can run again on the next scan and may be charged again, so set a spending limit in Firecrawl. An ad is never bought when an employer or Arbeitsagentur copy exists, when the role is already on the board or when its summary requires German. Other Stepstone results stay visible as incomplete leads.

Check [Stepstone's terms](https://www.stepstone.de/e-recruiting/rechtliches/nutzungsbedingungen-bewerber/) before turning this on. The version of 6 November 2025 limits the service to an individual's own job search and restricts scraping for other purposes. Do not republish the ads.

## Verification

Run the following checks from the repository root with the Python requirements installed and jsdom available to Node.js.

- Run `python -m unittest discover -s tests -t .` for isolated backend and endpoint tests.
- Run `node tests/test_search_ui.js` and `node tests/test_scoring_ui.js` for synthetic browser interactions without private data.
- Run `node tests/test.js` and `node tests/test_ui.js` only with the original private fixture. Never commit that fixture.

To compare daily rankings, freeze the same public source responses and detail responses for both revisions. Use separate empty search histories and no active delivery. Manually label whether each readable vacancy has a Berlin-compatible location and no mandatory German. Mark silent language as compatible. Count each vacancy once. Grade only the first ten main recommendations. The score is 50 times the share of returned picks that pass plus 50 times the number of passing unique picks divided by the smaller of ten or the available eligible pool. Report the two quantities and number of unknown languages alongside the score. If there are no eligible vacancies, report the score as unavailable. Use expanded sources in a separate coverage check to avoid rewarding a change in the sample.
