# ROI and risk assessment

[Home](../README.md) · [Board, card ROI-01](../board.md)

**Status on 25 December 2026: planned, not started.** This page is an outline with notes. The model costs below are estimates. There is no ROI result yet.

## The question to answer

Does Career Desk save more time than it costs, compared with searching and tailoring by hand?

## What is already known

| Fact | Source |
| --- | --- |
| Hosting is one paid Render service (plan `starter`) with a 1 GB disk | [render.yaml](../render.yaml) |
| Search, Match, half of Fit and first drafts send no request to a language model, so they have no model costs. First drafts use the stored AI reading. | [backend](../backend) |
| The optional assistant, the duplicate check and the AI reading of postings pay OpenAI for each use. The app stops them at 5 US dollars a month. | [connection](../backend/ai.py), [monthly limit](../backend/budget.py) |
| Optional Stepstone search uses about 660 Firecrawl credits in a month with 22 working days | [Daily search](../docs/daily_search.md#arbeitsagentur-and-stepstone) |

## Notes on the assistant

Written on 24 December 2026. Price of GPT-6 Luna on that day: 0.10 US dollars for one million input tokens and 0.50 US dollars for one million output tokens ([OpenAI pricing](https://developers.openai.com/api/docs/pricing)).

**Model cost (estimate)**

| Level | Applications a month | Comments for each | Duplicate checks a month | Cost a month | Cost in 12 months |
| --- | ---: | ---: | ---: | ---: | ---: |
| Conservative | 10 | 5 | 4 | 0.11 USD | 1.28 USD |
| Expected | 20 | 10 | 10 | 0.42 USD | 5.00 USD |
| High | 40 | 25 | 30 | 2.14 USD | 25.70 USD |

Assumptions, not measured: 11,300 input tokens for the first comment (rules 2,000, posting 1,500, CV 2,000, evidence 4,500, draft and keywords 1,300), 150 more for each later comment, 1,500 output tokens for each answer, no discount for repeated text. One duplicate check of 145 roles costs about 0.003 US dollars. Processing in Europe costs 10% more.

The first ten real calls on 24 December used 6,823 to 7,456 input tokens and 304 to 1,437 output tokens, about 0.0012 US dollars each. One duplicate check of 150 roles used 16,011 input and 175 output tokens, about 0.0017 US dollars. So the table is on the safe side, even with the extra call for corrections.

Since 25 December, Add posting can also use the model. One posting needs at most about 7,400 input and 600 output tokens, about 0.001 US dollars (estimate). The first seven real calls used 410 to 5,789 input and 46 to 347 output tokens, at most 0.0006 US dollars each. Pages with labelled job data need no model.

Since 27 December, the model reads each complete posting [in the background](../docs/daily_search.md#the-ai-reading). Measured with the first 150 postings: 3,018 input and 696 output tokens on average, 0.00065 US dollars each. At this rate, 104 roles on the board cost about 0.07 US dollars, also each time the CV changes, and 10, 25 or 60 new postings a day cost 0.19, 0.49 or 1.17 US dollars a month.

**Time saved (assumed)**

| Level | Minutes saved for each application | Hours saved a month | 3 hours of setup and testing are paid back after |
| --- | ---: | ---: | ---: |
| Conservative | 5 | 0.8 | 36 applications |
| Expected | 15 | 5.0 | 12 applications |
| High | 25 | 16.7 | 8 applications |

The model cost is too small to decide the ROI. The minutes decide it, and nobody has measured them yet.

**What to measure in card AI-03**

1. Minutes for one application: five with the rule-based draft, five with the assistant.
2. Comments until the letter is good enough to send.
3. Wrong facts: found by the app, and found only by me.
4. Duplicate check: right marks, wrong marks, missed roles.
5. Tokens for each call in the Render log, and the monthly amount in the OpenAI account.

**Keep it if** the five tests save at least 10 minutes on average, no invented fact slips past the checks and I would send at least four of the five applications. Otherwise use the chat only for the letter or remove the key.

## Sections to fill

| Section | Input needed | Status |
| --- | --- | --- |
| Upfront costs | Hours spent building, hourly rate | To collect |
| Ongoing costs | Monthly Render, Firecrawl and OpenAI invoices, maintenance hours | To collect |
| Business value | Minutes per search day and per application, by hand and with the app | To measure |
| ROI after 12 and 36 months | Conservative, expected and high case | After the inputs |
| Break-even | Minutes saved per application to cover the costs | After the inputs |
| Assumptions | One line per assumption with its source | After the inputs |
| Risk register | Risk, likelihood, impact, what reduces it | To write |

## Risks the guides already name

- A rule misreads unusual wording and hides a good role.
- A job source changes its interface or stops answering.
- A claim in a draft is wrong and is not checked before sending. The assistant raises this risk, because its text sounds convincing.
- The assistant makes a claim stronger than the evidence. The checks compare figures, tools and names, not the strength of a sentence.
- Letters from the same model start to sound alike. The app warns only when two drafts share the same phrases.
- OpenAI changes the price, the terms or the model. The model name is one setting, but the format file needs a new test.
- A backup file with personal data ends up in the wrong place.
