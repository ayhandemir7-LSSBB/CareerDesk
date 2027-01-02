# MEM-01 · Daily search memory review

30 December 2026 · [Approved for release in #46](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/46) · Baseline [b0b2fdb](https://github.com/ayhandemir7-LSSBB/CareerDesk/commit/b0b2fdbefb8547695705a4662438e406ddca70b5)

Second incident: [2 January 2027](#second-incident-2-january-2027), fixed with [#56](https://github.com/ayhandemir7-LSSBB/CareerDesk/pull/56).

## Define and measure

Keep the existing 512 MiB / 0.5 CPU service, 08:00 Europe/Berlin schedule and every source. For identical inputs require identical job counts, records, scores and saved data. Targets are at most 250 MiB idle and 400 MiB peak, leaving 262 and 112 MiB free respectively. No extra infrastructure or paid calls.

Render reported an out-of-memory restart at 08:00:26 Berlin time. The preceding hour stayed near 467.5 MiB. No HTTP requests appeared in the last five minutes before the restart. The 30-second samples miss the instantaneous peak. CPU reached 0.5 during recovery. Memory was 375.6 MiB at 08:10 and about 401.6 MiB at 08:15. The daily email arrived at 08:10:36, which measures delivery latency, not compute time. The exact allocation that breached the limit is unknown. A search spike on top of a high baseline is consistent with the timing.

## Analyse and improve

| Area and location | Evidence and correction | Risk and guard |
| --- | --- | --- |
| P0.1 · backend/discovery.py, download, cache_rows and run | Download copied a bytearray to bytes. Cache encoding and decoding materialised a full feed in several representations. Use BytesIO and 32-row groups within the same gzipped JSON array. Failed futures held tracebacks until the end of the scan. Convert failures to the same status in the worker. | Keep response limits, retries, atomic replacement, partial-source rules and TTLs. Test old and new readers, truncation, Unicode and StepStone history. |
| P0.1 · backend/providers.py, parsed_page, backend/discovery.py, careers and berlin_jobs, backend/alerts.py, parse_message | BeautifulSoup links can survive until cyclic collection. Decompose each tree after extraction, including early exits. | Only extracted values escape. Test early generator close and invalid pages. No changes to open_page safeguards. |
| P0.1 · backend/schedule.py, Search.loop and backend/reading.py, Readings.plan | A local variable held the startup daily report for the lifetime of the loop. The AI queue kept a redundant score tree per eligible daily job. Release the old reference and omit the derived scores. | Weak-reference test verifies release. Recompute scores as before. Preserve reading keys, version, prompt inputs, order and budget. Neither effect has a separate production byte estimate. |
| P0.2 · backend/discovery.py, completed and run | All sources and details were submitted up front. Refill windows of eight source tasks and six detail tasks. Keep four and three active workers. | Preserve source order in the report, filtering, retries and every task. The separate agency pass already limits requests to 40 and three workers. |
| P1.1 · app.py, launch and portfolio_images | A single HTML component has no gr.State. Gradio still holds session metadata for up to 10,000 session IDs. Bound it to 64 and retain one recently viewed album. | Evicted tabs recreate empty component state. Authentication stays separate. Reopening another album may reread local files. Covers stay cached. |
| P1.2 · backend/screening.py, clean | A 20,000-entry cache held raw and normalized full descriptions. Bypass caching over 512 characters with the identical normalizer. | Longer strings can cost CPU on repeat. No scoring thresholds change. Retain the three 600-entry requirement caches, 32 hourly robots entries, permanent board, manual/daily reports, paid-source caches and 2,000 stored AI readings. |

Scraping uses requests, with no browser pool. The AI path consumes a non-streaming response. No new session, model request, forced collection, scheduler change, service or dependency was introduced. Persistent RSS alone cannot distinguish allocator retention from live objects.

## Controlled comparison

Local macOS, Python 3.12, Gradio 6.34.0. Production uses Linux and Python 3.11. Three fresh processes per version, each with one cold and two warm searches. Values are medians. A temporary sampler read process RSS about every 2 ms through discovery and scoring. Timers cover discovery only. No external traffic or actual applications were used.

The combined stress case built the Gradio UI, accessed 1,000 session IDs, loaded eight packaged albums and normalized 1,000 distinct long strings. The offline feed used all 143 employer names plus five locally enabled regional sources. Optional credentials were absent. All production registration and selection code remains intact. The older 122 count is not a cap.

| Combined workload | Baseline | Candidate |
| --- | ---: | ---: |
| Before the first search, MiB | 183.95 | 170.55 |
| Cold peak, MiB | 265.59 | 211.22 |
| Highest sampled RSS over three searches, MiB | 274.66 | 213.53 |
| RSS 250 ms after releasing the third result, MiB | 274.53 | 213.41 |
| Cold discovery, seconds | 1.012 | 1.024 |
| Warm discovery, second / third, seconds | 0.191 / 0.185 | 0.249 / 0.246 |
| Process CPU seconds, cold / second / third | 0.513 / 0.209 / 0.201 | 0.527 / 0.312 / 0.310 |

Combined peak fell 61.13 MiB (22.3%). Cold time increased 12 ms (1.2%). Third-pass time increased 61 ms (33%). Grouped decoding trades extra CPU for lower peak allocation. These are synthetic results. They cannot establish production headroom or predict live network times.

### Individual tests

- Discovery and scoring alone peaked at 126.36 versus 83.89 MiB across three passes. An intermediate run with grouped cache handling and worker cleanup before windowing reached 85.11 MiB. Grouped writes alone still reached 129.52 MiB on warm reads. Individual overlapping effects cannot be added.
- With four, three and two active source workers, the candidate peaked at 84.27, 74.50 and 66.70 MiB in single trials. Cold times were 0.974, 1.168 and 1.691 seconds. Windows of 4, 8 and 16 reached 85.91, 83.52 and 83.97 MiB. Keep four workers and eight pending or running tasks. Timing noise limits confidence in small differences.
- Separate tracemalloc tests measured live allocations for 1,000 Gradio session IDs at 3.08 versus 0.22 MiB, eight packaged albums at 2.17 versus 0.29 MiB and 1,000 unique 4,080-character inputs at 7.83 versus under 0.01 MiB. These are workload-specific Python allocations, not RSS.

### Replay and regression checks

The synthetic generator waited 15 ms per feed. The first eight returned 500 rows each with up to 10,500 filler characters. Remaining sources returned 112 rows plus one through zero-based index 39, except index 14 which raised a malformed JSON error. Two matching records per successful source shared a URL. Other roles were junior. The complete sorted-key JSON of rated reports matched across versions for each corresponding pass, including source statuses, 19,599 checked, 147 results and 147 duplicates. Matching the incident volume does not recreate its listings.

The authenticated Gradio test client exercised 72 session IDs, signed-out denial, reload, daily results and two manual searches with the fictional demo market. Each report and email digest matched its baseline counterpart. Each checked 19 listings with 11 results and four duplicates. Board bytes were unchanged. Five simulated AI requests had identical JSON and mock usage (50 input and 25 output tokens), with zero calls on repeat. There were no paid test calls. Actual production cost and model quality still require live observation.

The standard suite passed 182 tests and skipped one private PDF check. That check passed separately on both revisions with the local fixture. All ten interface commands in the setup guide passed. Both local suites emitted asyncio event-loop warnings. GitHub checks are tracked on the PR. See [lifecycle tests](../tests/test_memory.py).

## Second incident, 2 January 2027

Render reported another out-of-memory restart at 08:00:40 Berlin time, within a minute of the start of the daily search. Memory stood at 393 MiB before. The app was back after 18 seconds, searched again and the email arrived at 08:10:38.

**Pattern.** Of 16 mornings since 18 December, 13 followed a fresh deploy and passed. The other three were the second 08:00 search of the same process: 465 MiB on 19 December, out of memory on 30 December and on 2 January. So a morning right after a deploy proves little.

**Cause.** Linux (glibc) gives threads separate memory pools, up to eight per processor core. Search workers and page requests leave their pools mostly empty but reserved, and nothing clears them until the next restart. #46 made the search smaller. It did not change this.

**Test.** The live version 03dc00c, started with `python app.py` on Linux with Python 3.11 and half a CPU, with HTTPS, page views like a browser, imports and drafts between the mornings. About 19,600 invented jobs from the 166 sources, in the formats of the real feeds. Size of the process in MiB, one run for each version:

| Version | First search | After a day of use | Second search |
| --- | ---: | ---: | ---: |
| Live version, 25 pools | 402 | 505 | 545 |
| Before #46, 28 pools | 421 | 524 | 561 |
| With #56, two pools | 293 | 338 | 357 |

At the second search about 345 of the 545 MiB were empty. With and without #56 three searches found the same number of jobs and took the same time (122 to 125 seconds). With the real limit of 512 MiB the live version was stopped on the second day. With #56 it passed five mornings and never went above 352 MiB.

**Change.** `MALLOC_ARENA_MAX=2` in the Dockerfile. No source, score, schedule or application code changed. Threads may now wait for each other when they ask for memory at the same moment.

**Limits.** Invented data and one run for each version. The copy is heavier than the live server, which stood at 346 MiB after the first search. It used glibc 2.39, the Docker image has an older version. The pools of the live server cannot be seen. The comparison of 30 December and the first test of #56 on 1 January (306 to 280 MiB) had no page views and no HTTPS, so both showed too little.

## Control and rollback

Release approved on 30 December after a second identical three-search replay. The first eligible morning is the day after deployment. At release, verify the live SHA, login, board counts, search status and a PDF download. For seven consecutive 08:00 searches record the date, idle and peak memory, post-search memory, CPU, completion and email times, selected and failed sources, checked jobs, duplicates, score gaps, AI requests and tokens, and restarts. Use Render metrics and logs, the existing reports and the digest. Record missing observations as unknown. Compare like-for-like inputs for parity. A sampled peak may miss a short spike. Restart the validation window after a failure. It failed on 2 January and starts again on 3 January with #56. The first real test is the second morning without a deploy.

Stop rollout on missing sources, changed results for identical inputs, missing records, authentication failure, unexpected paid calls or another OOM. Restore the previous live deployment at b0b2fdb, then revert the merge through a reviewed PR. Keep the disk, cache, reading history, secrets and schedule intact. The previous reader accepts the new arrays. Verify the restored SHA, authentication, report and board counts before resuming validation.

For #56, remove the setting from the Dockerfile and deploy. After the failure of 2 January b0b2fdb was not restored, because it needs more memory in the same test.
