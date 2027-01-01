# Set up your own Career Desk

To look around, [open the demo](https://ayhandemir7-lssbb.github.io/CareerDesk/demo/) in your browser. To run the app itself, start with the [local version](../README.md#6-run-it). Both use a fictional applicant. The [search guide](daily_search.md) covers sources, scheduling and email. The [drafting guide](application_drafts.md) explains evidence selection and editing.

**On this page:** [Start your own board](#start-your-own-board) · [Prepare a personal board](#prepare-a-personal-board) · [Change the search and scoring](#change-the-search-and-scoring) · [Storage and hosting](#storage-and-hosting) · [Turn on the assistant](#turn-on-the-assistant) · [The demo page](#the-demo-page) · [Reading the reports](#reading-the-reports) · [Run the checks](#run-the-checks)

## Start your own board

1. Stop the demo with **Ctrl+C**. From the repository root, copy the example to the ignored `private/` folder.

   ```sh
   mkdir -p private
   cp -i data/demo_board.json private/my-board.json
   ```

2. Edit **only the private copy**. [Prepare a personal board](#prepare-a-personal-board) explains the fields. If you already have a compatible Career Desk backup, use it instead.
3. Start with a new, empty data folder and import your file.

   ```sh
   export DESK_DATA="$PWD/private/personal"
   python app.py --set-login
   python app.py --open
   ```

4. Select your filters in **Find jobs**. Local scheduling starts off and only runs while the server is running.

For later sessions, activate the virtual environment, set `DESK_DATA` to the same folder and run `python app.py --open`. Use **Your data → Download backup** before making changes. Backups contain readable personal data. Keep them out of GitHub.

**The ranking and PDF checks reflect my own job search.** Changing the profile alone leaves the Berlin and language rules in place. If the example's protected claims don't apply to you, [adapt the validation rules](#change-the-search-and-scoring) before using the documents.

## Prepare a personal board

The first-run importer expects a Career Desk JSON file. It cannot build a profile from a PDF. Use an existing backup or make a private copy of [demo_board.json](../data/demo_board.json). The example in `data/` is tracked publicly, so never edit it with your own details.

Keep `version` at 1, `revision` at 0 and `boards` as a string. For a fresh start set `jobs` and `trash` to `[]`. Edit the fields inside `profile` before the first import.

| Field | What to provide |
| --- | --- |
| `head` | Four strings in order. Use your name, headline, contact line and links. The optional email connection looks for your address in the third string. |
| `intro`, `suffix`, `example` | Your introduction, headline suffix and a writing example. Remove all demonstration text. |
| `points` | Four distinct, verifiable career highlights. |
| `sections` | At least 20 pairs of a row type and text. Keep the `CAREER TRAJECTORY` heading and one `["page", ""]` break for the current two-page layout. Edit the employment history, skills, education, dates and footer. |
| `themes` | Keep all six names from the example so the editor can find them. Replace the headline, goal, action, supporting fact and project IDs for each. |
| `cases`, `builds` | Use your own project examples or empty arrays. Give each project a unique ID, descriptive tags, your contribution and a supported result. Match `stories` in the themes to those IDs. Remove unused references. |
| `rules` | Review the approved amounts, language level and claim checks below. These values affect PDF export. |

**Before using real documents**, check the assumptions behind the example. The current validator expects a career total, a control gap, an opportunity and a synthetic pilot. It also checks the context around the pilot result and the size of its test group. If those examples do not describe your work, replace the checks with ones appropriate to your evidence. Never copy a fictional claim into an application to pass validation.

Check the JSON syntax locally without printing the contents.

```sh
python -m json.tool private/my-board.json > /dev/null
```

[Start the personal workspace](#start-your-own-board) and import your file there. Test both PDF exports against a sample role and read every page. An existing workspace protects its profile from being overwritten. To try a revised base profile, back up your board, stop the server and use a new empty data folder. For additional project evidence alone, use **Your data → Project evidence** on the existing board.

## Change the search and scoring

For routine changes, use **Find jobs** to set focus areas, locations, titles, companies and keywords. Choose **Save daily settings** for scheduled runs. The current ranking uses a preset for senior operations and transformation roles. Importing a new CV profile changes the drafting evidence and the facts that must-haves are compared with. The topics, titles and tasks still use the preset.

For a different career path or home city, adjust these parts together in your own copy.

| Change | Files and checks |
| --- | --- |
| Employer coverage and job families | [Discovery](../backend/discovery.py) defines the employer list, focus areas, title filters and ranking. [Providers](../backend/providers.py) adds employer entries and connectors. |
| City, remote eligibility and language | [Screening](../backend/screening.py) interprets requirements and scores Match. Check location filters and the Fit and Win rules in [discovery](../backend/discovery.py) too. Try required, preferred and unstated wording. |
| Must-haves and career facts | [Requirements](../backend/requirements.py) names the work areas, degrees, licences and wording it can recognise. Add your own field there. [Scoring tests](../tests/test_scoring.py) show the expected result for invented postings. |
| Schedule and digest | [Schedule](../backend/schedule.py) sets the timezone and email text. Update Berlin-specific labels, dates, links and score explanations in the [interface](../frontend/desk.js). |
| Profile format and locked claims | Keep [import validation](../app.py), [draft validation](../frontend/engine.js), [evidence selection](../frontend/tailoring.js) and [PDF checks](../backend/documents.py) consistent. If you change a theme name, update both the profile and the code that uses it. |
| Format of the CV and letter | [assistant_prompt.md](../backend/assistant_prompt.md) tells the assistant how to write. Change the format, the word counts or the example there. The app checks new documents against the table "Word counts". No code change is needed. |
| Portfolio | Start with your own career cases and add their [pictures](#pictures-for-career-projects). The original GitHub walkthroughs use specific project IDs, [gallery content](../frontend/github.js) and [card definitions](../frontend/desk.js). Replace those before showcasing your projects. |

A useful comparison is to run the same posting with one changed requirement. Check the [five expected results](../README.md#3-what-changes-a-score) before adapting the defaults. Then try two unrelated roles and verify that the CV highlights and proposed first steps respond to each posting.

## Storage and hosting

The local server listens on `127.0.0.1`. Use the URL printed in the terminal if the browser doesn't open. On macOS, the included [launcher](../Start_Career_Desk.command) starts at port 7863. Without `DESK_DATA`, the default workspace is `private/workspace`. Use the same folder every time you want to open a particular board.

- The board lives in `desk.json`. An optional `portfolio.json` can supplement an older profile. **Your data → Download backup** exports the board, including drafts, evidence and Trash.
- Pictures of career projects live in `career_projects.json` next to the board. The backup does not contain them, so keep your copy of the file.
- Keep the data folder, backups, PDFs, passwords and email setup script private. The backup is unencrypted. Login verification, search history, feedback and delivery settings are separate from the board export.
- Local and hosted copies do not sync. Back up the board before changing installations. Stop the app before moving any workspace files.

The [Render blueprint](../render.yaml) specifies one paid Docker service in Frankfurt, manual deployment and a 1 GB disk at `/var/data`. Keep one writer per disk. Set `DESK_DATA` to the mounted directory. Set `DESK_USER` and a unique `DESK_PASSWORD` through the hosting environment. Sign in over HTTPS, import a private board and verify that the board survives a restart. The [Docker build](../Dockerfile) includes only runtime files, so choose the JSON from your computer when importing.

The signed-in GitHub gallery loads small covers in a single request. Full screenshots load on opening a project. Use the thumbnails or swipe to browse. An enlarged image also has arrow controls and keyboard navigation. Zoom in to pan.

The original account's collection includes Net Worth Tracker, Career Desk, Email Thread Mapper, El Oído Plus and five Ironhack projects. The portfolio resolves older repository names for display. It leaves the imported evidence and saved drafts intact. To add a public walkthrough, register its folder in `PACKAGED_ALBUMS`, include `cover.webp` and `1.webp` through `3.webp`, and match its repository name in `frontend/github.js`. The Mapper images come from [fictional email cases](https://github.com/ayhandemir7-LSSBB/email-thread-mapper/tree/main/docs/screenshots). Career Desk uses [the demo board screenshots](../screenshots) and Net Worth Tracker the pictures of [its public demo](https://github.com/ayhandemir7-LSSBB/net-worth-tracker/tree/main/screenshots).

The [El Oído Plus cover](../frontend/github/plus/cover.webp) combines the dancer logo and the player's instrument lanes. It is the only packaged Plus image. The full walkthrough loads the two signed-in views from `DESK_PLUS_MAP_WEBP` and `DESK_PLUS_PLAYER_WEBP` on demand. The cover and process map work independently of those settings.

### Pictures for career projects

Without a file, **Career projects** shows the facts from your profile. To add pictures and details, open **Your data → Project pictures** and choose one JSON file under 12 MB. A new file replaces the old one. The server checks every text, colour and picture first.

The file has one object, `projects`. Its keys are the IDs of the career projects on your board.

| Field | Content |
| --- | --- |
| `title`, `field`, `summary`, `part`, `source` | Texts. The title replaces the internal name on the card. The internal name stays in the details. |
| `accent`, `wash` | Two colours such as `#123456` |
| `cover` | One WebP picture as base64, about 1080 × 480 |
| `screens`, `images` | Pairs of label and caption, and one WebP picture for each pair. Use empty lists for a small project. |
| `flow`, `from`, `to`, `tags` | Optional. A project with `flow` gets a process map and appears under Signature projects. |

## Turn on the assistant

The assistant writes and changes the CV and letter, finds duplicate roles with other wording, reads postings that you add and writes one paragraph of the caseworker report. It also reads each complete posting line by line in the background, and [half of Fit](daily_search.md#the-ai-reading) comes from there. Without a key, private portfolio chat still works, **Check duplicates** uses the written rules only, **Add posting** reads only pages that label their job data and **Caseworker report** has no field for a note.

1. Create a project on the [OpenAI platform](https://platform.openai.com) and add a payment method. The model GPT-6 Luna has no free tier.
2. In the project settings under **Limits**, set a monthly spend limit and turn on [Enforce a hard limit](https://developers.openai.com/api/docs/guides/spend-limits). Without that switch, OpenAI only sends an alert and keeps charging. The [cost scenarios](../strategy/roi_risk_assessment.md#notes-on-the-assistant) assume light AI use. Background readings, retries and chat all count toward your bill. The app also has [a limit of its own](#the-monthly-limit-and-the-switch).
3. Create an API key and add it in Render under **Environment** as `OPENAI_API_KEY`. For a local start, use `export OPENAI_API_KEY=...` in the same terminal. Never put the key in a file of this repository or in a chat.
4. Deploy again. **Prepare application** now shows the assistant.

| Setting | Default | When to change it |
| --- | --- | --- |
| `OPENAI_API_KEY` | none | Required for optional cloud actions |
| `OPENAI_MODEL` | `gpt-6-luna` | To test another OpenAI model. Add its price in [budget.py](../backend/budget.py). |
| `AI_BUDGET_USD` | `5` | To change the app's own monthly limit in US dollars |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Only if OpenAI has approved your project for [processing in Europe](https://developers.openai.com/api/docs/guides/data-residency): `https://eu.api.openai.com/v1` |

The Render log shows two numbers for each call, for example `AI drafts: 11300 tokens in, 900 tokens out`. It never contains text. Use them for the cost check.

[What is sent and what is checked](application_drafts.md#the-assistant).

### The monthly limit and the switch

**Your data → AI** shows the estimated cost of the month and one button, **Switch AI off** or **Switch AI on**.

| Situation | What happens |
| --- | --- |
| You press **Switch AI off** | Nothing goes to OpenAI until you switch AI on again, also after a restart. |
| The month reaches 5 US dollars | The app switches to its version without AI by itself. On the first day of the next month, Berlin time, AI is back. The button cannot lift the limit. |
| Without AI | The daily search, the scores, the email, the first drafts, your edits and the PDFs go on with the written rules. Cloud drafting, the caseworker paragraph and the AI reading pause, so Fit comes from the rules alone. Private chat remains available. |

The app counts the tokens of every request at the list price, so the amount is an estimate. One request can end slightly above the limit, because its cost is known only afterwards. A model without a price in [budget.py](../backend/budget.py) counts at 10 US dollars for one million tokens in and 50 for one million out. OpenAI's hard limit from step 2 stays the second safety net.

## The demo page

GitHub Pages hosts the [demo page](../demo/README.md) for free. Switch it on once in the repository: **Settings → Pages**, source **Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**. After a minute or two the page is at `https://<user>.github.io/CareerDesk/demo/`. Every push to `main` renews it. It has nothing to do with the hosted app.

To see it on your computer, run `python -m http.server` in the repository and open `http://localhost:8000/demo/`.

## Reading the reports

Analysis groups submissions by Berlin date. Weeks start on Monday. Activity averages include quiet and partial periods. Score averages retain zeroes and omit missing values. By default, charts show current scores for complete postings grouped by submission date. Select **Include provisional scores** to include estimates. The funnel uses the furthest recorded stage. Unknown interview histories are excluded from conversation and offer rate denominators.

Discipline fit is a separate editable label for direct, transferable or mismatched experience. Changing it leaves numerical scores intact. **Your data → Check history** can fill missing classifications and milestones from a matching Job Match Board export. ID, employer, title and application date must agree. Review incomplete entries before producing a caseworker report.

**Caseworker report** writes a message from all applications of the chosen period. The other filters change only the full list below it.

| Part of the message | Where it comes from |
| --- | --- |
| In progress | The stages Applied and Interview |
| Interviews | **Furthest stage reached**, once for each application. Set it for rejected applications too, or their interviews are missing. |
| Role areas | The role category of each application, the same as in Analysis |
| What else I did | Your note. The assistant turns it into a paragraph, and the app names every number that your note does not have. |

The sentences are two templates in [desk.js](../frontend/desk.js), search for `Guten Tag`. A line without a value disappears by itself. The counter warns above 5,000 characters, the limit of the message form of the Arbeitsagentur in December 2026. **Copy message** also saves your note and its paragraphs on your board.

## Run the checks

From the repository root with the Python environment active, run `python -m unittest discover -s tests -t .`. One PDF regression requires private fixtures. The following interface checks use fictional data and need Node.js 22 or later with `jsdom` available.

```sh
node tests/test_github_ui.js
node tests/test_interactions.js
node tests/test_scoring_ui.js
node tests/test_search_ui.js
node tests/test_tailoring.js
node tests/test_tailoring_ui.js
node tests/test_ai_ui.js
node tests/test_caseworker_ui.js
node tests/test_demo_ui.js
TEST_OLD_DRAFT=1 node tests/test_tailoring_ui.js
```

`tests/test_demo.py` also needs Node.js. It fails when the [prepared answers of the demo](../demo/README.md#change-it) are out of date.

GitHub runs all of these checks for every pull request and every merge to main through [the workflow](../.github/workflows/tests.yml).

### Golden set

Tests with invented postings show that a rule works. They don't show that the scores suit you. For that, label real roles as `strong` or `long shot` and let [golden_set.py](../tests/golden_set.py) compare the scores with your labels:

1. Download a backup under **Your data** and write your labels into a text file, one role per line: `strong | Employer | Job title`.
   Read the posting, not the scores. `strong`: your CV backs every must-have. `long shot`: at least one must-have is not in your CV. Leave unclear roles out.
2. Run `python tests/golden_set.py build backup.json labels.txt private/golden_set.json`. It takes the postings, your CV sections and your facts for scoring. Your name, contacts and notes stay behind.
3. Run `python tests/golden_set.py private/golden_set.json` before and after a change of the rules.
4. To include the AI reading, download the reading results under **Your data → AI** and add the file: `python tests/golden_set.py private/golden_set.json private/readings.json`.

It prints each role with its scores and PASS or FAIL for three targets: at least 90% of the strong roles stay recommended, at most 10% of the long shots pass as strong, and Fit ranks a strong role above a long shot in at least 90% of the pairs. With 10 strong roles, one of them moves the first result by 10 points, so add labels over time. Rules look better on the roles they were tuned on, so new roles are the real test. The file holds real postings and stays out of the repository.

The original board regressions in `tests/test.js` and `tests/test_ui.js` need a specific private snapshot. The public demo has different records. With the original fixture available, run `node tests/test.js` before the Python suite to generate the document cases. Live feeds and delivery require separate checks.

<a id="planned-documentation"></a>

## Assessments and personal handover

Read the [EU AI Act](../compliance/eu_ai_act_compliance.md) and [GDPR](../compliance/gdpr_documentation.md) assessments before enabling AI. They distinguish private use from a paid handover. See [ROI and risks](../strategy/roi_risk_assessment.md) for the setup scope, ongoing buyer costs and validation plan. Use a fresh data directory for each person. The buyer should enter their own credentials and optional API key and control access after handover. The [board](../board.md) has the cards. Use fictional or anonymised examples in public documentation.
