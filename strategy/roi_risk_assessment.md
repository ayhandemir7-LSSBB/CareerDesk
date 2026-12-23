# ROI and risk assessment

[Home](../README.md) · [Board, card ROI-01](../board.md)

**Status on 23 December 2026: planned, not started.** This page is an outline. It contains no calculation and no result yet.

## The question to answer

Does Career Desk save more time than it costs, compared with searching and tailoring by hand?

## What is already known

| Fact | Source |
| --- | --- |
| Hosting is one paid Render service (plan `starter`) with a 1 GB disk | [render.yaml](../render.yaml) |
| Matching and drafting use no language model, so there are no model costs | [backend](../backend) |
| Optional Stepstone search uses about 660 Firecrawl credits in a month with 22 working days | [Daily search](../docs/daily_search.md#arbeitsagentur-and-stepstone) |

## Sections to fill

| Section | Input needed | Status |
| --- | --- | --- |
| Upfront costs | Hours spent building, hourly rate | To collect |
| Ongoing costs | Monthly Render and Firecrawl invoices, maintenance hours | To collect |
| Business value | Minutes per search day and per application, by hand and with the app | To measure |
| ROI after 12 and 36 months | Conservative, expected and high case | After the inputs |
| Break-even | Minutes saved per application to cover the costs | After the inputs |
| Assumptions | One line per assumption with its source | After the inputs |
| Risk register | Risk, likelihood, impact, what reduces it | To write |

## Risks the guides already name

- A rule misreads unusual wording and hides a good role.
- A job source changes its interface or stops answering.
- A claim in a draft is wrong and is not checked before sending.
- A backup file with personal data ends up in the wrong place.
