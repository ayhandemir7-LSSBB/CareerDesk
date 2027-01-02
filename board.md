# Board: Career Desk

Status: To do > In progress > Review > Approved > Done. Only Ayhan sets Approved and Done.

**2 January 2027:** every pull request up to #64 is merged. #56, declined on 1 January, is merged after a second memory crash. It is the only one after #54 that changes the live app, the others change only tests and agent rules. Everyone can try the [demo](README.md#try-the-demo). Three sprints now improve the search and the scores, one card at a time. Each card ends with a report and Ayhan's yes. The three assessments cover private use and a proposed paid handover. Follow-up actions remain open.

[Visual guide](docs/visuals/README.md) · [Proposed roadmap](strategy/product_roadmap.md) · [Decision log](decisions/decision_log.md)

## Open

| ID | Card | Where | Status | Next step |
| --- | --- | --- | --- | --- |
| MEM-01 validation | Verify daily searches after #56 | [Both incidents and rollback](docs/memory_reliability.md#second-incident-2-january-2027) | In progress | The check after #46 failed on 2 January. Check seven consecutive mornings again from 3 January. The first real test is the second morning without a deploy. |
| EVAL-02 | Test the new Fit on new roles | [docs/daily_search.md](docs/daily_search.md#the-ai-reading) | In progress | Golden set with the new readings first, then the roles that Ayhan saves or dismisses. Keep, adjust or go back on 17 January. |
| AI-03 | Test the assistant with real applications | [docs/application_drafts.md](docs/application_drafts.md#the-assistant) | To do | Write five applications, note minutes, comments and wrong facts, then keep it, limit it or remove the key |
| ROI-02 | Validate one-time delivery economics | [ROI scenarios](strategy/roi_risk_assessment.md) | To do | Check seller hours, update obligations, buyer costs and minutes saved in a controlled pilot before offering a price. |
| AIA-02 | Generated text and provider duties | [EU AI Act assessment](compliance/eu_ai_act_compliance.md) | To do | Confirm the provider role, first-use notice and Article 50 marking through PDF export. Reassess before expanding access. |
| GDPR-02 | GDPR scope and impact assessment | [Privacy actions](compliance/gdpr_documentation.md#resolve-the-scope-of-ai-scoring-first) | To do | Resolve personal-use scope and German list item 11 before AI scoring. Verify processor terms and transfers, approve retention periods and test deletion across copies. |

## Done

Ayhan approved each pull request from #14 on in the chat. #1 to #13 were merged from his GitHub account, and the approval was not written down. The [decision log](decisions/decision_log.md#approvals) says what he chose.

| Merged | Pull request | Card | Decisions | Approved by Ayhan |
| --- | --- | --- | --- | --- |
| 2 Jan 2027 | [#56](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/56) | [Two memory pools](docs/memory_reliability.md#second-incident-2-january-2027), so the server uses freed memory again (MEM-01) | D66 | 2 Jan, merge and deploy |
| 1 Jan 2027 | [#64](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/64) | Test purge: seven useless parts of tests are gone, and the tests no longer wait for a pretended server (TESTS-01) | D65 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#63](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/63) | One fast setup line for new agent sessions (TOOLS-01) | D64 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#62](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/62) | No second wait for the same checks and no fixed sleeps (TOOLS-01) | D64 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#61](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/61) | GitHub installs the PDF font only when it is missing (TOOLS-01) | D64 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#60](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/60) | [One command for all checks](docs/setup_guide.md#run-the-checks), or only the part that changed (TOOLS-01) | D64 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#59](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/59) | The tests install their packages with uv (COMPUTE-01) | D63 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#58](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/58) | Agents read one README section instead of the whole file (COMPUTE-01) | D63 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#57](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/57) | Agents say whether a merge needs a deploy (COMPUTE-01) | D63 | 1 Jan, merge without a deploy |
| 1 Jan 2027 | [#55](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/55) | GitHub tests each commit once (COMPUTE-01) | D63 | 1 Jan, merge without a deploy |
| 31 Dec 2026 | [#54](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/54) | [One change for several roles](README.md#5-follow-up-and-learn) in Applications too, before a review is due (LIST-03) | D62 | 31 Dec, merge and deploy after his review |
| 31 Dec 2026 | [#53](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/53) | [One change for several roles](README.md#5-follow-up-and-learn) in Follow-ups: review date, stage, furthest stage and a note (LIST-02) | D61 | 31 Dec, merge and deploy after his review |
| 31 Dec 2026 | [#52](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/52) | [Better matches for each posting](docs/application_drafts.md#better-matches-for-an-imported-cv) below the three fixed highlights, and the must-have list names them (DRAFT-03) | D60 | 31 Dec, merge and deploy after his review |
| 31 Dec 2026 | [#51](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/51) | Board, decision log, README and GDPR file follow #40 to #50 (DOC-06) | | 31 Dec, merge and deploy after his review |
| 31 Dec 2026 | [#50](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/50) | The sign-in page fits one phone screen, without dark side margins (LOGIN-01) | D58 | 31 Dec, merged and deployed by Ayhan himself |
| 31 Dec 2026 | [#49](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/49) | Spree Panorama on the desktop and mobile sign-in page (LOGIN-01) | D58 | 31 Dec, merge and deploy |
| 31 Dec 2026 | [#48](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/48) | [Private portfolio chat, three-highlight CV and letter-only drafting](docs/application_drafts.md#the-assistant) (DRAFT-02) | D57 | 31 Dec, merge, publish and deploy |
| 30 Dec 2026 | #47 | [Senior service, process and applied AI discovery](docs/daily_search.md#additional-sources) and HTML cleanup (CX-01) | D56 | 30 Dec, merge and deploy after final checks |
| 30 Dec 2026 | #46 | Reduce memory during searches and between sessions (MEM-01 implementation) | D55 | 30 Dec, merge and deploy after final checks |
| 28 Dec 2026 | #45 | Five instead of three Stepstone words per working day (FIND-04) | D54 | 28 Dec, merge and deploy |
| 28 Dec 2026 | #44 | Product history, aligned workflow, decision map, proposed roadmap and README index (DOC-05) | D53 | 28 Dec, commit, merge and deploy |
| 27 Dec 2026 | #43 | EU AI Act (AIA-01), GDPR (GDPR-01) and one-time ROI model with risk register (ROI-01) | D52 | 27 Dec, documentation merge after checks |
| 27 Dec 2026 | #42 | Refresh and swipe right to go back | D51 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #41 | PDF export with B2B and similar terms | D50 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #40 | An employer in another spelling is no longer new, German beside another language is read correctly, and the assistant names no gap in something optional | D59 | 27 Dec, merged by Ayhan himself, then deploy |
| 27 Dec 2026 | #39 | More employers in the daily search (FIND-02), sort and filter in the lists of roles (LIST-01), highlights and letter built around the must-haves of the reading (DRAFT-01), README section with the biggest improvements (DOC-04) | D47 to D49 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #38 | The AI half of Fit is balanced with the real results, and a missing degree always caps Fit (SCORE-01) | D46 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #37 | The AI reads each posting line by line, with one verdict for each bullet. While AI is on, half of Fit comes from this reading, and a role shows one list (SCORE-01) | D44, D45 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #36 | The skill lines of the CV can be changed under Your data, and a line for tools stays in every CV (CV-01) | D43 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #35 | The assistant reads each complete posting once in the background, as a test that changes no score. AI stops at 5 US dollars a month, and one button switches it off and on (READ-01) | D41, D42 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #34 | 14 small fixes for must-haves that the golden set showed as misread (FIX-04) | D40 | 27 Dec, merge, publish and deploy |
| 27 Dec 2026 | #33 | Golden set: 56 labelled roles measure every change of the scores. They stay out of this repository (EVAL-01). The daily duplicate check is dropped (DUP-02) | D38, D39 | 27 Dec, merge |
| 27 Dec 2026 | #32 | Fit compares nine tools, lists the must-haves it could not compare and never calls an ad Strong when nothing was compared (FIX-03) | D36, D37 | 27 Dec, merge and deploy |
| 27 Dec 2026 | #31 | Caseworker report opens with a message for the job centre in German and English (MSG-01) | D35 | 27 Dec, merge and deploy |
| 26 Dec 2026 | #28 | Public demo with the real screens and an invented applicant, and a tour of it in the README (DEMO-01) | D33, D34 | 26 Dec, merge, publish and deploy |
| 26 Dec 2026 | #29 | Side menu and save bar stay in view; the missing process map line is back (FIX-01) | | 26 Dec, merge, publish and deploy |
| 26 Dec 2026 | #30 | Field text of 16 px on phones and tablets, also on the sign-in page, against the iPhone's automatic zoom (FIX-02) | | 26 Dec, merge and deploy |
| 25 Dec 2026 | #27 | Decision: OpenAI without processing in Europe is acceptable for Ayhan's own CV. GDPR-01 stays open. | D32 | 25 Dec, merge and deploy |
| 25 Dec 2026 | #26 | Final README, guides, board and decision log with all approvals (DOC-03) | D31 | 25 Dec, merge and deploy |
| 25 Dec 2026 | #25 | Add posting reads any public job page (LINK-01) | D30 | 25 Dec, merge and deploy |
| 25 Dec 2026 | #24 | More useful roles in the daily search: more search words, exact titles, German levels (FIND-01) | D27 to D29 | 25 Dec, merge and deploy |
| 25 Dec 2026 | #23 | Portfolio with two tabs, nine GitHub projects and pictures for career projects (PORT-01) | D25, D26 | 25 Dec, merge and deploy |
| 24 Dec 2026 | #22 | README shows the state after the first real test (DOC-02) | | 24 Dec, merge |
| 24 Dec 2026 | #21 | Each highlight from the assistant starts with a capital letter (AI-06) | | 24 Dec, merge and deploy |
| 24 Dec 2026 | #20 | Each correction names the document it is about (AI-06) | D24 | 24 Dec, merge and deploy |
| 24 Dec 2026 | #19 | Internal project names are replaced, Create CV and letter stays visible until it was used (AI-06) | D23 | 24 Dec, merge and deploy |
| 24 Dec 2026 | #18 | Findings of the first test with a real posting: misspelled employer, app words in a letter, ATS button without a term to add (AI-05) | D22 | 24 Dec, merged by Ayhan himself, then deploy |
| 24 Dec 2026 | #17 | Chat below the document tabs, separate PDF downloads, outreach message, one round of corrections (AI-04) | D19 to D21 | 24 Dec, merge and deploy |
| 24 Dec 2026 | #16 | Optional assistant for the CV and letter with ATS match (AI-01, AI-02), Check duplicates (DUP-01) | D13 to D18 | 24 Dec, merge and deploy |
| 23 Dec 2026 | #15 | Current Career Desk images in the portfolio gallery, all job feeds in the Find jobs hint | | 23 Dec, merge and deploy |
| 23 Dec 2026 | #14 | Folder structure, README, guides and new screenshots (DOC-01) | D12 | 23 Dec, merge and deploy |
| 23 Dec 2026 | #10 to #13 | Score roles by what they require and what the profile proves | D8 to D11 | Not written down |
| 23 Dec 2026 | #9 | Clearer text for email alerts | | Not written down |
| 23 Dec 2026 | #7, #8 | Arbeitsagentur and optional Stepstone search | D7 | Not written down |
| 22 Dec 2026 | #6 | Usage video in the README | D6 | Not written down |
| 22 Dec 2026 | #5 | GitHub portfolio with eight projects | | Not written down |
| 22 Dec 2026 | #1 to #4 | Compass icons (ICON-01 to ICON-03) | | Not written down |

Work before 22 December 2026 is in the [commit history](https://github.com/ayhandemir7-LSSBB/CareerDesk/commits/main).
