# GDPR documentation

[Home](../README.md) · [EU AI Act](eu_ai_act_compliance.md) · [Board, card GDPR-01](../board.md)

**Status on 25 December 2026: planned, not started.** This page is an outline with notes. No legal basis has been assessed and no compliance is claimed. Not legal advice.

## What is already known

| Data | Where it is | Leaves the app? |
| --- | --- | --- |
| CV, applications, notes, drafts | `desk.json` in the data folder. On Render, a disk in Frankfurt. | When you download a backup or a report. The assistant sends the parts listed below. |
| Pictures and texts of career projects, optional | `career_projects.json` in the data folder | No. Only the signed-in Portfolio shows them. |
| Assistant, optional | Nothing is stored in the app. The chat stays in the browser tab. | Each comment sends the posting, the CV text without name and contact details, up to 20 matching examples, the must-haves of the AI reading, the three drafts and the chat to OpenAI. After a problem, one more request asks for a correction. |
| Duplicate check with a key | Nothing is stored in the app | Each click sends company, title, city, date, status and the first 300 characters of each posting to OpenAI. No CV, notes, drafts or links. |
| Add posting | A complete import is kept in a private cache and reused for one day | The server opens the link, so the site sees the server. With a key, pasted text, the text of a screenshot and the text of a page without labelled job data go to OpenAI, without the owner's name, email addresses, phone numbers and links. The name of a contact person in the posting stays in. |
| Message for the caseworker | The note and its two paragraphs are in `desk.json` | The app writes the numbers itself. **Write paragraph** sends only the note to OpenAI, without the owner's name, email addresses, phone numbers and links. The owner copies the message and sends it. |
| AI reading of postings | `readings.json` in the data folder: the lines of the posting that ask for something, a short name and a verdict for each, the line of the CV that proves it, and the scores of that day | In the background, each complete posting goes to OpenAI once, and again after a change of the CV, with the lines of the CV and the facts for scoring. The owner's name, contact line and notes, email addresses, phone numbers and links stay in the app. The name of a contact person in the posting stays in. |
| Monthly cost of the AI | `ai_usage.json` in the data folder: the month, the estimated amount and the switch | No |
| Login | A salted hash in the local data folder, or private Render settings | No |
| Search words | Saved daily settings | Requests go to the job sites |
| Stepstone search, optional | Fixed search words and public posting numbers | Goes to Firecrawl, no board or CV data |
| Morning email, optional | Summary of new roles | Goes to the owner's own Google account |
| Job alerts, optional | Separate mailbox, read-only, last seven days | No |
| Full Arbeitsagentur postings | Private cache for 90 days | No |
| Demo page | A static page on GitHub Pages with invented data. It has no sign-in, no cookies and no connection to the app. | Nothing from the app. GitHub [records the IP addresses of visitors](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). |

The demo page, the demo board and the screenshots in this public repository are fictional. The [usage video](../demo/README.md#the-usage-video) shows my own board, with the application log blurred.

## Questions to answer

| # | Question | Where to look | Status |
| --- | --- | --- | --- |
| 1 | Does the household exemption cover private use, also on a rented server? | Art. 2(2)(c) | Open |
| 2 | Notes can name recruiters and interviewers. What applies to their data? | Art. 5, 6 and 14 | Open |
| 3 | Which contracts and transfer rules apply to Render, Google, Firecrawl and OpenAI? | Art. 28 and Chapter V | Open |
| 4 | How long should applications, notes and backups be kept? | Art. 5(1)(e) | Open |
| 5 | What changes if other people use the app? | All of the above | Open |
| 6 | A CV without a name can still point to one person. What does that mean for the text sent to OpenAI? | Art. 4(1), 4(5) and recital 26 | Open |
| 7 | Postings can name a contact person. The app removes email addresses and phone numbers, but not names. Is that enough? | Art. 5(1)(c) | Open |

## Notes for the review

Written on 24 December 2026, after the assistant was added. They show where to start. They are not answers.

| Topic | Note |
| --- | --- |
| Data kept by OpenAI | OpenAI states that API data is not used for training by default and that abuse monitoring logs are kept for up to 30 days ([data controls](https://developers.openai.com/api/docs/guides/your-data)). The app asks OpenAI not to store the conversation (`store: false`). |
| Place of processing | Processing in Europe needs an approval from OpenAI's sales team ([data residency](https://developers.openai.com/api/docs/guides/data-residency)). Without it, assume that data is processed outside the EU and work through Chapter V. |
| Contract | Read OpenAI's data processing addendum and note the date and version you accepted |
| Data minimisation | Name, email addresses, phone numbers and links are removed on the server before sending. The outreach message goes without the recipient's name and without the first name of the applicant. Notes, interview history and backups are never sent. [test_ai.py](../tests/test_ai.py) and [test_reading.py](../tests/test_reading.py) check the removal at every push. |
| Employers' secrets | Evidence can hold internal figures from former employers. This is a contract question, not only a GDPR question. Review the evidence list once before the first use. |
| Information | The chat says what goes to OpenAI. **Your data → Privacy** says it too. |
| Logs | The Render log gets two token numbers for each call and an error code. No text. |

**Decided on 25 December 2026:** the standard OpenAI service, without processing in Europe, is acceptable for my own CV (D32 in the [decision log](../decisions/decision_log.md)). This is my choice for my own data. It answers none of the questions above, for example about contact persons in postings.

## Sections to fill

1. Data flow map
2. Processing activities register with legal basis and retention
3. Short DPIA screening
4. Data subject rights
5. Third-party and cross-border transfers
