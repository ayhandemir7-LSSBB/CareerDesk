# Decision log

D1 to D12 were collected on 23 December 2026 from the commit messages, pull requests and guides. The others were added with their pull request, only D59 for #40 followed on 31 December.

**On this page:** [Decisions](#decisions) · [Approvals](#approvals)

## Decisions

| # | Date | Decision |
| --- | --- | --- |
| D1 | 17 Dec 2026 | Every server needs a login. The local account is separate from portable backups. (`c1a668d`) |
| D2 | 17 Dec 2026 | The daily summary goes to a private Google account. The connection only sends. (`2a39996`) |
| D3 | 19 Dec 2026 | Existing roles get new scores without rewriting their history. Deleted applications can be restored. (`e3602ec`) |
| D4 | 20 Dec 2026 | Drafts use only supported achievements. Tags and category names do not count as evidence. (`122b14b`) |
| D5 | 20 Dec 2026 | Incomplete postings show provisional scores, marked with ≈. (`087e503`) |
| D6 | 22 Dec 2026 | The usage video is a direct download, because GitHub does not play videos stored in a repository. The application log is blurred, because the repository is public. (#6) |
| D7 | 23 Dec 2026 | Arbeitsagentur is free and on by default. Stepstone runs through Firecrawl and stays off until a key is set. (#7) |
| D8 | 23 Dec 2026 | Fit compares what a posting requires with what the profile proves. One missing must-have keeps a role out of the recommendations. (#10) |
| D9 | 23 Dec 2026 | Berlin, the working language and a full posting are entry conditions. They no longer earn points. (#10) |
| D10 | 23 Dec 2026 | Win appears as low, medium or high until ten interviews are recorded. (#10) |
| D11 | 23 Dec 2026 | GitHub runs all tests on every push and pull request. (#10) |
| D12 | 23 Dec 2026 | The folder structure and file names follow the Spreekorb repository. (#14) |
| D13 | 24 Dec 2026 | An optional language model (OpenAI GPT-6 Luna) writes and changes the CV and letter in one chat. The written rules stay the default. Without a key nothing changes. (#16) |
| D14 | 24 Dec 2026 | The model only suggests. Code checks figures, tools and names against the evidence, and a person keeps, saves and sends. (#16) |
| D15 | 24 Dec 2026 | Name, email addresses, phone numbers and links are removed before anything goes to OpenAI. Notes and backups are never sent. (#16) |
| D16 | 24 Dec 2026 | A better ATS match may change words but not the structure or the layout. Terms without evidence are named as gaps and not added. (#16) |
| D17 | 24 Dec 2026 | The CV and letter format is a readable file, `backend/assistant_prompt.md`. It comes from Ayhan's application materials. The real documents stay out of this repository. (#16) |
| D18 | 24 Dec 2026 | Check duplicates runs the written rules first and asks the model about the rest. It only marks. Applications cannot be removed there. (#16) |
| D19 | 24 Dec 2026 | The chat sits below the tabs CV, Cover letter and Outreach, not in its own section. Each finished document offers its own PDF. (#17) |
| D20 | 24 Dec 2026 | The CV and letter PDFs are always black and white. (#17) |
| D21 | 24 Dec 2026 | The first tests with the real model showed short labels and, once, a missing letter. Create now requires both documents, and the app asks once for a correction. (#17) |
| D22 | 24 Dec 2026 | The first test with a real posting showed a misspelled employer, "my evidence" in the letter, and a CV that was reworded although no proven term was missing. The app now finds the first two. The ATS button asks the model only if there is a proven term to add. (#18) |
| D23 | 24 Dec 2026 | The model kept an internal project name although the format file forbids it, because the evidence uses it. The app now finds such names in the text that the assistant changed. The applicant can still ask for a name. (#19) |
| D24 | 24 Dec 2026 | In the live test the model corrected the name in the CV but not in the letter, because the request did not name the document. Each point now names it. A name from a comment is listed but not corrected. (#20) |
| D25 | 25 Dec 2026 | The Portfolio has two tabs, GitHub and Career projects. The GitHub tab already held every Ironhack project, so the Ironhack tab is gone. The two n8n side projects are no longer shown. (#23) |
| D26 | 25 Dec 2026 | Pictures, internal names and figures of career projects stay in one private file on the server, because this repository is public. Drafts and the assistant never read this file. (#23) |
| D27 | 25 Dec 2026 | The title filter stays. Without it, a test with 17,350 postings brought 1,627 more postings and about one useful role. Only exact titles were added, for example Deployment Strategist and Customer Excellence Manager. (#24) |
| D28 | 25 Dec 2026 | A required German level up to B2 goes to Check instead of Excluded. Postings in German that state no level can stay Strong, but come after the others. (#24) |
| D29 | 25 Dec 2026 | Eight Stepstone words take turns, three per working day, so the cost stays the same. Lean Management and Continuous Improvement were tested and left out, because they mostly brought construction jobs and repeats. (#24) Since D54 five words per working day. |
| D30 | 25 Dec 2026 | Add posting opens any public job page, not only registered sites, because almost every application link failed. The app checks each address and redirect, follows robots.txt and has a size limit. Labelled data comes first, and the assistant reads only what is left. Firecrawl and a browser button were the other options. The daily search still asks registered sites only. (#25) |
| D31 | 25 Dec 2026 | The link import stays as it is. On the live app, 31 of 34 tested sites filled the form. Pasting the text is good enough for the rest, so there is no browser button. No new features are planned. (#26) |
| D32 | 25 Dec 2026 | The standard OpenAI service, without processing in Europe, is acceptable for Ayhan's own CV. This is his choice for his own data. The questions in the GDPR file stay open. (#27) |
| D33 | 26 Dec 2026 | The public demo is one page on GitHub Pages, like the demo of the Net Worth Tracker. It opens the real files from `frontend/`, and the real app prepares the answers. Scoring in the browser with Python (Pyodide) and a second copy on Render were the other options. (#28) |
| D34 | 26 Dec 2026 | The demo holds invented data only. Its PDFs belong to the invented applicant and sit in one data file. The private file with career projects stays out. So does El Oído Plus, because its repository is private. (#28) |
| D35 | 27 Dec 2026 | The caseworker report opens with a message instead of the log, because the job centre needs a summary. The app counts and writes everything except one paragraph, so no number comes from the model. One prompt for the whole text was the other option. Interviews now leave the private workspace, but only as a count for each stage. Scores, employer names and reasons for rejection stay out. (#31) |
| D36 | 27 Dec 2026 | Fit compares all nine tools: SQL, Python, Power BI, Tableau, Celonis, Signavio, SAP, Excel and n8n. A tool that the CV does not name is a point to check and never caps Fit, because a CV often leaves out Excel. Only advanced SQL still counts as missing. Must-haves that the rules cannot compare are listed on the role. A posting in which nothing could be compared reaches Check at best. (#32) |
| D37 | 27 Dec 2026 | The search and the scores improve in small cards. The assistant will read the must-haves of each new ad in the background first, and the code keeps the scoring. Later only knock-out must-haves will cap Fit. Director roles are no goal, but one that matches well may appear. (#32) |
| D38 | 27 Dec 2026 | Every change of the scores is measured with real roles that carry a label. Strong means that the CV backs every must-have, a long shot misses at least one, and unclear roles stay out. Roles that helped to tune the rules look better than new ones, so the set keeps growing. The postings and labels stay private. (#33) |
| D39 | 27 Dec 2026 | No duplicate check every morning. The daily search already leaves out saved roles, and the button in Saved roles finds the rest. (#33) |
| D40 | 27 Dec 2026 | The golden set of 56 roles missed all three targets, mostly because the rules misread a sentence. 14 small fixes follow, with fixed rules and not with a model, for example for a remark in brackets that hid the must-have before it, "You have led", any one of several industries, German words for technical work, customer success and legal work, ages, anniversaries and German courses as a benefit. A level of German that the CV names is met. A course without dates adds no years to the facts. Strong roles still recommended rose from 19 to 23 of 25, long shots that pass fell from 7 to 3 of 31, and Fit has the right order in 93% instead of 81% of the pairs. The fixes were found with these roles, so new roles are the real test. (#34) |
| D41 | 27 Dec 2026 | AI may cost 5 US dollars a month. The app counts every request at the list price, switches to its version without AI at the limit and back on the first day of the next month. One button under Your data switches AI off and on at any time. It cannot lift the limit. The daily search, the scores, the email and the PDFs never need a model. (#35) |
| D42 | 27 Dec 2026 | The assistant reads each complete posting once, in the background, and names the line of the profile that proves a must-have. A quote that is not in the posting does not count. The readings stay in a file of their own and change no score until they are compared with the golden set and with new roles. (#35) |
| D43 | 27 Dec 2026 | The skill lines of the CV can be changed under Your data → Skills in your CV. The rest of the career profile stays protected. A line with "Tools" in its name stays in every CV, because lines of matching projects can take the place of the others. (#36) |
| D44 | 27 Dec 2026 | One verdict for each line of a posting. The first 150 readings cut a bullet into pieces such as "adoption" or "coaching", and every piece weighed the same. Used alone, they ranked the golden set worse than the written rules, 77% instead of 93%. Now the app cuts the posting, a bullet stays whole and its main requirement decides. Experience and degrees count double, soft skills and working conditions do not count. (#37) |
| D45 | 27 Dec 2026 | While AI is on, half of Fit comes from the AI reading. It goes live before the test on new roles, because Ayhan wants to test and adjust it in use. With the first readings, merged to lines, 23 of 25 strong roles stay recommended as before, 1 instead of 3 of 31 long shots pass, and Fit has the right order in 99% instead of 93% of the pairs. The mix was chosen on these roles, so new roles are the real test. Match stays with the rules, because the five planned questions were answered with yes for almost every posting. Switching AI off brings the scores of the written rules back. (#37) |
| D46 | 27 Dec 2026 | The half of the AI loses 5 points instead of 10, and a missing degree caps Fit at 55 also when the model lists it as an ordinary must-have. The real readings of the evening showed two strong roles one and two points below the line and a role that needs a master's degree above it. Now 24 of 25 strong roles are recommended instead of 22, 3 of 31 long shots pass as before, and Fit has the right order in 98% of the pairs. The reading alone reaches 94%, the pieces of the afternoon had 85%. From here on, new roles decide, not more tuning on the same ones. (#38) |
| D47 | 27 Dec 2026 | The daily search covers 143 employers instead of 118. An employer is added only if one of the existing connectors can read its public feed. Three more were left out, because the `robots.txt` of their Workday site keeps robots away, and one old entry was removed, because its job page no longer exists. The Workday connector now reads all pages instead of two, waits when the site answers "too many requests" and finds the main city of a job with several places. (#39) |
| D48 | 27 Dec 2026 | The lists of roles can be sorted and filtered by category, stage and score. The filter by stage replaces the row of stage buttons. The categories are the five role areas of the Analysis, and the usual order of each list stays the default. (#39) |
| D49 | 27 Dec 2026 | The highlights and the letter are built around the must-haves of the AI reading. The results are already stored, so this needs no new request. The AI proposes and the code checks: a must-have becomes the label of a highlight only if the example contains its topics and tools, one without proof is never mentioned, and figures of the posting stay out of the letter. The draft keeps the list, so a later reading never changes it. Without a reading the drafts stay word for word as before. (#39) |
| D50 | 27 Dec 2026 | Ignore standalone B2B, B2C, B2B2C, B2G, C2C, C2B and D2C when checking figures in drafts and evidence. Keep checking standalone 2B and currency amounts. (#41) |
| D51 | 27 Dec 2026 | Place Refresh beside Your data. Swipe right on touchscreens to use the current Back button. Preserve the existing unsaved edit checks and leave form controls and horizontal scrolling alone. (#42) |
| D52 | 27 Dec 2026 | Assess release ecdc821 for private use and a proposed one-time personalised installation. The buyer controls the workspace, pays ongoing costs and can opt into AI using their own key. Prices, retention periods and ROI are illustrative. No live settings changed. (#43) |
| D53 | 28 Dec 2026 | Publish [four static visuals](../docs/visuals/README.md) and a [proposed roadmap](../strategy/product_roadmap.md). Align six customer steps with their tool columns. Show four decisions on the overview and all eight on the separate map. Keep measured results distinct from future targets. (#44) |
| D54 | 28 Dec 2026 | Search five of the eight Stepstone words per working day instead of three, so each word runs every one or two working days. Full ads stay at three a day. All eight words every day would need a paid Firecrawl plan. (#45) |
| D55 | 30 Dec 2026 | MEM-01 (#46). Keep four source workers and all sources. Bound pending work, cache buffers and session retention. [Measurements and trade-offs](../docs/memory_reliability.md). |
| D56 | 30 Dec 2026 | CX-01 (#47). Extend [discovery](../docs/daily_search.md#senior-service-and-applied-ai-roles) across 14 employers and three boards. Keep prior matches, scoring and the Director stretch rule. Check scope for new CX and process roles and allow applied AI across relevant professional levels. Release HTML descendants when each page closes. Keep batching and concurrency unchanged. |
| D57 | 31 Dec 2026 | DRAFT-02 (#48). Retire outreach and preserve historical drafts. Use the private 2027 master with three highlights. Keep portfolio chat in the browser. Limit letter-only AI to three to five relevant examples. Keep search and scoring independent. [Data flow and rollback](../docs/application_drafts.md#the-assistant) |
| D58 | 31 Dec 2026 | LOGIN-01 (#49). Use the Spree Panorama illustration beside the sign-in form on wide screens and above it on phones. Keep the existing Gradio controls and authentication. Bundle the artwork and styles with the app. Since #50 the page fits one phone screen, without dark side margins. |
| D59 | 27 Dec 2026 | Compare employer names without spaces, regions and time stamps, so a known role does not come back as new and a rejection counts for every spelling. A remark in brackets that another language is optional says nothing about German. The assistant never writes about a gap in something the posting only calls ideal. The code holds no employer name from the private board, because this repository is public. (#40) |
| D60 | 31 Dec 2026 | DRAFT-03 (#52). The three highlights of the imported CV stay as the start. Below them the app offers examples that answer a must-have they do not, and one tap swaps one in. The app never swaps by itself. It uses the stored reading and the examples of the profile, so there is no new request. A fixed highlight answers a must-have if it tells the same example, by the rule that already connects a CV line with a project. The note about changed wording comes only after an edit. Drafts without an imported CV, the scores and the search stay as they are. |

## Approvals

Nothing goes live without a yes from Ayhan. With a pull request he also approves the decisions that name it.

| Date | Pull request | What he approved | What he chose or asked for |
| --- | --- | --- | --- |
| 22 and 23 Dec 2026 | #1 to #13 | Merged from his GitHub account. The approval was not written down. | |
| 23 Dec 2026 | #14 | Merge and deploy | The same structure as the Spreekorb repository, the README as the most important file |
| 23 Dec 2026 | #15 | Merge and deploy | Current pictures in the gallery, all job feeds named |
| 24 Dec 2026 | #16 | Merge and deploy | One chat for the CV and the letter, a button that finds duplicates, a better ATS match without a new layout, the format from his application materials |
| 24 Dec 2026 | #17 | Merge and deploy | The chat below the document tabs, one PDF for each document, always black and white |
| 24 Dec 2026 | #18 | He merged it himself and approved the deploy in the evening | |
| 24 Dec 2026 | #19, #20, #21 | Merge and deploy | Fix what the live tests showed |
| 24 Dec 2026 | #22 | Merge. Texts only, no deploy. | |
| 25 Dec 2026 | #23 | Merge and deploy | Pictures in one private file, a mix of two proposed designs, plain titles, no Ironhack tab |
| 25 Dec 2026 | #24 | Merge and deploy | AI deployment titles, German ads that state no level can stay Strong, below the English ads. Stepstone words are tested first and then take turns. |
| 25 Dec 2026 | #25 | Merge and deploy | The app reads the page itself, instead of Firecrawl or a browser button |
| 25 Dec 2026 | #26 | Merge and deploy | The link import is good enough, no browser button |
| 25 Dec 2026 | #27 | Merge and deploy | OpenAI without processing in Europe is acceptable for his own CV |
| 26 Dec 2026 | #28 | Merge, publish and deploy, after a preview | A demo like the one of the Net Worth Tracker (option 1 of 3). The README had to show readers how to use it first. |
| 26 Dec 2026 | #29 | Fix both display faults, then merge, publish and deploy | Both were found while building the demo: the side menu and the save bar scrolled away, and one process map line was missing. |
| 26 Dec 2026 | #30 | Make the field text 16 px on phones, then merge and deploy | On Ayhan's iPhone the page stayed enlarged after the sign-in. An iPhone enlarges the page around a field with smaller text. Zooming by hand stays possible, because some readers need it. |
| 27 Dec 2026 | #31 | Merge and deploy, after a preview | The app counts and the assistant writes one paragraph from a note (option B of 3). No reasons for rejection. In the message: interviews by stage, applications per month and role areas, as bullets with one sentence for each part. It stands at the top of the report, can be changed before copying, and the note is remembered. |
| 27 Dec 2026 | #32 | Merge and deploy, after a report | The improvement plan, one card at a time with a report before each yes. He checked the 22 labels for the golden set. Director roles may appear when they match well. |
| 27 Dec 2026 | #33 | Merge, no deploy needed | The duplicate check in Saved roles is enough. The rest of the plan goes on, one report and one yes at a time. |
| 27 Dec 2026 | #34 | Merge, publish and deploy | All fixes without the daily duplicate check. What works today must keep working. |
| 27 Dec 2026 | #35 | Merge and deploy, before it was built | The reading runs in the background and AI stops at 5 US dollars a month. At the limit the app switches to its version without AI, with one button, so that it keeps doing the daily tasks. |
| 27 Dec 2026 | #36 | Merge and deploy, then add a line for tools to the CV | Tools that he uses belong in the CV. The next step of the plan (SCORE-01) waits for his separate yes. |
| 27 Dec 2026 | #37 | Merge and deploy, after a report | One verdict for a bullet instead of pieces was his idea. The new score goes live at once, for all postings, and is adjusted with the results. |
| 27 Dec 2026 | #38 | Merge and deploy, after a report with the real results | The new score stays live until 17 January and is tested on new roles. |
| 27 Dec 2026 | #39 | Merge and deploy, given with the list of tasks | Four tasks in one merge and one deploy: more employers, sort and filter for the lists, CV highlights and a letter that use the AI results without extra cost, and a README section that shows the improvements with numbers. |
| 27 Dec 2026 | #40 | Merge and deploy, after a report. He merged it himself. | Three corrections after the first search with 143 employers. |
| 27 Dec 2026 | #41 | Implement, merge and deploy | Fix the false 2B warning on PDF export while preserving evidence checks. |
| 27 Dec 2026 | #42 | Merge and deploy after tests pass | Refresh and touch navigation on long screens. |
| 27 Dec 2026 | #43 | Merge documentation after checks | Complete the three assessments for personal use and paid handover. No compliance certification, product changes or deployment. |
| 28 Dec 2026 | #44 | Commit, push, merge and deploy | Add the illustrated product history, current workflow, decision map and future roadmap to the repository with a linked index. No application behaviour changes. |
| 28 Dec 2026 | #45 | Merge and deploy | Five Stepstone words a day (option B of 3). New ads should show up sooner without a paid Firecrawl plan. |
| 30 Dec 2026 | #46 | Merge and deploy after final checks | P0 and P1 only. Keep the existing instance and all search sources. Verify seven consecutive production searches before closing the incident. |
| 30 Dec 2026 | #47 | Merge and deploy after final review | Approve the 17-source expansion and immediate HTML cleanup. [Offline comparisons](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/47) preserved all 207 results across seven refreshes. Production memory validation remains open under MEM-01. |
| 31 Dec 2026 | #48 | Merge, publish and deploy | Approve browser-based portfolio chat, the private 2027 master with three highlights, letter-only generation and removal of outreach. Keep the private import outside GitHub. |
| 31 Dec 2026 | #49 | Merge and deploy | Ayhan approved option 1, Spree Panorama, after reviewing the sign-in preview. |
| 31 Dec 2026 | #50 | He merged and deployed it himself | The phone view of the new sign-in page: one screen, no dark side margins. |
| 31 Dec 2026 | #51 | Merge and deploy, after his review | Board, decision log, README and GDPR file in one pull request. Documents only. |
