# GDPR assessment

[Home](../README.md) · [EU AI Act](eu_ai_act_compliance.md) · [Board](../board.md)

**27 December 2026** · Berlin, Germany · Single-user workspace · [Release ecdc821](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f)

This is a project assessment. It makes no certification or legal compliance claim.

## Moderate for one private user

Limited access and manual decisions reduce exposure. Repeated CV processing, identifiable contacts and separate copies make the consequences of disclosure or incomplete deletion significant. This qualitative rating assumes AI is enabled.

### Scope and lawful basis

**Personal use**  
A personal job search may qualify for the household exemption under Article 2(2)(c) and recital 18. Rented hosting alone does not decide the issue. The link to professional activity makes reliance uncertain. Assess public demos, professional use and services for others separately. Vendors retain their own duties.

**If GDPR applies**  
The owner decides how and why data is used. As controller, assess legitimate interests under Article 6(1)(f) separately for search, follow-up, security and optional AI. Weigh necessity, less intrusive options and reasonable expectations. Local rules offer an alternative to AI. A public posting alone gives no permission to transmit a recruiter’s details.

### Processing register for the current release

**Workspace**  
The signed-in owner tracks applications, contacts, notes, drafts and reports in desk.json on a persistent Render disk in Frankfurt. Project pictures stay separate. Login attempts are limited. Downloads and readable backups create extra copies. Import reuse lasts one day and the Arbeitsagentur text cache covers 90 days. Neither proves erasure.

**Background AI**  
When enabled, the app sends eligible posting text and CV facts to OpenAI without a chat click. Changed facts can trigger another reading. The server stores extracts, evidence and scores in readings.json, capped at 2,000 entries by count, with no age limit identified.

**On-demand AI**  
Chat sends posting text, career evidence, drafts and conversation. Import can send pasted or OCR text. Duplicate review uses role metadata and short excerpts. The caseworker feature sends the designated note. The tab holds the chat between calls.

**Search and mail**  
Job sites see queries or link requests. Optional Firecrawl handles public Stepstone searches. Google Apps Script sends a summary to the owner. The optional alert reader checks a separate mailbox in read-only mode for the last seven days. The GitHub Pages demo uses fictional data. Check videos separately.

> **Immediate safeguard**  
> Before sending text to OpenAI, the filter targets the owner’s full name, email addresses, links and some phone formats. Names in postings and distinctive work histories can still identify people. Remove unnecessary identifiers and confidential facts before AI use.

**Sources** · [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) · [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) · [Render snapshots](https://render.com/docs/disks)

**Evidence** · [Hosting](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/render.yaml) · [Login](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/app.py#L480-L511) · [Readings](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/reading.py#L116-L155) · [Assistant](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/frontend/assistant.js#L49-L69) · [Search](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/docs/daily_search.md) · [Mail](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/mailer.py)

## Resolve the scope of AI scoring first

Fit may profile the applicant. The user retains the decision to apply, and the app makes no binding employment decision. No solely automated decision with legal or similarly significant effects was identified under Article 22.

### Priority actions for the workspace owner

**01 · AI scoring**  
If GDPR applies, treat AI assessment of the applicant’s skills as likely covered by item 11 of Germany’s mandatory list. Keep AI off until the owner completes a data protection impact assessment (DPIA) or documents why none is required. Consult the authority if high risk remains after mitigation (Arts. 35–36).

**02 · Recipients**  
Confirm the roles of Render, OpenAI, Google, the alert provider and Firecrawl. Verify Article 28 contracts with processors. Check subprocessors, countries and remote access. For transfers outside the EEA, verify applicable adequacy or safeguards such as standard clauses, a transfer assessment and any extra measures needed (Arts. 44–49).

**03 · API records**  
The owner accepted possible processing outside Europe for their CV (D32). This does not cover other people or establish a transfer mechanism. The app sends `store=false`. OpenAI normally excludes API data from training, but abuse logs can persist for up to 30 days or longer if legally required. Account terms and region remain unverified.

**04 · Retention**  
Proposed policy. Review closed roles after six months and erase unneeded records. Remove unnecessary contact notes within 30 days of closure. Encrypt exports and replace or delete them after 30 days. Keep required proof separately for its documented purpose. Test deletion across Trash, readings, caches, email, exports and restored snapshots. Purging a role leaves its AI reading intact.

### If GDPR applies

**People’s rights**  
Provide Article 13 information at collection. For indirect contacts, give Article 14 information within one month or by first communication or disclosure if earlier, unless an exception is documented. Verify identity as needed, locate copies and handle access, correction, erasure, restriction, portability or objection as applicable, normally within one month.

**Incident plan**  
Contain and document every breach. Notify the authority without undue delay, where feasible within 72 hours of awareness, unless risk is unlikely. Inform affected people without undue delay if risk is high, subject to Article 34 exceptions.

> **Before sharing access**  
> Before adding users, separate accounts and data, test deletion and provide notices. Exclude sensitive data unless an Article 9 condition and a lawful basis are documented.

**Sources** · [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) · [Berlin DPIA guidance](https://www.datenschutz-berlin.de/themen/unternehmen-und-vereine/datenschutz-folgenabschaetzung/) · [DSK list, item 11](https://www.datenschutzkonferenz-online.de/media/ah/20181017_ah_DSK_DSFA_Muss-Liste_Version_1.1_Deutsch.pdf#page=3) · [EDPB transfers](https://www.edpb.europa.eu/topics/international-transfers-and-international-cooperation/tools-for-transfers-and-derogations_en) · [EDPB breaches](https://www.edpb.europa.eu/topics/security-data-breaches/personal-data-breaches_en)

**Evidence** · [Trash and purge](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/app.py#L213-L234) · [D32](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/decisions/decision_log.md) · [AI requests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/ai.py#L99-L148) · [Readings](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/reading.py#L116-L155)
