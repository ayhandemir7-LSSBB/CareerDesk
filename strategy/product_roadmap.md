# Career Desk product roadmap

**Q1 2027 proposal** · Based on the [27 December snapshot](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/7b2f2af2c715b28a650218e7c83e3924913bc8a1) · [Current board](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/main/board.md#open)

[Main index](../README.md#quick-index) · [Product history](../docs/visuals/README.md#product-history) · [Current workflow](../docs/visuals/README.md#application-workflow) · [Decision map](../docs/visuals/README.md#decision-map)

[![Q1 2027 proposal with five phases, acceptance criteria and card references.](../docs/visuals/product_roadmap_q1_2027.webp)](../docs/visuals/product_roadmap_q1_2027.webp)

## Product decision

Can a job seeker get from a promising vacancy to two accurate PDFs faster, then run a personalised installation independently? Test that before selling a one-time setup.

The applicant controls credentials, reviews each claim and submits on the employer’s website. The buyer pays for hosting if needed and supplies their own API key only if they choose AI. There is no monthly seller subscription in this proposal.

**Primary measure.** Compare minutes from opening a saved role to approving both PDFs, including edits, retries and final checks. Record failed attempts separately. A faster draft with an unsupported claim fails. Interview and hiring rates are longer-term observations.

**Sequence.** Review AI and privacy scope immediately, using fictional data until real testing is cleared. Test scoring before optimising drafts because the same evidence can affect both. Validate drafts before building buyer setup. Verify isolation, costs and independent operation before offering a paid handover.

## Priorities

The board records five open cards. Only the 17 January Fit review is scheduled there. Later dates, owners, sample minima and two new feature IDs are planning choices.

| Window | Work | Status | Decision |
| --- | --- | --- | --- |
| Now to 17 January | EVAL-02 | In progress | Keep, adjust or revert the Fit blend |
| 18 to 31 January | AI-03 | To do | Retain only assistance that passes time and quality tests |
| 1 to 14 February | SETUP-01 | Proposed feature | Can a second profile work without editing code? |
| 15 to 28 February | AIA-02 and GDPR-02 | To do, scope review begins now | Is a buyer trial appropriate and in which mode? |
| March | ROI-02 and proposed HAND-01 | Conditional pilot | Offer a fixed scope, revise the offer or stop |

If a test fails, resolve the failure before relying on its outcome. A rules-only trial can proceed independently of AI performance once its own checks pass. An AI switch alone does not determine the scope of the product review.

## Delivery steps

### 1. Test the ranking · EVAL-02

**Owner** · Product owner with applicant

**Deliverable** · A comparison of rules and AI on newly labelled roles.

Label each vacancy before viewing its score. Compare the same roles with AI on and off. Keep ambiguous cases separate and log missed must-haves.

A strong role has evidence for every must-have. A long shot lacks at least one. Compare every strong role with every long shot. Count ties separately. Report the numerator and denominator for each target. Keep the new labels outside the tuning set until the decision. A small sample is only an initial signal.

**Acceptance** · Start with 10 strong roles and 10 long shots. Keep at least 90% of strong roles, admit at most 10% of long shots and rank at least 90% of pairs correctly.

**If the test fails** · If too few roles qualify by 17 January, extend the test. If the blend misses a target, use rules while investigating.

[Scoring](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/daily_search.md#the-ai-reading) · [Test targets](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/setup_guide.md#golden-set)

### 2. Test real drafts · AI-03

**Owner** · Applicant with product owner

**Deliverable** · Five paired CVs and letters with a correction log.

Use the same profile and five jobs. Alternate which mode goes first. Time each run from saved role to checked PDFs, including edits and retries.

A pair is usable when the applicant would send both documents without further edits. Record failed attempts and corrections. Compare manual preparation with the app separately for total buyer savings. Never submit twice for the same vacancy.

**Acceptance** · Compare rules with assisted drafting. Require an average saving of 10 minutes, at least four usable pairs and zero unsupported claims after review.

**If the test fails** · If facts fail review, stop assisted drafting. If speed misses the target, keep only the steps that save time. Test again on fresh roles.

[Drafting](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/application_drafts.md#the-assistant) · [AI review](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/compliance/eu_ai_act_compliance.md)

### 3. Guide setup · SETUP-01

**Owner** · Product engineer with applicant

**Deliverable** · A guided setup with a preview.

Start with AI off. Ask for the target region, language rules, role families, scoring facts, portfolio and PDF identity. Preview an example result and both documents.

The current preset keeps owner-specific scoring, validation limits and portfolio examples. A CV upload alone cannot personalise them. Give buyers a summary of their choices with field-level corrections, Back and an explicit save. Cancellation or failed validation must preserve the previous settings.

**Acceptance** · Test two fictional profiles in separate installs. Check required, preferred and unstated language rules for both, then verify every name and figure in four PDFs.

**If the test fails** · If any previous profile detail remains, block handover and fix that assumption. Retest both profiles and the no-key path.

[Setup](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/setup_guide.md#change-the-search-and-scoring) · [Storage](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/setup_guide.md#storage-and-hosting)

### 4. Verify privacy · AIA-02 GDPR-02

**Owner** · Product owner with privacy reviewer

**Deliverable** · A privacy notice and deletion test.

Review supplier roles, transfers, retention, impact assessment needs and AI disclosures now. Check text marking through export. Trace a fictional record.

AIA-02 covers the supplier role, first-use notice and marking for generated text. GDPR-02 covers the scope, impact assessment decision, vendor terms, transfers and deletion. Purging a role currently leaves its separate AI reading. Test every copy and rehearse a restore. Record the gap, the fix required and who must verify it.

**Acceptance** · Record review decisions. Confirm no new model calls with AI off. Verify deletion or documented expiry across the board, readings, caches, exports, mail and backups.

**If the test fails** · Keep tests synthetic if scope or retention remains unresolved. Hold AI delivery until the relevant notice and output checks are settled.

[Privacy](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/compliance/gdpr_documentation.md) · [AI review](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/compliance/eu_ai_act_compliance.md)

### 5. Pilot a handover · ROI-02 HAND-01

**Owner** · Seller with pilot buyer

**Deliverable** · An acceptance record, cost sheet and update contact.

Rehearse with fictional data first. Once the earlier checks pass, the buyer enters credentials privately, restores a backup and exports both PDFs. Record time and all costs.

HAND-01 is a proposed handover checklist. Show the version, account owner, AI mode, charges, backup instructions, restore result, PDF checks and update contact. Include a separate check for project images, which the board backup excludes. Confirm rights, consumer terms and update delivery before payment. Never copy a CV, key or live board into the acceptance record.

**Acceptance** · Aim for four hours including one correction round and at least 25% contribution after direct costs. Check the buyer can recover the fee in their expected search period.

**If the test fails** · If access remains or recovery fails, stop. If economics fail, narrow the scope or change the quote. A single pilot does not establish typical returns.

[Economics](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/strategy/roi_risk_assessment.md) · [Setup](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/setup_guide.md#change-the-search-and-scoring)

## Commercial decision

Treat the numbers below as a testable example. No paid customer result has been measured.

| Question | Assumptions | Decision |
| --- | --- | --- |
| Is the work viable for the seller? | €399 including assumed 19% VAT yields €335.29 net revenue. Four hours at €50 and a €45 reserve leave €90.29. | 26.9% contribution before fixed costs. Six hours lose €9.71. Reprice or reduce scope if necessary. |
| What does the buyer pay each month? | Local without AI can avoid hosting and AI charges. Allow €8 for hosting and €2 for light optional AI use. | Measure actual provider bills. Add optional search services and the buyer’s upkeep time separately. |
| Does the setup pay back? | 20 applications × 15 minutes × €20/hour gives €100 in monthly time value. Allow €10 for hosted AI operation and €10 for 30 minutes of upkeep. | €80 monthly value recovers €399 in about five active months. Three months fall €159 short. Recalculate for the buyer’s own horizon. |

## Current customer journey

The [visual workflow](../docs/visuals/application_workflow.webp) covers the hosted setup. A local installation uses its own files. The optional morning digest goes to the applicant and does not apply for jobs.

### 1. Find roles

Choose the work you want and where you can work. Run Search now, set a daily search or use Add posting for a job you already know. If the link fails, paste the full posting and check the title and location.

[Search](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/daily_search.md) · [Sources](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/backend/providers.py) · [Email](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/daily_search.md#schedule-and-email)

### 2. Check the fit

Match compares the work with your interests. Fit checks your evidence against requirements. Win signals relative strength. Only you decide if the job is worth pursuing. Check the original advert for language, location and mandatory qualifications. An incomplete listing needs review.

[Scoring](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/daily_search.md#the-ai-reading) · [Scoring code](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/backend/discovery.py) · [AI readings](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/backend/reading.py)

### 3. Draft

Open a saved role with the full description. The editor selects up to four supported highlights. Check the gaps, edit the CV and letter, then save the versions you want. Leave unsupported skills out. You approve every fact before export.

[Drafting](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/application_drafts.md#the-assistant) · [Evidence](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/frontend/tailoring.js) · [Assistant](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/frontend/assistant.js)

### 4. Check PDFs

Check your figures and confirm the wording. Download the CV and letter separately. Open both files and inspect the layout before you send them. If a figure is flagged, check both drafts against your evidence. Correct or remove the claim, then export again.

[Browser](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/frontend/desk.js) · [PDF checks](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/backend/documents.py)

### 5. Apply yourself

Go to the employer’s own website. Review its form, attach the right files and submit it yourself. Return to Career Desk, choose Applied and save the application date. Record Applied only after submission. Career Desk receives no automatic confirmation from the employer.

[Browser](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/frontend/desk.js) · [Service](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/app.py)

### 6. Follow up

Review the application after seven days or on a date you choose. Add replies or interviews manually. Use Analysis to review your results or export the application log. No reply yet? Set another review date. The optional morning email only sends job results to you.

[Browser](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/frontend/desk.js) · [PDF checks](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/backend/documents.py) · [Email](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/daily_search.md#schedule-and-email)

## Review routine and scope

- Review one card at a time. Record observed results, sample size, defects, outstanding risks and the product owner’s decision. Keep private evidence outside the public repository.
- For a code change, work on a branch, run Python and interface checks, and update guides. Recheck labelled roles before and after scoring changes. Only the product owner marks a card approved or done.
- For a buyer trial, verify the clean setup with AI off first. Check provider terms, update delivery, licensing and buyer information before payment. Revoke temporary access and delete setup copies at acceptance.
- Defer shared accounts, recruiter screening, automatic applications and managed hosting. Each would change who operates the product or who can make employment decisions.

[Board](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/board.md#open) · [Decisions](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/decisions/decision_log.md) · [Setup](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/setup_guide.md#change-the-search-and-scoring) · [Storage](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/setup_guide.md#storage-and-hosting) · [Test targets](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/docs/setup_guide.md#golden-set) · [Economics](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/strategy/roi_risk_assessment.md) · [AI review](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/compliance/eu_ai_act_compliance.md) · [Privacy](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/7b2f2af2c715b28a650218e7c83e3924913bc8a1/compliance/gdpr_documentation.md)
