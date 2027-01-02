# <img src="brand/compass.svg" alt="" width="40" height="40" align="absmiddle"> Career Desk

**A private job search workspace for finding roles, tailoring applications and tracking interviews.**

**[Open the demo](https://ayhandemir7-lssbb.github.io/CareerDesk/demo/)** and use it right away, on a phone or a laptop. No sign-in, invented data.

## Quick index

| I want to… | Start here | Go deeper |
| --- | --- | --- |
| Try Career Desk | [Three steps](#start-here-in-3-steps) · [Demo tour](#try-the-demo) | [Setup guide](docs/setup_guide.md) · [Run it](#6-run-it) |
| Follow an application | [Six steps](#1-how-it-works) · [Workflow image](docs/visuals/application_workflow.webp) | [Eight decisions](docs/visuals/README.md#decision-map) · [Follow-up](#5-follow-up-and-learn) |
| Understand a result | [Job sources](#2-where-jobs-come-from) · [Scores](#3-what-changes-a-score) | [Tailoring and PDFs](#4-write-for-the-job) · [AI controls](docs/setup_guide.md#the-monthly-limit-and-the-switch) |
| See how the product grew | [Product history](docs/visuals/README.md#product-history) · [Measured changes](#what-improved-since-the-start) | [All four visuals](docs/visuals/README.md) · [Decision log](decisions/decision_log.md) |
| Review the next steps | [Q1 roadmap](strategy/product_roadmap.md) · [Visual plan](docs/visuals/product_roadmap_q1_2027.webp) | [Open cards](board.md#open) · [Limits](#9-limits-and-next-steps) |
| Assess a personal setup | [Running costs](#personal-setup-and-running-costs) · [ROI and risks](strategy/roi_risk_assessment.md) | [Data and privacy](#7-data-and-privacy) · [EU AI Act and GDPR](#risk-and-privacy-assessments) |
| Find senior service and applied AI roles | [Search rules](docs/daily_search.md#senior-service-and-applied-ai-roles) | [Sources and limits](docs/daily_search.md#sources-and-limits) |
| Review search memory | [Incident and benchmarks](docs/memory_reliability.md) | [Lifecycle tests](tests/test_memory.py) |
| Explore the code | [Repository contents](#what-is-in-this-repository) · [Folder map](#8-repository-map) | [Tests](docs/setup_guide.md#run-the-checks) · [Approvals](decisions/decision_log.md#approvals) |

I built Career Desk to answer a question I kept asking during my job search in Berlin. **Is this role worth an hour of tailoring?** I want to work in English without relocating. When a listing says “German is a plus,” I still want to see it. When it requires fluent German, I want to know before I start writing.

| Decision | Choice |
| --- | --- |
| Use case | One person's job search in Berlin, from the morning search to the interview |
| Stack | Python, Gradio 6 and plain JavaScript, in Docker on Render |
| AI | Optional. With your own OpenAI API key, GPT-6 Luna can read postings in the background, compare requirements with CV evidence, help with drafts and spot duplicates. Without a key, the app uses rules and templates. |
| Who decides | The app recommends and drafts. I check the facts and submit every application myself. |
| Data | My board stays in a private folder, never in this repository. |
| Status on 31 December 2026 | Live for my own search. A [one-time personal setup](#personal-setup-and-running-costs) is under consideration. The [board](board.md) tracks what still needs to be verified before a sale. |

![Today shows Sam's next step, the Cedar Works role, with Match 87, Fit 88 and a high Win. Below it are one follow-up, two saved roles and one active application.](screenshots/01_today.png)

*Screenshots show a fictional applicant, Sam Taylor, and invented employers.*

## Start here in 3 steps

1. **Try it.** [Open the demo](https://ayhandemir7-lssbb.github.io/CareerDesk/demo/) and follow the [short tour](#try-the-demo). These are the real screens with the job search of an invented applicant.
2. **Question it.** See how [one changed sentence](#3-what-changes-a-score) turns a strong match into an excluded role.
3. **Watch it.** [Download the narrated video](demo/career-desk-usage-video-720p.mp4?raw=true) (2 min 30 sec, English subtitles, 9 MB). It follows my own search on 20 December 2026, from 18,489 job posts to seven new matches. Narration by [elevenlabs.io](https://elevenlabs.io).

<a href="demo/career-desk-usage-video-720p.mp4?raw=true"><img src="demo/preview.gif" width="260" alt="Animated preview. 18,489 job posts checked, 7 new matches, the Match and Fit scores of one role, the suggested next step on Today, and the line: It's made to apply well."></a>

*The video is from 20 December, before the scoring update and the assistant. The demo shows how both work today.*

## Try the demo

<a href="https://ayhandemir7-lssbb.github.io/CareerDesk/demo/"><img src="demo/preview.png" width="620" alt="The demo page. A phone shows Today with the role at Cedar Works, Match 87, Fit 88 and a high Win. Next to it are the question: Is this role worth an hour of tailoring? and three things to try."></a>

[Open the demo](https://ayhandemir7-lssbb.github.io/CareerDesk/demo/) on a phone or a laptop. You need no account and no installation. It shows the job search of Sam Taylor on Friday 18 December 2026. Sam, the employers and the job ads are invented. Change what you like: nothing is saved or sent, and a reload starts again.

| # | Do this | What you see |
| --- | --- | --- |
| 1 | On **Today**, choose **View role** | The role at Cedar Works with Match 87, Fit 88 and a high Win. German is only a plus there, so it costs no points. Power BI is not in Sam's profile, so the app asks about it. |
| 2 | Choose **Prepare application**, then **Create CV and letter** | Both documents, built from Sam's evidence. The posting requires Power BI. Sam cannot prove it, so the app names the gap. |
| 3 | Choose **Create cover letter only**, then choose **Download letter PDF** | A shorter letter and its PDF, one page in black and white |
| 4 | Open **Find jobs**, then **Excluded** | The app checked 19 job ads. Oak Bank is out, and the card quotes the sentence that requires fluent German. |
| 5 | Open **Saved roles**, then **Check duplicates** | One saved role that Sam applied to before |
| 6 | Choose **Add posting**, then **Fill from link** | The form fills itself from the link that is already there. You see the scores before you save. |
| 7 | Open **Analysis**, then **Caseworker report**, then **Write paragraph** | A finished message for the job centre, German first and English below. The app counts every number, and Sam's short note becomes a paragraph in both languages. |
| 8 | Open **Follow-ups**, then **Change several** | Two applications wait for a check. Choose a date, and both move in one step. **Undo** brings them back. |

**What the demo cannot do:** it runs without a server. The real app calculated its scores, search results and PDFs beforehand, and the replies of the assistant were written in advance. So your own job ad gets no score, and a document that you change gets no PDF. [How the demo is made](demo/README.md) · [Run the real app](#6-run-it)

## What improved since the start

[![Eight milestones from the first private tracker through daily search, optional AI and the current workspace.](docs/visuals/product_history.webp)](docs/visuals/README.md#product-history)

The [product history](docs/visuals/README.md#product-history) traces eight milestones from 17 to 27 December 2026. Each row below uses its own baseline. The first build scanned up to eight Greenhouse boards manually. The first scheduled search covered 36 employers. Later expansions took that list from 118 to 143 and then to 157, together a 33% increase.

| Area | Before | Now | Improvement |
| --- | --- | --- | --- |
| **Search:** employer boards checked every day | [36](https://github.com/ayhandemir7-LSSBB/CareerDesk/commit/2a39996) at first, then 118 | 157 | 4.36 times as many ([sources](docs/daily_search.md#sources-and-limits)) |
| **Search:** strong matches on the same three days | 17 | 24 | 41% more ([#24](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/24)) |
| **Scores:** strong roles let through | 19 of 25 | 24 of 25 | 26% more ([#34](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/34), [#38](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/38)) |
| **Scores:** long shots let through | 7 of 31 | 3 of 31 | 57% fewer ([#34](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/34)) |
| **Scores:** must-haves judged correctly | 2 of 14 | 14 of 14 | 7 times as many ([#10](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/10)) |
| **Scores:** must-haves dropped without a note | 46 of 63 | 11 of 63 | 76% fewer ([#32](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/32)) |
| **AI reading:** strong roles ranked above long shots | 93% of pairs, rules only | 98% | 5 percentage points more ([#38](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/38)) |
| **CV:** proven must-haves that a highlight answers | 96 of 182, with four highlights | 141 of 182, with three | 47% more ([#39](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/39), [#48](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/48)) |
| **2027 CV:** the same, with its three fixed highlights | 130 of 182 | 161 of 182, with every offered example | 24% more ([#52](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/52)) |
| **Letter:** too similar to another letter | 64 of 103 | 25 of 103 | 61% fewer ([#39](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/39), [#48](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/48)) |
| **Add posting:** job pages it can read | 4 of 42 | 40 of 42 | 10 times as many ([#25](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/25)), in the live test [31 of 34](docs/daily_search.md#add-a-posting-from-a-link) |
| **Quality:** Python tests | [4](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/fff45f7/test_app.py) at first | 203, on each push | 51 times as many ([tests](tests)) |

The original scoring rules ordered 81% of strong versus long-shot pairs correctly. [Revised rules](decisions/decision_log.md#decisions) reached 93%, then [the final blend](docs/daily_search.md#the-ai-reading) reached 98%. That is a gain of 17 percentage points overall, including 5 points from the final blend over the revised rules.

The strong roles and long shots are [56 real roles that I labelled](docs/setup_guide.md#golden-set), and a long shot misses at least one must-have. The scores were tuned on the same roles, so new roles are the real test. The CV and letter rows compare [first drafts for 103 saved roles](docs/application_drafts.md#built-around-the-must-haves), before and after they use the AI reading. The 2027 row uses the same roles and shows what the [better matches](docs/application_drafts.md#better-matches-for-an-imported-cv) add. The app pauses new AI calls at an [estimated USD 5 per month by default](docs/setup_guide.md#the-monthly-limit-and-the-switch).

## Product roadmap

The [proposed Q1 2027 roadmap](strategy/product_roadmap.md) starts with testing Fit on fresh roles. The [board](board.md#open) sets the first review for **17 January 2027**. The later dates, guided setup and handover checklist are proposals. A paid pilot depends on evidence about quality, privacy, independent operation and costs.

[![Five proposed phases from testing the ranking to a possible one-time handover.](docs/visuals/product_roadmap_q1_2027.webp)](strategy/product_roadmap.md)

## What is in this repository

| # | Part | Where | Status |
| --- | --- | --- | --- |
| 1 | The app | [app.py](app.py), [backend](backend), [frontend](frontend) | Live |
| 2 | Assistant, optional | [Format and writing rules](backend/assistant_prompt.md), [connection](backend/ai.py), [checks](frontend/assistant.js), [monthly limit](backend/budget.py), [AI reading](backend/reading.py) | Live, in testing |
| 3 | Guides | [Setup](docs/setup_guide.md), [daily search](docs/daily_search.md), [application drafts](docs/application_drafts.md) | Done |
| 4 | Demo page and usage video | [demo](demo/README.md), [invented data](data) | Live |
| 5 | Automated tests | [tests](tests), [how to run them](docs/setup_guide.md#run-the-checks) | 203 Python tests and 10 interface checks, run on every pull request and merge |
| 6 | Board and decisions | [board.md](board.md), [decision log](decisions/decision_log.md), [approvals](decisions/decision_log.md#approvals) | Current |
| 7 | ROI and risks | [strategy](strategy/roi_risk_assessment.md) | One-time setup model, buyer scenarios and risk register. Actual returns remain unmeasured. |
| 8 | EU AI Act and GDPR | [EU AI Act](compliance/eu_ai_act_compliance.md), [GDPR](compliance/gdpr_documentation.md) | Assessed for one user. Follow-up checks open. |
| 9 | Product visuals | [History, workflow, decisions and roadmap](docs/visuals/README.md) | Current behaviour and proposed work are labelled separately. |

<details>
<summary><strong>What changed since 22 December 2026</strong></summary>

| Date | Change |
| --- | --- |
| 22 December | Portfolio with eight GitHub projects, new icons, the usage video |
| 23 December | Arbeitsagentur and optional Stepstone search. Fit now compares each requirement with the profile. New folder structure and guides. |
| 24 December | The assistant: one chat for the CV, letter and message, ATS match, separate PDFs, duplicate check. Then the fixes after the first real test. |
| 25 December | Portfolio with two tabs. GitHub shows nine projects, now with the Net Worth Tracker. Career projects get covers, one-page summaries and process maps from a private file. The daily search uses more search words, finds AI deployment roles and reads German requirements more exactly. Add posting opens almost any public job page instead of a fixed list of sites. |
| 26 December | A [demo](#try-the-demo) for everyone, with the real screens and an invented applicant. It runs in the browser, on a phone or a laptop. The side menu and the save bar now stay in view, and a missing line in the process maps is back. Fields have larger text on phones, so that an iPhone does not zoom in and stay there. |
| 27 December | **Caseworker report** opens with a finished message in German and English: applications per month, current status, interviews by stage and role areas. A short note becomes a paragraph in both languages. Fit misreads fewer must-haves, and half of it now comes from an AI reading of each posting, line by line. The highlights and the letter answer the must-haves of the posting by name. The daily search covers 143 employers. The lists of roles can be sorted and filtered. You can switch AI off or set a monthly budget. B2B and similar terms no longer block a PDF. A Refresh button and a swipe to go back help on a phone. The [assessments](#risk-and-privacy-assessments) now cover private use and a proposed paid handover. |
| 28 December | [Four visuals](docs/visuals/README.md), the quick index and a [proposed roadmap](strategy/product_roadmap.md). Stepstone is searched for five words per working day instead of three. |
| 30 December | The server ran out of memory during the search at 08:00 and restarted by itself. The search now works in smaller steps and needs less memory ([incident and tests](docs/memory_reliability.md)). 14 more employers, three more job boards and [new search rules](docs/daily_search.md#senior-service-and-applied-ai-roles) for senior service, process and applied AI roles. |
| 31 December | [Private portfolio chat](#private-portfolio-chat-and-optional-ai-drafting) in the browser, without AI. A private 2027 CV with three highlights. Below them, better matches for each posting, with one tap to swap one in. The cover letter can be written on its own. The outreach message is gone. **Follow-ups** and **Applications** can change the review date, stage and notes of many roles at once. A new sign-in page with a Berlin panorama, which also fits a phone. |
| 2 January | The server ran out of memory again, in the second search after a restart. It now has only two memory pools, so it uses freed memory again ([cause and test](docs/memory_reliability.md#second-incident-2-january-2027)). |

The [board](board.md) lists every pull request with its approval, and the [decision log](decisions/decision_log.md) gives the reasons.

</details>

## 1. How it works

Read across the illustrations for the customer journey. Read down the same numbered column for the tools behind it. The [decision map](docs/visuals/README.md#decision-map) explains eight branches, including how to recover from a blocked download.

[![Six applicant actions aligned with their technical steps, including optional AI, document checks and manual submission.](docs/visuals/application_workflow.webp)](docs/visuals/application_workflow.webp)

| Step | Where | What happens |
| --- | --- | --- |
| 01 · Find a role | Find jobs | Search now, use the hosted 08:00 Berlin default or add a posting. The app filters and groups duplicates. |
| 02 · Check the fit | Daily results and Saved roles | Compare Match, Fit and Win with the original requirements. **Check duplicates** points out possible repeats. You decide what to save or remove. |
| 03 · Tailor your drafts | Prepare application | Choose up to three supported highlights. Edit the CV and letter. AI help is optional. |
| 04 · Check both PDFs | Download buttons | Review figures, download the two-page CV and one-page letter separately, then check both files. [If a check fails](docs/visuals/README.md#decision-map), edit the draft and retry. |
| 05 · Apply yourself | Employer website | Upload and submit yourself. After confirmation, return and mark the role Applied with the actual date. |
| 06 · Follow up | Follow-ups and Analysis | Check your inbox after seven days or on your chosen date. Record the outcome or schedule another review, for one role or for several at once. |

[Back to the index](#quick-index)

## 2. Where jobs come from

| Source | How it gets into Career Desk |
| --- | --- |
| **157 employer boards** | Public listings from employers such as Bosch, DeepL and GEA |
| **Eight job feeds** | Arbeitnow, Berlin Startup Jobs, Remotive, Jobicy, Arbeitsagentur, Job Drop Berlin, GenauJobs and HV Capital Jobs |
| **Stepstone search, optional** | Off until you add your own Firecrawl key, because it [costs credits](docs/daily_search.md#arbeitsagentur-and-stepstone) |
| **Job alerts, optional** | Forwarded from Stepstone, LinkedIn, Glassdoor or Indeed to a [separate mailbox](docs/daily_search.md#optional-job-alerts) |
| **A vacancy you found yourself** | **Add posting** reads [almost any public job page](#add-a-job-you-found-yourself), pasted text or a screenshot |

**Search details** shows which sources returned nothing and which ones failed. An optional [morning email](docs/daily_search.md#schedule-and-email) lists up to ten new roles.

**Check duplicates** in Saved roles compares the whole board. It marks roles you applied to before and roles that are saved twice. The written rules catch the same link, employer and title. With an OpenAI key, the assistant also finds translated titles, short forms and recruiter ads. You tick what goes to Trash, and Trash can be restored.

<details>
<summary><strong>See the duplicate check</strong></summary>

*Fictional board with sample replies.*

![Four saved roles are marked. Three match an application at Elm Dispatch, one of them with a German title and one from a recruiter. One is a second entry for Cedar Works.](screenshots/09_duplicates.png)

</details>

<details>
<summary><strong>See the filters, a daily result and the morning email</strong></summary>

![Find jobs with nine areas of work, the Berlin area and remote work in Europe selected.](screenshots/02_find_jobs.png)

In this simulated search of five postings, two are strong, one needs a check, one has lower scores and one is excluded. Each card quotes the employer's language requirement.

![Daily results with two strong matches. Linden Tools has Match 73, Fit 95 and a high Win. Cedar Works has Match 87, Fit 88 and a high Win, with German optional and a note to check Power BI.](screenshots/03_daily_results.png)

<img src="screenshots/07_morning_email.png" width="460" alt="Morning email with the two strong matches, their scores and links to the original postings.">

</details>

### Add a job you found yourself

Found a job on LinkedIn? Press **Apply** there, copy the link of the page that opens and paste it into **Add posting**. The app fills in the company, place, title and text, and shows the scores before you save.

In a test on the live app on 25 December 2026, 31 of 34 sites filled the form, with one ad from each. Four of them needed the assistant. The other three sites refused, and the app said so. In that case, copy the text of the page into **Job description** and choose **Fill from pasted text**. This is also the way for a LinkedIn page itself. [How the app reads a page](docs/daily_search.md#add-a-posting-from-a-link).

<details>
<summary><strong>See a form filled from a link</strong></summary>

*Invented employer and posting.*

<img src="screenshots/10_add_posting.png" width="620" alt="Add posting with a link to Alder Works. The company, the location Berlin, the title Process Excellence Lead and the job text are filled in. Below them are Match 72, Fit 88 and a high Win, with German optional.">

</details>

## 3. What changes a score

Take the **Operational Excellence Lead** role at Cedar Works from the [demo board](data/demo_board.json). Keep the title, tasks and Berlin location. Change only the final sentence. The table shows the written rules alone, without AI.

| Final sentence | Match | Fit | Win | Result |
| --- | ---: | ---: | ---: | --- |
| “German is a plus.” | 87 | 88 | 49 · High | Strong |
| No language statement | 87 | 88 | 49 · High | Strong |
| “A master's degree in chemistry is required.” | 87 | 55 | 20 · Low | Check |
| “Fluent German is required.” | 30 | 39 | 15 · Low | Excluded |
| “Relocation to Munich is mandatory.” | 20 | 39 | 15 · Low | Excluded |

| Score | The question it answers | Good to know |
| --- | --- | --- |
| **Match** | Does the posting describe my kind of work? | Counts the title, the topics and the tasks |
| **Fit** | What does my profile prove? | Compares must-haves such as degrees, years and tools with your CV facts. One missing must-have caps Fit at 55. When a usable [AI reading](docs/daily_search.md#the-ai-reading) exists, Fit normally averages it with the rules score before applying caps. |
| **Win** | How strong is my position? | Starts from Fit and drops for open points and recent rejections by the same employer. It is **not** a chance of getting hired. |

**Strong** needs a complete posting, Berlin-compatible work, no mandatory German, at least one must-have the app could compare and at least 60 Match, 65 Fit and 15 Win. [Read all scoring rules](docs/daily_search.md#eligibility).

## 4. Write for the job

Cedar Works wants fewer repeat customer contacts, so the letter uses Sam's refund project, which cut them by 18%. The posting also requires Power BI. Sam's profile doesn't document it, and the app flags the gap.

![The Cedar Works cover letter connects Sam's refund project to a proposed first step. Document readiness is 84 out of 100 and flags Power BI.](screenshots/04_cover_letter.png)

- **CV:** up to three highlights from your career history and projects, on two pages.
- **Cover letter:** relevant examples and what you could do first in the role. The letter fits one page.
- **After the AI reading:** the highlights and the letter answer the must-haves of the posting by name. This uses the stored reading, so it costs nothing. A gap is listed for you and never written into the text.
- **Document readiness:** an editing aid for skill coverage, evidence and repeated wording. It does not predict an employer's own system.

[How drafts choose evidence](docs/application_drafts.md).

<details>
<summary><strong>See the CV editor</strong></summary>

![Earlier editor showing a saved four-highlight CV for Cedar Works.](screenshots/05_cv_editor.png)

</details>

### Private portfolio chat and optional AI drafting

**Private portfolio chat** works without an API key. Ask for examples, review each passage and its source, then choose a highlight or insert it in the letter. You can lock individual highlights and undo the last change. Questions and matching run in the browser.

Import a prepared master once under **Your data → Private CV and case studies**. New and rebuilt CVs use the 2027 two-page layout with three highlights, including when you choose AI drafting. Older drafts keep their saved text. When the three highlights leave out a must-have of the posting, **Better matches for this posting** can offer an example from your profile that answers it. One tap swaps it in, and Undo brings your text back. [Setup, data boundaries and rollback](docs/application_drafts.md#the-assistant)

The separate OpenAI actions are optional.

- **Create cover letter only** sends the posting and three to five matching examples. Any correction uses the generated letter and checks. The CV stays unchanged.
- **Create CV and letter** and **Improve ATS match** use the posting, CV text, draft and relevant profile evidence. The [writing rules](backend/assistant_prompt.md) limit changes and require source IDs.
- The app tests the PDFs and allows one correction round. Check every claim before using a document.

A language model can invent facts, so the app checks every reply:

| Risk | What the app does |
| --- | --- |
| Invented figure, tool or name | Asks the assistant once for a correction and lists what is left. A number without evidence also blocks the PDF. |
| Misspelled employer | Compares the company name with the posting and asks once for a correction |
| Wording only this app knows | Finds "my evidence" and asks once for a direct sentence, such as "I have not worked with SAP" |
| Internal project name | Finds project titles from the evidence and asks once to describe the project instead |
| Wrong length | Counts the words of a new CV and letter and asks once for a correction |
| Claim without proof | Shows the evidence below each highlight |
| Keywords without experience | Names them as gaps, and warns if one appears in the text |
| Changed layout | Accepts only the same skill lines with the same labels, and tests the real PDF for two pages |
| Personal data | Masks the profile owner’s full name, email addresses, links and some phone formats. Other identifying details can remain. |

The ATS match is the app's own keyword check. Every employer's system has its own rules, and the app does not know them.

AI charges depend on the model, amount of text and retries. The app [pauses new requests](docs/setup_guide.md#the-monthly-limit-and-the-switch) once its estimate reaches USD 5 in a month by default. A request can take it above that amount. Check your provider bill and use **Your data** to switch AI off at any time.

#### What the first real test changed

On 24 December the assistant wrote several versions for one real posting. Each round showed something the tests with sample replies had missed.

| Found with the real model | What changed |
| --- | --- |
| The letter misspelled the employer by one letter | The app compares the name with the posting |
| The letter said "my evidence does not show" | The app finds it and asks for a direct sentence |
| **Improve ATS match** reworded a CV that had no term left to add | The button now answers by itself, names the gaps and sends nothing |
| The text named an internal project | The app finds the name and asks for a description |
| The model corrected the CV and forgot the letter | Every correction names its document |
| One highlight started with a small letter | The app sets the capital letter |
| One summary spread the years at one employer over two | A new writing rule. **No check can see this**, so read every text before you send it. |

One posting is not a measurement. Five real applications come next, with minutes and wrong facts noted.

## 5. Follow up and learn

**Portfolio** helps you choose examples for a letter or an interview. It has two tabs.

- **GitHub** shows nine projects with screenshots, process maps and links to the repositories.
- **Career projects** shows the cases from your work. Their pictures and details come from one private file that you add under **Your data**. This repository does not contain it.

**Saved roles**, **Applications** and **Follow-ups** can be sorted by date, score, employer or next review and filtered by category, stage and score. Each filter says how many roles it would show.

Set the stage to **Applied**. **Follow-ups** brings the role back after seven days. **Change several** gives many roles the same review date, stage, furthest stage or note in one step, and **Undo** takes the change back. In **Follow-ups** every role is ticked at first, and you untick the ones that stay as they are. In **Applications** you tick the roles yourself, and your ticks stay while you search. **Analysis** compares volume, scores and outcomes by period and employer.

The **Caseworker report** opens with a message for the job centre, German first and English below: applications per month, current status, interviews by stage and role areas. The app counts every number. With an OpenAI key, a short note about courses or job fairs becomes a paragraph in both languages. I change what I like, copy the message and send it myself. Scores and employer names stay out.

Below the message is the full list, as a PDF or a CSV with the date, employer, title and status of each application. Scores, notes and interview history stay out of these files.

<details>
<summary><strong>See eight weeks of applications</strong></summary>

![Analysis of a larger fictional board with 48 applications, weekly totals, average scores and a breakdown by current status.](screenshots/06_analysis.png)

</details>

## 6. Run it

To look around, [open the demo](https://ayhandemir7-lssbb.github.io/CareerDesk/demo/). It needs no installation.

To run the real app, you need Git and Python 3.11 or 3.12 on macOS or Linux. PDFs need Arial on macOS or Liberation Sans on Linux (`fonts-liberation2` on Debian). Reading screenshots also needs Tesseract with English and German.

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

1. Sign in with the login you just created.
2. Choose `data/demo_board.json` and click **Open workspace**.
3. Open **Today → View role → Prepare application**.
4. Compare Cedar Works with Finch Assembly under **Saved roles**. The same profile now leads with a different example.

Never submit the sample documents. Their jobs and achievements are invented. No API key and no email connection are needed. Optional AI features require an OpenAI API key. Stepstone search uses a separate Firecrawl key.

**For your own search,** follow [Start your own board](docs/setup_guide.md#start-your-own-board). The ranking and PDF checks reflect my own search, so also read [how to change them](docs/setup_guide.md#change-the-search-and-scoring).

### Personal setup and running costs

Career Desk currently serves one applicant. The proposed paid service is a **one-time setup for one person**, with no monthly subscription to me. I would adapt the search area, languages, role preferences, scoring rules, CV evidence, portfolio and PDF checks. Replacing the CV alone leaves some of my Berlin search rules in place.

The buyer would control a fresh installation and enter their own credentials. We would test search, backup, restore and both PDFs together. After a walkthrough and one correction round, I would remove my access. The buyer would handle routine maintenance and pay providers directly.

| Option | What works | Illustrative monthly bill |
| --- | --- | ---: |
| Local, without AI | Search, rule-based scores, template drafts, private portfolio chat, tracking and PDF export. The computer must be running for scheduled searches. | €0 for hosting and AI |
| Hosted, without AI | The same features, with scheduled searches on the server | €8 for hosting |
| Hosted, with AI | Adds background readings, assisted drafting and duplicate review using the buyer’s own OpenAI API key | €8 for hosting plus €2 for light AI use |

These are planning estimates. AI is billed by usage. Optional search services cost extra. Allow another 30 minutes per month for backups, updates and checking failed job feeds. At €20 per hour, that adds €10 in time.

**Would the setup pay for itself?** At an illustrative €399 setup fee, 20 applications a month and 15 minutes saved per application, the buyer saves five hours a month. At €20 per hour, that leaves €80 in monthly value after hosted AI costs and upkeep. Breaking even takes about five active months. A three-month search falls €159 short. The [ROI and risk assessment](strategy/roi_risk_assessment.md) gives the assumptions, other scenarios and seller costs. No paid pilot has measured these savings yet.

## 7. Data and privacy

- **Your board** (CV, applications, notes, drafts) stays in your own data folder. On Render, that is a private disk in Frankfurt.
- **Search, scores and first drafts** run in the app. When available, AI readings inform Fit, Win and draft content.
- **Background AI** can send eligible postings and CV facts to OpenAI without a chat request. A change to the facts can trigger a new [AI reading](docs/daily_search.md#the-ai-reading). Turn AI off under **Your data** to stop new requests.
- **On-demand AI** can send posting text, CV extracts, matching evidence, draft text and correction instructions. Private chat questions and case-study files stay out of those requests. The duplicate check uses job metadata and short excerpts. Add posting can send pasted text, extracted image text or unstructured page text. The caseworker feature sends the note you write for it.
- **Filtering has limits.** The app masks the owner’s full name, email addresses, web links and some phone formats. Other names and distinctive work histories can still identify people. Remove unnecessary details. OpenAI does [not train on API data by default](https://developers.openai.com/api/docs/guides/your-data). Standard abuse monitoring logs may persist for up to 30 days.
- **Search requests** go to the job sites in section 2. A link that you add is opened by the server.
- **The optional morning email** goes to your own Google account. The sender cannot read your inbox. The separate optional [alert reader](docs/daily_search.md#optional-job-alerts) reads recent messages from a dedicated mailbox.
- **Backups** are readable files that include Trash. Encrypt them and keep them out of GitHub. Purging a role leaves its separate AI reading in storage.
- **Pictures of your career projects** are in a second private file on the same disk. No draft and no model uses them.
- **Your private CV and case studies** are in a third private file on the same disk, outside the board backup. Case studies are not part of a request to a model. The CV text can be, when you press **Create CV and letter** or **Improve ATS match**.
- **The demo page** holds invented data only and has no connection to my board. What you do there stays in your browser until you close the page. GitHub hosts it and [records the IP addresses of visitors](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) for security.

### Risk and privacy assessments

| Assessment | Finding for this release | Before a paid handover |
| --- | --- | --- |
| [EU AI Act](compliance/eu_ai_act_compliance.md) | The app ranks vacancies for an applicant. This intended use falls outside the high-risk recruitment category. | Verify provider responsibilities, the first AI notice and machine-readable marking for generated text through PDF export. |
| [GDPR](compliance/gdpr_documentation.md) | Moderate privacy risk for one user with AI enabled. Some CV details can identify a person after filtering. | Resolve whether AI scoring needs a data protection impact assessment. Check provider terms, transfers and deletion across copies. |
| [ROI and risk register](strategy/roi_risk_assessment.md) | Moderate operational risk in private use. Risk is high for a first sale while the handover is untested. | Test an isolated installation, record actual hours and costs, and plan how to deliver necessary security updates. |

These are project assessments. They do not certify legal compliance. Reassess before adding employer access or ranking applicants for someone else.

## 8. Repository map

```text
CareerDesk/
├── app.py, site_icons.py     the server, the login and the icons
├── backend/                  search, screening, scoring, PDFs, email, assistant
├── frontend/                 screens, drafting and the portfolio gallery
├── tests/                    Python and interface tests
├── data/                     the invented board and the prepared answers of the demo
├── screenshots/              the numbered images on this page
├── demo/                     the demo page, the video, subtitles, audio and script
├── docs/                     setup, daily search and drafting guides
│   └── visuals/              product history, workflow, decisions and roadmap
├── strategy/                 product roadmap, one-time setup, ROI scenarios and risks
├── compliance/               EU AI Act and GDPR assessments
├── decisions/                the decision log
├── brand/                    the compass logo
├── board.md                  open and finished cards
├── AGENTS.md, CLAUDE.md      rules for AI coding tools
├── Dockerfile, render.yaml   the hosted version on Render
└── Start_Career_Desk.command the macOS launcher
```

## 9. Limits and next steps

- **One user, one city.** The rules fit senior operations and transformation roles in Berlin.
- **Rules can misread unusual wording.** Read the original posting before you apply.
- **Job sources can change or fail** without notice. Some sites do not let the app read an ad.
- **LinkedIn is not part of the daily search.** The app gives you a link to search there.
- **Scores are unproven.** Win stays a level, not a number, until ten interviews are recorded.
- **The assistant can be wrong.** The checks find new figures, tools and names, a misspelled employer and internal project names. They cannot see an exaggerated sentence or two true facts joined the wrong way. Read every text before you send it.
- **Still open:** test the assistant on five real applications, measure setup hours, actual charges and time saved, and review the AI and privacy actions before any paid handover. The [board](board.md) has the cards.

[Back to the index](#quick-index) · [Visual guide](docs/visuals/README.md) · [Product roadmap](strategy/product_roadmap.md)
