# GDPR assessment

[Home](../README.md) · [EU AI Act](eu_ai_act_compliance.md) · [Board](../board.md)

**27 December 2026** · Berlin, Germany · Single-user edition · [Release ecdc821](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f)

**Update 31 December 2026** · The processing register and the deletion parts now describe [release 8eb1baa](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/8eb1baaaffaae004b366550bc8bd1cae209f2350), with the new drafting tools ([#48](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/48)), and the changes of [#52](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/52) and [#53](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/53). These two add no recipient, no new place of storage and no new kind of data. The rating and the legal analysis were not changed.

This is a project assessment. It makes no certification or legal compliance claim.

## Moderate for one private user

The existing installation has one user. Repeated CV processing, identifiable contacts and separate copies make disclosure or incomplete deletion significant. This rating assumes AI is on. A paid handover adds separate commercial processing risks.

### Scope and lawful basis

**Personal use**  
A buyer’s own job search may qualify for the household exemption under Article 2(2)(c) and recital 18. Rented hosting alone does not decide the issue. The professional link creates uncertainty. The seller’s commercial work falls outside this exemption.

**If GDPR applies**  
The buyer normally controls their own workspace. Test legitimate interests (Art. 6(1)(f)) separately for search, contact follow-up and AI. Consider necessity, expectations and less intrusive alternatives. Publicly available recruiter details need a separate justification for AI use.

### Processing register for the current release

**Workspace**  
The signed-in owner keeps CV facts, applications, contacts, notes, drafts and reports in desk.json on a persistent Render disk in Frankfurt. Project pictures stay separate. So do the imported CV master and case studies, in knowledge.json. The board backup leaves both files out. Login attempts are limited. Board exports are unencrypted. Imported postings can be reused for a day. The Arbeitsagentur cache covers 90 days.

**Background AI**  
When enabled, the app sends eligible posting text and CV facts to OpenAI without a chat click. Changed facts can trigger another reading. The server stores extracts, evidence and scores in readings.json, capped at 2,000 entries by count, with no age limit identified.

**On-demand AI**  
A request starts only with a click. **Create cover letter only** sends the posting and three to five matching examples. **Create CV and letter** and **Improve ATS match** send the posting, CV text, the drafts, up to 20 matching examples and check results. With an imported CV master, the CV text comes from it. If a check fails, the app sends one automatic correction with the first answer. Add posting can send pasted text, OCR text or the text of a job page. Duplicate review uses role metadata and short excerpts. The caseworker feature sends the designated note.

**Private portfolio chat**  
Questions and matching run in the browser. They send nothing to OpenAI, and no request contains the case studies. An excerpt that is used becomes part of the draft, so saving stores it in desk.json and in later backups. After such an edit the OpenAI buttons pause for that draft. Text that is pasted into a draft by hand can still be sent.

**Better matches**  
The examples below the highlights are chosen in the browser from the profile and the stored AI reading. This sends nothing. The app only offers them, the user decides on each swap. A swap does not pause the OpenAI buttons, because these examples can be part of a request anyway.

**Search and mail**  
Sites see queries or link requests. Optional Firecrawl handles public Stepstone searches. Google Apps Script sends summaries to the owner. The separate optional alert reader checks mail from the last seven days in read-only mode. The public demo uses fictional records.

> **Rule for setup**  
> Leave AI off while personalising the workspace. The filter masks the owner’s full name, email addresses, links and some phone formats. Recruiter names, distinctive achievements and confidential material can remain identifiable.

**Sources** · [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) · [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) · [Render snapshots](https://render.com/docs/disks)

**Evidence** · [Hosting](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/render.yaml) · [Login](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/app.py#L480-L511) · [Readings](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/reading.py#L116-L155) · [Assistant](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/8eb1baaaffaae004b366550bc8bd1cae209f2350/frontend/assistant.js#L39-L77) · [Private files](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/8eb1baaaffaae004b366550bc8bd1cae209f2350/app.py#L369-L419) · [Search](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/docs/daily_search.md) · [Mail](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/mailer.py)

## Resolve the scope of AI scoring first

Fit may profile the applicant. The user retains the decision to apply, and the app makes no binding employment decision. No solely automated decision with legal or similarly significant effects was identified under Article 22.

### Priority actions for the workspace owner

**01 · AI scoring**  
If GDPR applies, evaluating the applicant’s skills with AI likely falls under item 11 of Germany’s mandatory DPIA list. Keep AI off until the owner completes a data protection impact assessment (DPIA) or documents why none is required. Consult the authority if high risk remains after mitigation (Arts. 35–36).

**02 · Recipients**  
Confirm the roles of Render, OpenAI, Google, the alert provider and Firecrawl. Verify Article 28 contracts with processors. Check subprocessors, countries and remote access. For transfers outside the EEA, verify applicable adequacy or safeguards such as standard clauses, a transfer assessment and any extra measures needed (Arts. 44–49).

**03 · API records**  
The current owner’s choice of standard processing (D32) does not cover buyers or third parties. The app sends `store=false`. OpenAI normally excludes API data from training, but abuse logs can persist for up to 30 days or longer if legally required. Verify each account’s terms and region.

**04 · Retention**  
Proposed policy. Review closed roles after six months and erase unneeded records. Remove unnecessary contact notes within 30 days of closure. Encrypt exports and replace or delete them after 30 days. Keep required proof separately for its documented purpose. Test deletion across Trash, readings, private files, caches, email, exports and restored snapshots. Purging a role leaves its AI reading intact. The app can replace knowledge.json, but it has no button to delete it. The owner has to remove it from the disk. A note that was added to several roles in one step has to be removed from each of them.

### If GDPR applies

**People’s rights**  
Provide Article 13 information at collection. For indirectly collected data, give Article 14 information within one month or by first communication or disclosure if earlier, unless an exception is documented. Verify identity as needed, locate copies and handle access, correction, erasure, restriction, portability or objection as applicable, normally within one month.

**Incident plan**  
Contain and document every breach. Notify the authority without undue delay, where feasible within 72 hours of awareness, unless risk is unlikely. Inform affected people without undue delay if risk is high, subject to Article 34 exceptions.

> **Before enabling AI**  
> Explain that background processing starts without a chat request. Record the buyer’s choice and show how to switch AI off. Exclude special-category data unless both a lawful basis and an Article 9 condition apply.

**Sources** · [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) · [Berlin DPIA guidance](https://www.datenschutz-berlin.de/themen/unternehmen-und-vereine/datenschutz-folgenabschaetzung/) · [DSK list, item 11](https://www.datenschutzkonferenz-online.de/media/ah/20181017_ah_DSK_DSFA_Muss-Liste_Version_1.1_Deutsch.pdf#page=3) · [EDPB transfers](https://www.edpb.europa.eu/topics/international-transfers-and-international-cooperation/tools-for-transfers-and-derogations_en) · [EDPB breaches](https://www.edpb.europa.eu/topics/security-data-breaches/personal-data-breaches_en)

**Evidence** · [Trash and purge](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/app.py#L213-L234) · [D32](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/decisions/decision_log.md) · [AI requests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/ai.py#L99-L148) · [Readings](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/reading.py#L116-L155)

## Keep customer records under buyer control

The highest avoidable exposure is copying a buyer’s CV into a seller-operated workspace. Configure a fresh installation with fictional data, then let the buyer enter their profile and keys directly. Never clone the live board.

### Seller responsibilities before delivery

**Contract data**  
The seller controls enquiries, orders and billing. Use Article 6(1)(b) only for necessary steps requested by the customer or contract performance. Use Article 6(1)(c) for applicable statutory records. Give the privacy notice at collection and keep billing documents separate from CV content.

**Personalisation**  
Prefer a buyer-led screen session without recording. If direct CV processing is necessary, agree the minimum fields, purpose and deletion date. If acting on documented instructions for a controller, agree Article 28 terms before access. If the seller determines purposes, assess the seller’s own controller duties instead.

**Handover**  
Use separate buyer-controlled hosting, credentials, data folder and email settings. Test with invented records. The buyer adds any API key privately. Remove seller access and temporary copies at acceptance, revoke shared tokens and document exceptions. Do not retain profiles for marketing or training.

### Deletion and access checks

**Separate copies**  
Trash allows recovery. Purge removes a board record but leaves separate readings, caches, downloaded backups and mail. Board backups include Trash. Project images have their own file, and so do the imported CV master and case studies. Document deletion and snapshot expiry separately for each store.

**Verify erasure**  
In an isolated test, track a fictional contact through a draft, reading and export. Purge the role, inspect each store and restore a test snapshot offline. Reapply deletions before restoring service. Record survivors and expiry dates. This deletion test remains open.

**Access and proof**  
Check that a signed-out browser cannot read private files and a disconnected mail token fails. Protect vendor accounts with multi-factor login where available. Record acceptance, deletion and revocation without storing CV text. Any later support needs a fresh, time-limited access arrangement.

> **Commercial readiness**  
> If the seller continues to host, monitor or maintain access after delivery, reassess roles, contracts, retention and incident duties. A customer’s personal use cannot exempt the seller’s ongoing processing.

**Sources** · [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) · [Roles under GDPR](https://www.edpb.europa.eu/sme/learn-the-basics/data-controller-or-data-processor_en) · [Berlin DPIA guidance](https://www.datenschutz-berlin.de/themen/unternehmen-und-vereine/datenschutz-folgenabschaetzung/) · [Render snapshots](https://render.com/docs/disks)

**Evidence** · [Trash and purge](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/app.py#L213-L234) · [Readings](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/reading.py#L116-L155) · [Access and backups](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/docs/setup_guide.md) · [Mail](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/mailer.py) · [Login](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/app.py#L480-L511)
