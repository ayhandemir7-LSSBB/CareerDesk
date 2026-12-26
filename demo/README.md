# Demo page and usage video

[Home](../README.md) · [Setup guide](../docs/setup_guide.md)

## The demo page

**[Open the demo](https://ayhandemir7-lssbb.github.io/CareerDesk/demo/)** on a phone or a laptop. It shows the real screens of Career Desk on Friday 18 December 2026, with the job search of Sam Taylor. Sam, the employers and the job ads are invented. Change what you like. Nothing is saved or sent, and a reload brings Sam's board back.

GitHub Pages runs no Python, so the page has no server that could answer the screens. The real app answered beforehand.

| Part | Where it comes from in the demo |
| --- | --- |
| Screens, drafts, analysis | The real files from [frontend](../frontend), working in the browser |
| Scores, search results, duplicates, PDFs and reports | The real app calculated them for Sam's board. The answers are in [data](../data). |
| Replies of the assistant | Written in advance. The app checks them like the reply of a model. |
| Your own job ad | You can save it, and the drafts adapt to it. It gets no score, because that needs Python. |
| GitHub projects | My real ones. El Oído Plus is left out, because its repository is private. |

### Change it

1. Edit the invented texts in [sam.py](sam.py), or change the app itself.
2. Run `python demo/make_answers.py`. It needs Node.js. It asks the real app again and writes `data/demo_answers.json` and `data/demo_files.json`.
3. Run `python -m http.server` in the repository, open `http://localhost:8000/demo/` and look.

[A test](../tests/test_demo.py) asks the real app and the demo the same questions and fails when an answer differs. [Another one](../tests/test_demo_ui.js) clicks through the page.

| File | What it does |
| --- | --- |
| [index.html](index.html) | The page. It opens the real screens, on a laptop inside a phone frame. |
| [answers.js](answers.js) | Answers the screens instead of `command()` in [app.py](../app.py) |
| [sam.py](sam.py) | Sam's job ads, applications and prepared replies |
| [make_answers.py](make_answers.py), [make_drafts.js](make_drafts.js) | Ask the real app and write its answers down |
| [preview.png](preview.png) | The picture that shows when you share the link |

## The usage video

One morning with [Career Desk](../README.md) in 2 minutes and 30 seconds, narrated with [elevenlabs.io](https://elevenlabs.io). The video shows the real app with my own board from December 2026. The application log near the end is blurred.

**Recorded before the scoring update of 23 December 2026.** The video explains the earlier version of Match, Fit and Win. The [README](../README.md#3-what-changes-a-score) shows how scores work today.

[![Animated preview of the video](preview.gif)](career-desk-usage-video-720p.mp4?raw=true)

GitHub does not play videos stored in a repository, so the links below download the files.

| File | What it is |
| --- | --- |
| [career-desk-usage-video-720p.mp4](career-desk-usage-video-720p.mp4?raw=true) | The video, 720 × 1280, 9 MB, with English subtitles in the picture |
| [career-desk-usage-video.mp4](career-desk-usage-video.mp4?raw=true) | The same video in full HD, 1080 × 1920, 27 MB |
| [career-desk-usage-video.en.srt](career-desk-usage-video.en.srt?raw=true) | The same subtitles as a separate file |
| [career-desk-narration.mp3](career-desk-narration.mp3?raw=true) | The narration alone, timed to the video |
| [preview.gif](preview.gif) | The short preview used in the main README |

### Script

| Start | On screen | Narration |
| --- | --- | --- |
| 0:00 | Opening numbers | This is one morning with my job search app. |
| 0:06 | Lock screen at 8:10 | It’s ten past eight in the morning. My job search for today is already done. |
| 0:13 | The morning count | At eight o’clock, my app checked eighteen thousand, four hundred and eighty-nine job posts, from one hundred and twenty-two employers and job sites. It didn’t send me hundreds. It sent me seven. |
| 0:28 | Career Desk | This is Career Desk. I built it for my own job search in Berlin. |
| 0:33 | It knows my whole career | It doesn’t just read my CV. It knows my whole career: every role, fifty-eight career projects, and the tools I built. So the search, the scores and the documents are built around me. |
| 0:46 | The morning report | Every morning, a report lands in my inbox. Strong matches come first, with scores and a link to each job. Jobs I should double-check are listed below them. |
| 0:56 | The search | In the app, I choose the work I want, and where. It searches by itself every day at eight, or when I tap Search now. Jobs that require German, or a move to another city, are filtered out. For LinkedIn or Stepstone, one tap opens the same search there. |
| 1:13 | Three scores | Every job gets three scores, out of one hundred. Match: do my skills and experience fit the post? Fit: is it the right work, level and place? Win: how competitive would I be? And I can always see why a job matches. |
| 1:29 | The next step | I save the good ones, and the Today page shows me what to do next. |
| 1:35 | Documents for this one job | For each job, it finds the projects that prove I can do it. One tap, and it drafts a CV, a cover letter and a message, just for this role. I check the facts, edit what I want, and download the PDF. It never applies for me. I decide what goes out. |
| 1:52 | Tracking and reminders | After I apply, it keeps track of every application, and reminds me to follow up after seven days. |
| 1:59 | The big picture | Ninety-nine applications to seventy-five employers, all in one place. So I can see what works. |
| 2:06 | The job centre report | And for the Agentur für Arbeit: one tap, one full report, in German and English. |
| 2:13 | Closing message | Career Desk isn’t made to apply everywhere. It’s made to apply well. Are you looking for a job too? Should we build one for you too? Write to me by email, or on LinkedIn. |

### Where the numbers come from

| Number | Source |
| --- | --- |
| 18,489 job posts, 122 employers and job sites, 7 new matches | Search report of 20 December 2026 |
| 58 career projects | Portfolio page, 18 December 2026 |
| 99 applications to 75 employers | Analysis page, 22 December 2026 |

Narration: “Juniper”, generated with [elevenlabs.io](https://elevenlabs.io). The music was made for this video.
