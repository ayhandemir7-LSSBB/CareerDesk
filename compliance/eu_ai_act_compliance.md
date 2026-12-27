# EU AI Act

[Home](../README.md) · [GDPR](gdpr_documentation.md) · [Board, card AIA-01](../board.md)

**Status on 25 December 2026: planned, not started.** This page is an outline with notes. No risk class has been assessed and no compliance is claimed. Not legal advice.

## What is already known

| Fact | Source |
| --- | --- |
| Search, Match and half of Fit follow written rules. First drafts do too. Once a posting is read, they are built around the must-haves that the model found. With AI off, everything follows the rules. | [backend](../backend), [drafting code](../frontend/tailoring.js) |
| Since 24 December 2026, an optional assistant writes and changes the CV and letter and marks duplicate roles. Since 25 December it also finds the employer, title and place in a posting that the applicant adds. Since 27 December it turns a short note into one paragraph of a message to the job centre and reads each posting line by line in the background. Half of the Fit score comes from this reading. The code calculates the score, not the model. It uses GPT-6 Luna, a general-purpose model from OpenAI. | [connection](../backend/ai.py), [rules for the model](../backend/assistant_prompt.md) |
| The applicant uses the app for their own search. No employer uses it to select people. | [README](../README.md) |
| A person checks every draft and submits every application. The assistant cannot change the board, save a draft, delete or send anything. Its readings are in a file of their own. | [Application drafts](../docs/application_drafts.md#the-assistant) |
| Win is an estimate and not a chance of getting hired | [Daily search](../docs/daily_search.md#match-fit-and-win) |

## Questions to answer

| # | Question | Where to look | Status |
| --- | --- | --- | --- |
| 1 | Which parts are an AI system under the Act: the rule-based scores, the assistant, or both? | Art. 3(1) and the Commission's guidelines on the definition | Open |
| 2 | If yes, who is the provider and who is the deployer? Does private use change that? | Art. 2 and 3 | Open |
| 3 | Annex III names recruitment and selection. Does it matter that the applicant uses the tool, not the employer? | Art. 6, Annex III point 4 and the Commission's examples for candidates (notes below) | Open |
| 4 | Do transparency duties apply to the chat and to the letters it writes? | Art. 50 | Open |
| 5 | What changes if other people use the app? | All of the above | Open |

## Notes for the review

Written on 24 December 2026, after the assistant was added. They show where to start. They are not answers. The links go to the Commission's AI Act Explorer.

| Topic | What to look at |
| --- | --- |
| Private use | [Art. 2(10)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-2) leaves out the duties of **deployers** who are natural persons and use AI in a purely personal, non-professional activity. Write down whether a private job search is one. The paragraph does not mention providers. |
| Provider | I built the app and only I use it. Check whether that makes me a provider of the assistant. In [Art. 3](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-3), "putting into service" includes supply for own use. The code is public, but the repository has no licence file, so look at Art. 2(12) on open source only if one is added. |
| High risk | [Annex III, point 4](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3) is about recruitment and selection. The Commission's [page on employment](https://ai-act-service-desk.ec.europa.eu/en/employment-0) names two tools outside this point: one that helps candidates tailor their CV to a position, and one that helps them find positions. The candidate starts and controls them, and only the candidate gets the result. Compare this with Career Desk step by step. The only [guidelines](https://digital-strategy.ec.europa.eu/en/library/draft-commission-guidelines-classification-high-risk-ai-systems) I found are a draft of 19 May 2026. The final text was announced for the end of 2026, so use that one. |
| AI reading | It compares the applicant with a job, for the applicant only. Since 27 December 2026 half of Fit comes from it. Before that, it was held against the second tool on the same [page](https://ai-act-service-desk.ec.europa.eu/en/employment-0), which ranks open positions for a candidate. That page names four conditions. Candidate starts and manages it: I run the app, and one button stops the AI. Outside the employer's control: no employer has access. Result only for the candidate: it stays in my workspace and in the email to myself. Outside the selection process: it runs before I apply, and nothing goes to an employer. On 27 December I found only the draft guidelines of 19 May. Check this again with the final text and if other people use the app. |
| Transparency | [Art. 50](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50): (1) Does the user know that this is AI? The field is called "Ask the assistant" and the text below it names OpenAI. (2) Providers must mark generated text, with an exception for standard editing. A whole letter may go beyond editing. (4) The duty to disclose AI text is about texts that inform the public. |
| AI literacy | [Art. 4](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-4) is about staff and other people who use the system on someone's behalf. Check whether anything is left for a single user. |
| Dates | Art. 50 has applied since 2 August 2026. The duties for high-risk systems in Annex III apply from 2 December 2027 ([Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng)). Check the dates again before you publish. |

**Evidence that already exists**

| Point | Where |
| --- | --- |
| Human control: edit, Undo, download by hand, tick before Trash | [assistant.js](../frontend/assistant.js), [desk.js](../frontend/desk.js) |
| Checks for invented figures, tools and names, with one round of corrections | [assistant.js](../frontend/assistant.js), [interface test](../tests/test_ai_ui.js) |
| Known limits, written down | [Application drafts](../docs/application_drafts.md#the-assistant) |
| Instructions to the model are public and versioned | [assistant_prompt.md](../backend/assistant_prompt.md) |
| A person approves each change before it goes live, written down since 23 December | [Approvals](../decisions/decision_log.md#approvals) |

**Still missing:** the test with five real applications (card AI-03) and a record of wrong answers. The first findings are D21 to D24 in the [decision log](../decisions/decision_log.md).

## Sections to fill

1. Risk classification with step-by-step reasoning
2. Mandatory requirements, if any apply
3. Conformity assessment, if needed
4. Technical documentation outline
