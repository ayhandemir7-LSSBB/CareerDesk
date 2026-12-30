"""Offline lifecycle checks. Use only invented jobs and temporary caches."""
import gzip
import json
import tempfile
import unittest
import weakref
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from gradio.state_holder import StateHolder

import app
from backend import discovery as d, providers, reading, schedule, screening


class MemoryTests(unittest.TestCase):
    def test_old_and_new_source_files_in_both_directions(self):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / "rows.gz"
            for size in (0, 1, 31, 32, 33, 65):
                rows = [{"title": f"Berlin {i} • 🚀", "description": "a,\n] [\\\""} for i in range(size)]
                file.write_bytes(gzip.compress(json.dumps(rows).encode()))
                self.assertEqual(d.read_rows(file), rows)
                file.write_bytes(d.compressed_rows(rows))
                self.assertEqual(json.loads(gzip.decompress(file.read_bytes())), rows)
                self.assertEqual(d.read_rows(file), rows)
            file.write_bytes(file.read_bytes()[:-3])
            with self.assertRaises((EOFError, OSError, ValueError)):
                d.read_rows(file)

    def test_window_does_not_consume_the_whole_input(self):
        submitted = []
        def items():
            for n in range(150):
                submitted.append(n)
                yield n
        with ThreadPoolExecutor(max_workers=4) as pool:
            results = d.completed(pool, lambda n: n, items(), 8)
            first = next(results)
            self.assertEqual(len(submitted), 8)
            self.assertEqual(sorted([first, *results]), list(range(150)))

    def test_parser_releases_nested_tags_in_every_top_level_fragment(self):
        with providers.parsed_page("intro<article><b>Manager</b></article><!--gap--><p>Berlin</p>") as tree:
            title = tree.b.get_text()
            tags = [weakref.ref(tag) for tag in tree.find_all(True)]
        self.assertEqual(title, "Manager")
        self.assertEqual(len(tags), 3)
        self.assertTrue(all(ref() is None for ref in tags))

    def test_parser_cleanup_on_failure_and_generator_close(self):
        with self.assertRaises(ValueError):
            with providers.parsed_page("<article><b>demo</b></article>") as tree:
                child = tree.b
                raise ValueError()
        self.assertTrue(tree.decomposed)
        self.assertTrue(child.decomposed)
        with patch.object(d, "download", side_effect=[b"User-agent: *\nAllow: /",
                b'<a href="/en/jobs/123">Manager</a>']), patch.object(providers, "BeautifulSoup",
                return_value=providers.BeautifulSoup('<a href="/en/jobs/123">Manager</a>', "html.parser")) as parser:
            jobs = d.careers("Zalando")
            self.assertEqual(next(jobs)["title"], "Manager")
            anchor = parser.return_value.a
            jobs.close()
            self.assertTrue(parser.return_value.decomposed)
            self.assertTrue(anchor.decomposed)

    def test_old_report_released_on_replacement(self):
        class Report(dict):
            pass
        with tempfile.TemporaryDirectory() as root:
            search = schedule.Search(Path(root), lambda: None)
            search.reports["daily"] = Report(baseline=True)
            prior = weakref.ref(search.reports["daily"])
            def tick(now):
                search.reports["daily"] = {}
            with patch.object(search, "tick", tick), patch.object(schedule, "sleep", side_effect=StopIteration):
                with self.assertRaises(StopIteration):
                    search.loop()
            self.assertIsNone(prior())

    def test_queue_keeps_identical_inputs_without_score_tree(self):
        job = dict(title="AI Manager", description="Berlin " * 50, tier="review",
                   company="Demo", url="https://example.org/1", scores={"fit": 70})
        report = {"at": "2026-12-30 08:00", "jobs": [job]}
        with tempfile.TemporaryDirectory() as root:
            queue = reading.Readings(Path(root), None, SimpleNamespace(decorate=lambda r: r))
            queue.seen["board"] = 1
            queue.plan({"revision": 1}, report)
            queued = queue.waiting()[0]
            self.assertNotIn("scores", queued)
            self.assertEqual(job["scores"], {"fit": 70})
            self.assertEqual(reading.key(queued), reading.key(job))
            self.assertEqual(d.rate(queued), d.rate(job))

    def test_long_text_is_normalized_without_caching(self):
        text = "Über Berlin! " * 400
        before = screening._short.cache_info()
        self.assertEqual(screening.clean(text), ("uber berlin " * 400).strip())
        self.assertEqual(screening._short.cache_info(), before)

    def test_session_and_album_eviction(self):
        ui = app.make_app()
        ui.state_session_capacity = app.SESSION_CAPACITY
        holder = StateHolder()
        holder.set_blocks(ui)
        first = holder["first"]
        for n in range(app.SESSION_CAPACITY + 1):
            self.assertFalse(holder[str(n)].state_data)
        self.assertNotIn("first", holder)
        self.assertIsNot(first, holder["first"])
        self.assertEqual(len(holder.session_data), app.SESSION_CAPACITY)
        self.addCleanup(app.portfolio_images.cache_clear)
        frames = app.portfolio_images("desk")
        app.portfolio_images("fix")
        self.assertEqual(app.portfolio_images.cache_info().currsize, 1)
        self.assertEqual(app.portfolio_images("desk"), frames)
