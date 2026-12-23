# GDPR documentation

[Home](../README.md) · [EU AI Act](eu_ai_act_compliance.md) · [Board, card GDPR-01](../board.md)

**Status on 23 December 2026: planned, not started.** This page is an outline. No legal basis has been assessed and no compliance is claimed. Not legal advice.

## What is already known

| Data | Where it is | Leaves the app? |
| --- | --- | --- |
| CV, applications, notes, drafts | `desk.json` in the data folder. On Render, a disk in Frankfurt. | Only when you download a backup or a report |
| Login | A salted hash in the local data folder, or private Render settings | No |
| Search words | Saved daily settings | Requests go to the job sites |
| Stepstone search, optional | Fixed search words and public posting numbers | Goes to Firecrawl, no board or CV data |
| Morning email, optional | Summary of new roles | Goes to the owner's own Google account |
| Job alerts, optional | Separate mailbox, read-only, last seven days | No |
| Full Arbeitsagentur postings | Private cache for 90 days | No |

The demo board and screenshots in this public repository are fictional. The [usage video](../demo/README.md) shows my own board, with the application log blurred.

## Questions to answer

| # | Question | Where to look | Status |
| --- | --- | --- | --- |
| 1 | Does the household exemption cover private use, also on a rented server? | Art. 2(2)(c) | Open |
| 2 | Notes can name recruiters and interviewers. What applies to their data? | Art. 5, 6 and 14 | Open |
| 3 | Which contracts and transfer rules apply to Render, Google and Firecrawl? | Art. 28 and Chapter V | Open |
| 4 | How long should applications, notes and backups be kept? | Art. 5(1)(e) | Open |
| 5 | What changes if other people use the app? | All of the above | Open |

## Sections to fill

1. Data flow map
2. Processing activities register with legal basis and retention
3. Short DPIA screening
4. Data subject rights
5. Third-party and cross-border transfers
