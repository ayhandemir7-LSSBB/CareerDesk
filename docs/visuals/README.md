# Career Desk visual guide

[Main index](../../README.md#quick-index) · [History](#product-history) · [Workflow](#application-workflow) · [Decisions](#decision-map) · [Future roadmap](#future-roadmap)

Each image opens at full resolution. The first three describe [the 27 December 2026 build](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/7b2f2af2c715b28a650218e7c83e3924913bc8a1). The fourth shows proposed work. Only the applicant submits an application.

## Product history

[![A growing series of illustrations follows eight milestones from a tracker to a workspace that checks the applicant’s evidence.](product_history.webp)](product_history.webp)

The illustrations grow with the scope of the product. The numbers below show the actual comparisons.

| Milestone | What changed | Evidence |
| --- | --- | --- |
| 00 · 17 Dec | The first tracker scanned up to eight Greenhouse boards and built local drafts. | [First build](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/fff45f7aa0b0ad5e1a13b5c9d236020db75c1c68/README.md) |
| 01 · 17 Dec | The first daily search monitored 36 employers. Link filling grew from one hiring platform to four. | [Daily search](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/2a399965d4798a18edcfc86b98d52e183e61d00c/README.md) |
| 02 · 20 Dec | The CV editor selected up to four distinct achievements backed by profile evidence. | [Drafting rules](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/122b14b92571951a83fe89d42ac5b057fd84f849/docs/application-drafts.md) |
| 03 · 24 Dec | One optional chat handled both the CV and the letter. Applicants reviewed claims and downloaded separate PDFs. | [Assistant](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/16) · [PDFs](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/17) |
| 04 · 25 Dec | The importer could read 40 of 42 test pages, up from 4. A separate live trial filled 31 of 34 forms. That trial measured completion only. | [Import comparison](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/25) · [Live trial](../daily_search.md#add-a-posting-from-a-link) |
| 05 · 27 Dec | Fourteen changes to the rules improved pair ordering from 81% to 93%. | [Rules](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/34) |
| 06 · 27 Dec | With AI on and a reading available, the final 50/50 Fit blend reached 98% pair ordering. The rules still work independently. | [Scoring comparison](../daily_search.md#the-ai-reading) |
| 07 · 27 Dec | Employer coverage rose from 118 to 143 (+21%). The release also improved drafts, PDF figure checks, refresh and swipe navigation. | [Search and drafts](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/39) · [Decisions D47–D52](../../decisions/decision_log.md#decisions) |

**How to read the ratios.** On the same 56 labelled jobs, 19 of 25 strong roles passed initially and 24 passed with the final blend (76% to 96%). Long shots marked strong fell from 7 to 3 of 31, a 57% relative reduction. For each pair, the ranking test asks whether the strong job scored above the long shot. The improvement from 81% to 98% is 17 percentage points. These jobs also informed tuning. Validation on fresh roles is still open.

In a [separate comparison of 103 draft pairs](../application_drafts.md#built-around-the-must-haves) on 27 December, with four highlights in the CV, they covered 152 of 182 proven requirements instead of 96 (+58%). Letters with at least 75% shared phrasing fell from 64 to 19 (70% fewer). Neither comparison measures interview or hiring rates. [Full improvement table](../../README.md#what-improved-since-the-start)

## Application workflow

[![Six customer steps share columns with the tools responsible for search, scoring, drafting, export, manual submission and follow-up.](application_workflow.webp)](application_workflow.webp)

Start under **Your data**. Read across for the applicant’s six actions or follow a column down to see the tools involved. The diagram shows the hosted defaults. The four diamonds mark decisions that affect the main path. The detailed map below also covers eligibility, incomplete postings, the strong-result threshold and file validation.

[Six steps in text](../../README.md#1-how-it-works) · [Search and scoring](../daily_search.md) · [Drafts and evidence](../application_drafts.md) · [Hosting and storage](../setup_guide.md#storage-and-hosting)

## Decision map

[![Eight decisions with yes and no paths, from checking eligibility to recording an employer’s reply.](decision_map.webp)](decision_map.webp)

| Decision | Yes | No |
| --- | --- | --- |
| 01 · Does the role qualify? | Check the posting. | Verify unclear language or location rules. Skip a firm mismatch. |
| 02 · Is the full posting available? | Review the scores. | Paste the original text and check again. A marked snippet stays incomplete. |
| 03 · Does it qualify as strong? | Review the evidence. | Check the original requirements. A lower score still leaves decision 04 to you. |
| 04 · Is it worth pursuing? | Save it and open the drafts. | Leave it for later or return to the list. |
| 05 · Are the figures supported? | Request each PDF. | Check both drafts. Correct or remove the unsupported figure and retry. |
| 06 · Did both files pass? | Review the layout and apply on the employer’s website. | Correct the content or shorten overflowing text. Return to 05. |
| 07 · Did the employer confirm submission? | Record Applied and the actual date. | Check the portal before retrying to avoid duplicate applications. |
| 08 · Has the employer replied? | Update the stage. | Set another date and review again. |

The strong group needs a full posting, eligibility, one comparable must-have and all three score thresholds. Match must reach 60, Fit 65 and Win 15. Win displays as a level until ten interviews have been recorded. The [daily search guide](../daily_search.md#eligibility) explains the location and language exceptions.

## Future roadmap

[![Five proposed phases for Q1 2027, from fresh scoring tests to a conditional handover.](product_roadmap_q1_2027.webp)](product_roadmap_q1_2027.webp)

The [editable roadmap](../../strategy/product_roadmap.md) includes tests, acceptance criteria and what to do if they fail. The [board](../../board.md#open) is the source for active work. Only the 17 January Fit review has a scheduled decision date. Later dates and the two proposed features are planning assumptions.

[Back to the main index](../../README.md#quick-index)
