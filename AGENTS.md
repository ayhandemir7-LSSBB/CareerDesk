# AGENTS.md: Career Desk

## Project
Ayhan's private job search workspace. One user, one board, live on Render. It finds roles, scores them, drafts applications and tracks interviews. Read only the README.md section that your card changes. Its quick index shows where it is.

## Stack
Python 3.11, Gradio 6, plain JavaScript (no build step), Docker on Render (Frankfurt). Optional assistant: OpenAI GPT-6 Luna through backend/ai.py. Without OPENAI_API_KEY, with the switch off or at the monthly limit the app runs on its written rules. Every request to a model goes through _ask() in backend/ai.py, so that backend/budget.py counts it.

Set up in seconds: `uv venv --python 3.11 && uv pip install -r requirements.txt && npm install --no-save --no-package-lock jsdom@31`, then `source .venv/bin/activate`. No uv? `pip install uv`.

## Repo map
app.py (server, login) | backend (search, screening, scoring, PDFs, email, assistant) | frontend (screens, drafting, gallery) | tests | data (fictional demo board, prepared answers of the demo) | screenshots | demo (public demo page, video) | docs (guides) | strategy | compliance | decisions | brand

## Card flow
1. Ayhan names the card. Read its row in board.md first (`grep <card ID> board.md`).
2. Work on a branch, never on main.
3. Make the smallest change that meets the card. Run the checks.
4. Report what changed and any risk. Ayhan reviews and merges.
5. After his yes, move the card to Done in board.md with the date of his approval. Add decisions and the approval to decisions/decision_log.md.
6. Say in the report whether a deploy is needed. It is not if this prints nothing: `git diff --name-only <live commit> origin/main -- app.py site_icons.py backend frontend requirements.txt Dockerfile .dockerignore render.yaml`
7. Never wait twice or for a fixed time. After a merge, `git diff --quiet <tested commit> origin/main` shows whether main is what the checks already passed. If it is, report right away. While a check or deploy runs, ask for its status every 10 seconds instead of one long sleep.

## Checks
- While you work, run only the part you change, for example `python tests/run.py scoring`. Before the push, run everything once: `python tests/run.py`.
- A new file the app needs at runtime must be added to .dockerignore and tested. PRs 2 and 8 fixed files that were missing in the Docker build.
- The demo page opens the real files from frontend/, and the real app prepares its answers. After a change of the rules, the drafts or the demo texts, run `python demo/make_answers.py`. A new action in app.py also needs an answer in demo/answers.js.
- After a scoring change, recalculate the table in README section 3 and update docs/daily_search.md and the screenshots.
- Before and after a scoring change, run the golden set and name its three results in the report, without and with the AI readings (docs/setup_guide.md, section "Golden set"). Ayhan has the private files.

## Definition of Done
All checks pass on GitHub, README and guides match the app, board.md is updated, Ayhan has merged.

## Never
- Never commit a real board, CV, backup, project picture file, PDF, password or key. Use the fictional demo data.
- Never write a claim into a draft that the profile does not support. This also applies to the assistant.
- Never send the name, contact details, notes or a backup to a language model. The one note that may go is the one written for the caseworker report.
- Never let the assistant change the board, save a draft, delete or submit anything by itself. The AI reading writes only its own file, readings.json. The code calculates the scores from it, never the model. With AI off, the written rules decide alone.
- Never let the daily search, the scores, the email or the PDFs need a model. They must go on when AI is off.
- Never remove a check from open_page() in backend/providers.py. It keeps the link import away from private addresses.
- Never use colour in the CV and letter PDFs. They are always black and white.
- Never make the app contact an employer or submit an application.
- Never invent numbers or claim compliance. The planned files say "not started" until Ayhan fills them.
- Never deploy. Ayhan deploys on Render by hand.
