# EU AI Act assessment

[Home](../README.md) · [GDPR](gdpr_documentation.md) · [Board](../board.md)

**27 December 2026** · Berlin, Germany · Single-user edition · [Release ecdc821](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f)

This is a project assessment. It makes no certification or legal compliance claim.

## Outside the high-risk recruitment category

Career Desk ranks vacancies for one applicant. Only the applicant controls the search, sees the rankings and decides what to submit. Employers cannot use the app to filter or rank people.

### Why the intended use matters

**AI functions**  
The optional OpenAI integration meets the Article 3(1) AI system definition. It interprets requirements, extracts posting details, flags duplicates and drafts applications and caseworker messages. Fixed filters and arithmetic alone follow written rules.

**Decision risk**  
Moderate. Match follows rules. When a usable AI reading is available, Fit averages its score with the rules score, subject to caps. Win reflects past rejections. It does not predict hiring odds. An error can obscure a good role. Check the original requirements and sample low-ranked roles.

**Legal test**  
No Article 5 prohibited practice or regulated product safety function was identified. The intended purpose matches Commission examples of applicant-led search and CV help outside Annex III, point 4(a). Article 6(2) therefore does not trigger high-risk duties. No Article 6(3) exception is needed. No high-risk conformity assessment is indicated.

### Responsibilities and remaining checks

**Roles**  
OpenAI supplies the model. The builder may be the application provider under Article 3(3), (11) by putting it into service under their own name for personal use. A purely personal, non-professional search may exclude deployer duties under Article 2(10). That exclusion does not settle provider duties. Public code alone gives no exemption.

**Transparency**  
The chat names OpenAI. Clearly identify AI at first interaction unless obvious (Art. 50(1), (5)). For full drafts, verify machine-readable marking and detectability through PDF export (Art. 50(2)). Marking remains unverified. Routine editing may be exempt, but generating a full letter goes further. Article 50(4) covers public-interest publication, so it does not require a label on a private letter.

**Human review**  
The user can switch AI off, edit, undo and check flagged figures. Submission is manual. Log mistakes in the planned five-application test. The owner operates alone. Brief anyone operating the system on the owner’s behalf about limits and verification (Art. 4).

> **Reassess before expanding**  
> Recheck before recruiter access, ranking applicants for others or targeting job ads. Article 50 already applies. The main Annex III high-risk rules apply from 2 December 2027.

**Sources** · [AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng) · [2026 amendment](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng) · [Employment examples](https://ai-act-service-desk.ec.europa.eu/en/employment-0) · [Article 50 guidance](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act)

**Evidence** · [Scoring](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/discovery.py#L650-L656) · [Controls](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/tests/test_ai_ui.js) · [PDF export](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/documents.py) · [AI requests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/ai.py#L99-L148)

## The main risk is a plausible wrong answer

A weak match can push a suitable job down the list. A polished draft can turn an opportunity into a claimed result. Manual submission limits the consequences only when the applicant checks both the source and the draft.

### What the current release does

**Ranking**  
The code defaults to gpt-6-luna. The model links requirements to numbered CV facts. The code counts partial or unproven evidence at half weight and subtracts five points from the model-based score. The rules supply the estimate without a usable reading. Saved score overrides can take precedence.

**Worked example**  
Illustration with no caps or overrides. Rules score 80 and AI reading 60 give Fit 70. A missing mandatory qualification marked as a knockout can cap Fit at 55. Check the quoted requirement and supporting evidence before dropping the role.

**Draft controls**  
The user chooses edits and saves. The assistant can retry a correction. For tailored drafts the export check examines the CV and letter together. Regression tests distinguish B2B from an unsupported 2B. A correct number can still appear in a misleading claim.

### What the owner should verify next

**Five applications**  
Compare five rules-only drafts with five assisted drafts on the same roles. Record time, false claims, missed requirements and corrections. Keep assisted drafting only if it saves ten minutes on average, no invented claim escapes review and at least four of five outputs are sendable.

**Generated text**  
For a new letter and a light edit, record the model, prompt version, first AI notice and which output came from the model. Check the provider’s marking method, copied text and exported PDF. If Article 50(2) applies, document how detectability survives or resolve the gap before using that output.

**Change control**  
Retain the release, configuration, intended audience, instructions, test results and error log privately. Repeat with fictional inputs after changes to the model, scoring weights or export. Brief any new operator on score limits, privacy and when to reject a suggestion.

> **When to stop and reassess**  
> If a recruiter receives candidate rankings or an agency uses scores to assign jobs, pause that use for a fresh Annex III review. Human review alone does not remove a recruitment system from scope.

**Sources** · [AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng) · [Employment examples](https://ai-act-service-desk.ec.europa.eu/en/employment-0) · [Article 50 guidance](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act) · [Risk guidance](https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-high-risk-systems)

**Evidence** · [Reading logic](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/reading.py#L47-L61) · [Scoring](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/discovery.py#L650-L656) · [Export tests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/tests/test_tailoring.js) · [AI instructions](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/assistant_prompt.md) · [Reading tests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/tests/test_reading.py)

## One buyer, one independent workspace

Selling a configured copy changes the supplier’s responsibilities. The recruitment classification still depends on what the tool does and who receives its outputs. This assessment assumes each buyer searches only for their own jobs.

### Define the product before the first sale

**Supplier**  
A seller developing and supplying an AI-enabled Career Desk under their own brand in the EU is likely the system provider (Art. 3(3), (9)–(11)). One sale can qualify. The buyer’s API key pays for model use. It does not transfer the seller’s provider duties.

**Buyer**  
Personal, non-professional use may exclude deployer duties. Selling the configuration is a commercial activity. Restrict the intended use to one candidate, explicitly excluding agency shortlisting, hiring recommendations to employers and employee assessment.

**Rules only**  
An edition confined to fixed rules and templates may fall outside the AI system definition. A missing key merely disables calls. If the delivered software includes an AI feature that the buyer can activate, assess that feature before supply, including the first-use notice and output marking.

### Release checks for each handover

**Adapt the rules**  
Replace the original profile, examples, validation limits, portfolio, geography, languages, role families and scoring assumptions. Check the digest recipient and time zone. Changing the CV alone leaves owner-specific logic in place.

**Prove control**  
Use fictional postings with a mandatory, preferred and unstated requirement. Confirm the scores reflect the new profile. Test both PDF exports, a false claim, the AI-off path and a failed API call. Require corrections before customer acceptance.

**Keep a record**  
Give the buyer the version, supported features, costs, privacy instructions, review steps and an update contact. Record acceptance without copying their CV. Keep an issue log with anonymised examples. Repeat classification after a material change to purpose or audience.

> **Release decision**  
> Test the rules-only path first. Before supplying AI capability, resolve provider status, Article 50 evidence and the separate GDPR assessment. The private-use analysis on page one cannot settle the seller’s duties.

**Sources** · [AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng) · [2026 amendment](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng) · [Article 50 guidance](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act) · [Employment examples](https://ai-act-service-desk.ec.europa.eu/en/employment-0)

**Evidence** · [Setup guide](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/docs/setup_guide.md#change-the-search-and-scoring) · [Screening](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/screening.py) · [Validation](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/frontend/engine.js) · [Rules](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/requirements.py) · [Reading tests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/tests/test_reading.py)
