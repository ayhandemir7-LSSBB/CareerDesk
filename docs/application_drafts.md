# Application drafts

[Home](../README.md) · [Setup guide](setup_guide.md) · [Daily search](daily_search.md)

Choose **Prepare application** on a saved role with the full description. The editor ranks supported achievements from project examples, employment history and profile statements. It selects up to four distinct highlights for the two-page CV. Short descriptions and missing evidence trigger review. Project names, category labels and tags alone cannot qualify as achievements. The cover letter uses the strongest examples and proposes first steps related to the role. The editor also creates an outreach message. All processing happens inside the private application. This feature uses local rules and sends nothing to a job board or a language model.

## Private evidence

The existing profile works without an import. **Your data → Project evidence** optionally accepts a private JSON file with a format field of "career-evidence-v1" and a projects array. Each entry has a unique id, a name, a tags array and a claim. A first-person summary and story are optional, each up to 410 characters. A summary containing the protected career total can replace the introductory paragraph. Otherwise the editor keeps the career history and adds relevant positioning. A claim must be a complete statement of 22 to 235 characters. An empty claim keeps the project as a reference. Review the exact sentences, including any numeric context, before approving the import. Import replaces only the supplemental evidence index. A matching ID takes precedence over a built-in portfolio example when its claim passes the checks. The index is included in private backups. Keep both out of version control.

An optional `anchor` names a distinctive phrase in a single experience bullet. Its paired `detail` supplies the longer version for relevant roles. Ambiguous phrases and versions that drop a protected figure leave the original bullet in place. A `skill` line can supply a related group of verified skills. Review every field in the import preview. These alternatives apply within the original employer and role. Drafts retain a copy of the selected sections, so subsequent imports cannot silently rewrite the saved CV.

Reopening a saved draft preserves edits. Choose **Preview updated drafts** on an earlier version to compare before saving. Going back and discarding the preview keeps the original drafts. Choose **Change evidence focus → Rebuild drafts** to opt into the new generator or to refresh a changed posting. Rebuilding replaces the open drafts only after confirmation. Saving or successfully generating a PDF from the editor persists the result. A failed export leaves the previous version intact. A posting change, an edited statement, a missing source or a high overlap with an older draft prompts review. Earlier drafts remain usable.

## Reading the checks

The score is a local editorial checklist. It cannot predict an employer's ATS outcome. The app extracts recognised skills, tools, responsibilities and stated preferences using an English and German vocabulary. Inspect the excerpts and verify the full advertisement, especially credentials, seniority and skill levels. Related phrases share a category. A category match does not establish experience with each tool, nor does it mean an exact keyword appeared.

The score weighs required term coverage at 30%, core CV coverage at 25%, linked highlights with relevant skills at 15%, letter specificity at 15% and exact evidence links at 15%. Core coverage includes required terms. Optional terms are omitted from coverage denominators. A missing category is omitted and the remaining weights are normalised. Without recognised core terms the result is unrated. Letter checks look for the employer and role, a role topic, a traceable example and a concrete proposed action. No point is awarded for simply adding the company to the CV.

A similarity warning compares four-word phrases with other saved drafts. The CV check uses the summary and sorted highlights. The letter check omits the salutation, signature, title and employer. Warnings begin at 85% for CVs and 75% for letters. They are prompts for review. A verified outcome may be worth reusing across applications.

Unrecognised numeric claims in new drafts must be checked before PDF export. The original amount and context checks remain in force. The editor flags changed wording and asks the user to confirm it. Links verify correspondence with a saved statement. Only the applicant can confirm its truth.

## Tests

Run `node tests/test_tailoring.js`, `node tests/test_tailoring_ui.js` and `TEST_OLD_DRAFT=1 node tests/test_tailoring_ui.js` from the repository root with Node 22+ and jsdom. These tests use fictional data. Run `python3 -m unittest discover -s tests -t .` for server tests. The original snapshot regression additionally needs its matching private workspace and generated fixtures.
