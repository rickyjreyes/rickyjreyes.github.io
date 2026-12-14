#!/usr/bin/env python3
"""Offline tests for DOI PDF integrity and rich scholarly metadata."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import enrich_scholarly_metadata as m


class ScholarlyMetadataTests(unittest.TestCase):
    def test_pdf_mirror_and_metadata(self):
        pub = {"slug": "fixture", "title": "Fixture", "doi": "10.5281/zenodo.123"}
        content = b"%PDF-1.7\nfixture\n%%EOF"
        record = {"doi": pub["doi"], "files": [{"key": "research paper.pdf",
                    "size": len(content), "checksum": "md5:" + hashlib.md5(content).hexdigest()}]}
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "publications").mkdir()
            (root / "researcher").mkdir()
            article = '<script type="application/ld+json">' + json.dumps(
                {"@type": "ScholarlyArticle", "author": {"@type": "Person"}}) + '</script>'
            base = '<head><meta name="citation_technical_report_number" content="bad">' + article + '</head><div class="paper-actions"></div>'
            path = root / "publications/fixture.html"
            path.write_text(base)
            person = '<script type="application/ld+json">{"@type":"Person"}</script>'
            (root / "index.html").write_text(person)
            (root / "researcher/index.html").write_text(person)
            with patch.object(m, "ROOT", root), patch.object(m, "fetch", side_effect=[json.dumps(record).encode(), content]):
                entry = m.archive_pdf(pub)
                self.assertTrue(m.verified(pub, entry))
                self.assertIn("research%20paper.pdf", entry["source"])
                self.assertEqual(m.enrich([pub], {"fixture": entry}), 1)
                output = path.read_text()
                self.assertIn('name="citation_pdf_url"', output)
                self.assertIn("application/pdf", output)
                self.assertNotIn("citation_technical_report_number", output)
                self.assertIn(m.ORCID, output)
                self.assertIn(m.ZENODO_WORKS, (root / "index.html").read_text())
                m.enrich([pub], {"fixture": entry})
                self.assertEqual(path.read_text(), output)
                m.pdf_path(pub).write_bytes(b"invalid")
                self.assertEqual(m.enrich([pub], {"fixture": entry}), 0)
                self.assertNotIn('name="citation_pdf_url"', path.read_text())

    def test_wrong_doi_and_ambiguous_files(self):
        pub = {"slug": "fixture", "doi": "10.5281/zenodo.123"}
        for doc in ({"doi": "10.5281/zenodo.999"},
                    {"doi": pub["doi"], "files": [{"key": "a.pdf"}, {"key": "b.pdf"}]}):
            with patch.object(m, "fetch", return_value=json.dumps(doc).encode()):
                with self.assertRaises(ValueError):
                    m.archive_pdf(pub)


if __name__ == "__main__":
    unittest.main()
