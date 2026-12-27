# EU AI Act assessment

[Home](../README.md) · [GDPR](gdpr_documentation.md) · [Board](../board.md)

**27 December 2026** · Berlin, Germany · Single-user workspace · [Release ecdc821](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f)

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
