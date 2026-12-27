# ROI and risk assessment

[Home](../README.md) · [EU AI Act](../compliance/eu_ai_act_compliance.md) · [GDPR](../compliance/gdpr_documentation.md) · [Board](../board.md)

**27 December 2026** · Berlin, Germany · Single-user edition · [Release ecdc821](https://github.com/ayhandemir7-LSSBB/CareerDesk/tree/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f)

This is a project assessment. It makes no certification or legal compliance claim.

## One setup fee, then the buyer runs the app

Sell one personalised installation to one applicant. The buyer owns the accounts, pays providers directly and handles routine upkeep. There is no monthly seller subscription. All prices and delivery times are illustrative planning assumptions.

### What the buyer receives

**Setup scope**  
Agree the target roles, location, languages and evidence. Adapt search logic, scoring, CV validation, portfolio and PDF layout to the buyer. Test the search, backup, restore and both exports with fictional data. Include a walkthrough and one correction round. Quote new integrations separately.

**Handover**  
Deliver a clean version, configuration guide, account inventory, cost sheet and update contact. The buyer enters credentials privately, accepts the tests and removes seller access. Never copy a previous board. Agree software use rights and check third-party licences before sale.

**No AI**  
Without an API key the app can search, score with rules, build template drafts, track applications and export PDFs. No OpenAI fee applies. Local use avoids a hosting bill but requires the buyer’s machine to be running for scheduled work.

**Optional AI**  
The buyer supplies their own OpenAI API key and pays usage charges, including background readings. The app pauses new AI calls when estimated monthly spend reaches USD 5 by default. It does not cap the provider invoice. Hosting, upkeep and optional search services remain separate.

### Illustrative seller economics per installation

**Price test**  
At €399 total including assumed 19% VAT, net revenue is €335.29. Four hours at €50 cost €200. Reserve €45 for handover costs, corrections and updates. Contribution is €90.29, or 26.9% of net revenue, before fixed costs, acquisition and income tax.

**Time limit**  
At the same cost rate, contribution reaches zero at 5.81 hours. Six hours lose €9.71. If delivery takes six hours, a total price of about €549 restores roughly a 25% contribution margin. Confirm actual VAT, delivery effort and support costs before quoting.

> **German consumer sales**  
> Quote the total consumer price. A one-time sale of customised software can still require necessary updates, including security updates, and notice to buyers. Plan an update channel and reserve even without ongoing account access.

**Sources** · [German BGB §327](https://www.gesetze-im-internet.de/bgb/__327.html) · [BGB §327f](https://www.gesetze-im-internet.de/bgb/__327f.html) · [Price rules](https://www.gesetze-im-internet.de/pangv_2022/__3.html) · [VAT example](https://www.gesetze-im-internet.de/ustg_1980/__12.html)

**Evidence** · [Setup guide](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/docs/setup_guide.md#change-the-search-and-scoring) · [Validation](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/frontend/engine.js) · [Budget](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/budget.py) · [Hosting](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/render.yaml)

<a id="notes-on-the-assistant"></a>

## Five active months to recover €399 in the base case

At 20 applications a month and 15 minutes saved per application, the buyer recovers five hours. At €20 per hour, that time is worth €100 per month. After €20 in running costs and upkeep, €80 remains. The calculation values time saved. It assumes no increase in income.

### Monthly cost paid or absorbed by the buyer

**Hosting**  
The reference Render setup costs about USD 7 for compute and USD 0.25 for a 1 GB disk each month. Allow €8 for planning. Actual exchange rates, taxes and overages vary. A local installation avoids this charge.

**AI and search**  
Allow €2 a month for light AI use or €0 without AI. At USD 0.10 per million input tokens and USD 0.50 per million output tokens, the first 150 readings averaged about USD 0.00065 each (3,018 input and 696 output tokens). Chat, retries and rereading after CV edits are extra. Optional Firecrawl is excluded. Its project estimate is 660 credits per 22 working days.

**Upkeep**  
Allow 30 minutes monthly at €20 per hour for backups, updates, failed feeds and score checks. With this €10 time cost, hosted use totals €18 without AI or €20 with AI. These are assumptions. Any hired maintenance replaces the relevant time cost.

### Buyer scenarios assuming continuous hosted AI use

| Scenario | Applications per month | Minutes saved per application | Payback | 12-month ROI | 36-month ROI |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 10 | 5 | None | −69% | −46% |
| Base | 20 | 15 | 4.99 months | 88% | 222% |
| Heavy | 40 | 25 | 1.27 months | 526% | 972% |

At three active months the base case is €159 short. At 12 months the value is €1,200 less €639 of costs, giving €561 net value. The heavy scenario is a sensitivity test. Count only active search months.

> **Calculation and decision**  
> ROI (%) = 100 × (time value − all costs) ÷ all costs. Costs include setup and each active month. At 20 applications a month for six months, break-even requires about 13 minutes saved each. Measure actual time including review and stop counting benefits when the search ends.

**Sources** · [Render prices](https://render.com/pricing) · [Model rates](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Project estimates](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/strategy/roi_risk_assessment.md)

**Evidence** · [Hosting](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/render.yaml) · [Budget](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/budget.py) · [Search](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/docs/daily_search.md) · [AI requests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/backend/ai.py#L99-L148)

## Moderate in private use. High before a first sale.

Ratings reflect judgement after existing controls. High means a credible risk of serious disclosure, legal exposure or material loss. Moderate means a recurring but recoverable error. A first sale adds untested handover and compliance obligations.

### Likelihood and impact for the proposed sale

| Risk | Likelihood | Impact | Consequence and control |
| --- | --- | --- | --- |
| Data exposure | Possible | high | Backups and separate AI readings can retain personal data. The seller should use an empty buyer-owned installation, prove isolation, clear temporary copies and revoke access. The buyer should encrypt exports and test recovery. |
| Wrong profile | Likely | high if only the CV changes | Previous scoring assumptions can hide suitable jobs or insert another person’s claims. The seller should check eligibility, language rules, locked figures, portfolio, notifications and PDF identity against a buyer-approved sample. |
| Poor advice | Possible | high | AI may inflate a genuine figure or repeat generic wording. The buyer should compare every claim to its source, inspect lower-ranked jobs and review letters before manual submission. Switch AI off when quality drops. |
| Service changes | Likely | moderate | Job feeds, model behaviour and prices change. The buyer should check failed sources monthly, maintain an import fallback, reconcile bills and apply security updates. The seller needs a way to send critical notices. |
| Scope overrun | Possible | high | Extra edits or ongoing support can consume the margin. Agree a fixed scope, confirm assumptions before quoting and log all delivery hours. The seller should reprice work likely to exceed the time limit. |

### Evidence required for the commercial decision

**Pilot measure**  
Time five matched applications with rules and with AI against a manual baseline. Count rework, wrong facts, duplicate errors, actual provider bills and maintenance. Require the buyer to approve both exports. Do not promise employment outcomes.

**Seller recovery**  
Divide unrecovered development costs by actual contribution per sale and round up. At €2,000 assumed fixed cost and €90.29 contribution, recovery takes 23 sales. No verified development ledger, buyer time study or paid pilot was available.

> **Before accepting payment**  
> Resolve privacy and AI provider duties, consumer terms, update delivery and licence rights. Test a clean handover and verify hours and margin. If the buyer can’t recover the fee during their expected search, recommend a lower-cost option.

**Sources** · [AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng) · [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) · [BGB §327f](https://www.gesetze-im-internet.de/bgb/__327f.html) · [Article 50 guidance](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act)

**Evidence** · [Setup guide](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/docs/setup_guide.md#change-the-search-and-scoring) · [Export tests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/tests/test_tailoring.js) · [Reading tests](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/tests/test_reading.py) · [Decision log](https://github.com/ayhandemir7-LSSBB/CareerDesk/blob/ecdc82174023bf6b6b79b4c6f5fe91d9ca35c58f/decisions/decision_log.md)
