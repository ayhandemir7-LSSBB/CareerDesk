# Application drafts

[Home](../README.md) · [Setup guide](setup_guide.md) · [Daily search](daily_search.md)

Choose **Prepare application** on a saved role with the full description. The editor ranks supported achievements from project examples, employment history and profile statements. Without a master import it selects up to three distinct highlights for the two-page CV. Short descriptions and missing evidence trigger review. Project names, category labels and tags alone cannot qualify as achievements. The cover letter uses the strongest examples and proposes first steps related to the role. This first draft is written inside the private application and sends nothing to a job board or a language model.

## Built around the must-haves

The [AI reading](daily_search.md#the-ai-reading) has already named the must-haves of a posting and, for each one, the line of the CV that proves it. The first draft uses these stored results. It sends no new request, so it costs nothing.

| Part | What it takes from the reading |
| --- | --- |
| Highlights | An example that proves a must-have moves up. Its label becomes the must-have in the words of the reading, but only if the example contains the topics and tools of it. The AI proposes, the code checks. |
| Letter | Up to three paragraphs name a must-have and tell the example behind it. One of them can be partly proven, and then the letter says that this is the closest work. One more sentence names up to three must-haves that the rest of the CV proves, such as a degree or the years in an area. |
| First steps | They follow the title first, then the must-haves, then the rest of the posting |
| Gaps | A must-have without proof never gets into the text. **Must-haves of this posting**, above the documents, lists where each one is answered and which ones are not. |

Figures of the posting stay out of the letter, because the app accepts only your own figures there. "5+ years" becomes "several years". The headline, the skill lines and the job history follow the same rules as before.

The draft keeps the names of the must-haves and their examples, so a later reading never changes a saved draft. **Change evidence focus → Rebuild drafts** brings the findings into a draft that was written before the reading. Without a reading, and with AI off, the first draft comes from the written rules alone, word for word as before.

**What it changes.** 103 of my saved roles had a reading on 27 December 2026. I wrote every draft twice, with the rules alone and with the reading:

| | Written rules | With the reading |
| --- | ---: | ---: |
| Proven must-haves that a highlight answers | 96 of 182 | 152 of 182 |
| Must-haves that the letter names, on average | 0 | 2.5 |
| Letters that share 75% or more of their phrasing with another one | 64 | 19 |
| Core terms of the postings that the CV contains | 873 | 873 |

The CV had four highlights then. Since 31 December 2026 it has three. With the reading, that gives 141 of 182, 2.3 must-haves in the letter, 25 similar letters and 866 core terms.

These numbers show that the text follows the posting more closely. They do not show that employers answer more often.

### Better matches for an imported CV

An imported 2027 CV starts with the same three highlights for every posting. Two things connect them with the must-haves:

- **Must-haves of this posting** names the highlight that tells the example behind a must-have. The app compares the content, because the text of an imported highlight has no link to a project.
- **Better matches for this posting**, below the highlights, offers up to three examples from your profile that answer a must-have your highlights do not. One tap puts an example in the place of the highlight that this posting needs least, and **Undo** brings your text back. If a swap costs another answer, the box says so.

The examples are the ones that the app chooses for this posting without an imported CV. The box uses the stored reading, so it needs no AI and sends nothing. There is no box without a reading, or once you have applied. A locked highlight stays, and so does the only highlight with a protected figure.

On the same 103 roles, counted in the same way, the three fixed highlights answer 130 of the 182 proven must-haves. The app offers 41 examples on 37 of these roles. With all of them, it is 161 of 182.

A new draft carries no note about changed wording. The note, and the question before a PDF, only come after an edit.

## The assistant

### Private portfolio chat

Use **Your data → Private CV and case studies** to install a prepared JSON file under 2 MB. The authenticated server checks the owner, fields and two-page PDF before replacing the separate private file on disk. Keep the original file for recovery. A board backup contains saved drafts, including any excerpts in those drafts, but excludes the separate source file.

The file uses format `career-desk-private-v1`. Its `cv` holds four header lines, a summary, three highlights and typed section rows with a page break. Its `studies` contain a title, source and passages per chapter. The profile used for scoring is unchanged. For the 2027 CV, update the import to change the master skills. The original profile skills editor still applies to the original profile.

Open a new draft or explicitly rebuild an older one. Ask for a topic such as “process excellence”, “GitHub automation” or “case studies about service quality”. Follow up with “show the second one”. The browser ranks passages using terms in your request and the posting. It searches the master, case studies, project evidence, career project descriptions and curated GitHub entries. It does not crawl repositories or examine image pixels. Each result names its source. Verify older figures, dates, credentials and any test conditions against the current master.

Lock a highlight to keep it. Apply a single suggestion or fill the unlocked positions. **Use in letter** inserts an example before the closing paragraph. Review the first-person wording and shorten long passages as needed. **Undo local edit** restores the last version. Save or download only after checking the drafts.

Queries and results are local to the editor. Saving drafts and making PDFs sends the chosen text to your own installation. Private edits pause OpenAI document tools, including after reopening a saved draft. Undo the edit or explicitly rebuild to use those tools again. Manually pasted text in a normal draft can be sent when an OpenAI tool is selected.

### Optional OpenAI actions

These controls require a configured key and available budget. Private chat remains available with the switch off.

| Button | What it does |
| --- | --- |
| **Create cover letter only** | Sends the posting and three to five distinct, relevant examples from the standard evidence pool. If fewer than three qualify, the app offers local drafting instead. Only the letter can change. |
| **Create CV and letter** | Writes both documents from the posting and the matching evidence. |
| **Improve ATS match** | Adds missing terms supported by evidence. If the CV already contains them, no request is sent. |
| **Download CV PDF**, **Download letter PDF** | Checks the PDF and saves the drafts. |
| **Undo** | Restores the previous version of that document. |

**Combined generation and ATS checks.** The headline, the summary, the three highlights, the skill lines, and the letter. Job history, education, certificates and awards are fixed. The skill lines must come back in the same number, with the same labels and a similar length. Otherwise the app keeps the old ones. Each highlight gets a capital letter at the start. After every change the app creates the real PDF once to test that the CV still has two pages and the letter one.

**The format** is in [assistant_prompt.md](../backend/assistant_prompt.md), in plain text. Change that file to change how the documents are written. It contains one fictional example and no personal data. The PDFs keep the app's own layout and are always black and white.

**What the app checks in every reply**

1. Each highlight names one to three pieces of evidence. Its source is shown below the text.
2. Figures and tools that the source does not contain are listed. So are names that appear neither in your evidence nor in the posting.
3. The locked figures, the em dash rule and the other export rules apply as before.
4. The app counts the CV keywords before and after the change, not the model.
5. After **Create CV and letter**, the app counts the words of the summary, the highlights and the letter. The limits are in the table "Word counts" of the format file.
6. The employer's name must be written as in the posting. One wrong letter is found, except at the beginning or the end of the name, because every plural would raise a false alarm.
7. "My evidence" is an expression of this app. An employer does not know it, so it must not appear in a document.
8. A project title from your evidence that reads like a name, such as "ReturnsBot", is replaced by a description. It may stay if the posting, a skill line or one of your public projects uses it. If your comment contains the name, the app only lists it. Names inside a longer title are not found. The fixed job history of the CV is never changed, so check the names there yourself.

If something is wrong, the app sends the list back once and the assistant corrects it. What is still wrong after that appears below the reply. A tool or name without evidence stays your decision, because a letter may name it as an honest gap.

The checks compare words. They cannot see an exaggerated sentence or a wrong connection between two true facts. In the first test with a real posting, one summary spread the years at one employer over two employers, and no check noticed it. Only the applicant can confirm the text.

**What is sent.** Combined generation and ATS can use CV text from the current draft, the posting, draft letter, up to 20 matching profile examples, stored must-haves and check results. The server masks the full name and common contact patterns. Identifying information can remain. Letter-only correction uses the first letter, its checks and the same selected evidence. No action includes private chat history or the case-study collection.

**Rollback.** Keep a board backup and the original private import. Revert this PR and redeploy the previous version. The separate knowledge file remains on disk and is ignored by that version. Avoid editing new-format drafts with an older release. Restore the current code and reimport the private file if needed.

## The skill lines of the CV

**Your data → Skills in your CV** shows the skill lines, one line for each group. Change them there and choose **Save skills**. The rest of the career profile stays protected.

| Rule | Reason |
| --- | --- |
| Every line needs a name and a colon, up to 140 characters after it | The name is printed in bold |
| A line with "Tools" in its name stays in every CV | SQL or Excel must not disappear when the lines of matching projects take the place of others |
| The CV must still fit on two pages | The app creates the real PDF before it saves |
| New drafts use the lines, saved drafts keep theirs | An application that you already sent must not change. **Rebuild drafts** takes the new lines over. |

## Private evidence

The existing profile works without an import. **Your data → Project evidence** optionally accepts a private JSON file with a format field of "career-evidence-v1" and a projects array. Each entry has a unique id, a name, a tags array and a claim. A first-person summary and story are optional, each up to 410 characters. A summary containing the protected career total can replace the introductory paragraph. Otherwise the editor keeps the career history and adds relevant positioning. A claim must be a complete statement of 22 to 235 characters. An empty claim keeps the project as a reference. Review the exact sentences, including any numeric context, before approving the import. Import replaces only the supplemental evidence index. A matching ID takes precedence over a built-in portfolio example when its claim passes the checks. The index is included in private backups. Keep both out of version control.

An optional `anchor` names a distinctive phrase in a single experience bullet. Its paired `detail` supplies the longer version for relevant roles. Ambiguous phrases and versions that drop a protected figure leave the original bullet in place. A `skill` line can supply a related group of verified skills. Review every field in the import preview. These alternatives apply within the original employer and role. Drafts retain a copy of the selected sections, so subsequent imports cannot silently rewrite the saved CV.

Reopening a saved draft preserves edits. Choose **Preview updated drafts** on an earlier version to compare before saving. Going back and discarding the preview keeps the original drafts. Choose **Change evidence focus → Rebuild drafts** to opt into the new generator or to refresh a changed posting. Rebuilding replaces the open drafts only after confirmation. Saving or successfully generating a PDF from the editor persists the result. A failed export leaves the previous version intact. A posting change, an edited statement, a missing source or a high overlap with an older draft prompts review. Earlier drafts remain usable.

## Reading the checks

The score is a local editorial checklist. It cannot predict an employer's ATS outcome. The app extracts recognised skills, tools, responsibilities and stated preferences using an English and German vocabulary. Inspect the excerpts and verify the full advertisement, especially credentials, seniority and skill levels. Related phrases share a category. A category match does not establish experience with each tool, nor does it mean an exact keyword appeared.

The score weighs required term coverage at 30%, core CV coverage at 25%, linked highlights with relevant skills at 15%, letter specificity at 15% and exact evidence links at 15%. Core coverage includes required terms. Optional terms are omitted from coverage denominators. A missing category is omitted and the remaining weights are normalised. Without recognised core terms the result is unrated. Letter checks look for the employer and role, a role topic, a traceable example and a concrete proposed action. Text from the assistant has its own wording. A highlight counts as linked when its sources exist, no figure or tool is new and at least half of its words come from them. A letter needs one sentence that passes the same test. No point is awarded for simply adding the company to the CV.

A similarity warning compares four-word phrases with other saved drafts. The CV check uses the summary and sorted highlights. The letter check omits the salutation, signature, title and employer. Warnings begin at 85% for CVs and 75% for letters. They are prompts for review. A verified outcome may be worth reusing across applications.

Unrecognised numeric claims in new drafts must be checked before PDF export. The original amount and context checks remain in force. The editor flags changed wording and asks the user to confirm it. Links verify correspondence with a saved statement. Only the applicant can confirm its truth.

## Tests

Run `node tests/test_tailoring.js`, `node tests/test_tailoring_ui.js`, `TEST_OLD_DRAFT=1 node tests/test_tailoring_ui.js` and `node tests/test_ai_ui.js` from the repository root with Node 22+ and jsdom. These tests use fictional data. The assistant tests use fake replies and need no key. Run `python3 -m unittest discover -s tests -t .` for server tests. The original snapshot regression additionally needs its matching private workspace and generated fixtures.
