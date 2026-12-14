#!/usr/bin/env python3
"""Link verified DOI-version PDFs and enrich canonical publication identities."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://rickyjreyes.github.io/"
ORCID = "https://orcid.org/0009-0005-5975-8718"
GITHUB = "https://github.com/rickyjreyes"
ZENODO_WORKS = "https://zenodo.org/search?q=metadata.creators.person_or_org.name%3A%22Reyes%2C+Richard+J.%22"
PROFILE = SITE + "researcher/#richard-j-reyes"
MANIFEST = ROOT / "data/publication_pdfs.json"
SCHEMA = re.compile(r'(<script type="application/ld\+json"[^>]*>)(.*?)(</script>)', re.S)
MAX_PDF_BYTES = 40 * 1024 * 1024


def fetch(url: str, limit: int) -> bytes:
    if urllib.parse.urlparse(url).hostname != "zenodo.org":
        raise ValueError("Expected the official Zenodo host")
    request = urllib.request.Request(url, headers={"User-Agent": "ReyesResearchSite/1.0"})
    with urllib.request.urlopen(request, timeout=90) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Response exceeds download limit")
    return data


def pdf_path(pub: dict) -> Path:
    slug = pub["slug"]
    if not re.fullmatch(r"[a-z0-9-]+", slug):
        raise ValueError(f"Invalid slug: {slug}")
    return ROOT / "publications" / (slug + ".pdf")


def verified(pub: dict, entry: dict) -> bool:
    path = pdf_path(pub)
    if entry.get("doi") != pub["doi"] or not path.is_file():
        return False
    data = path.read_bytes()
    return data.startswith(b"%PDF-") and hashlib.sha256(data).hexdigest() == entry.get("sha256")


def archive_pdf(pub: dict) -> dict:
    doi = pub["doi"]
    match = re.fullmatch(r"10\.5281/zenodo\.(\d+)", doi)
    if not match:
        raise ValueError(f"Unexpected Zenodo DOI: {doi}")
    record = match[1]
    doc = json.loads(fetch(f"https://zenodo.org/api/records/{record}", 5 * 1024 * 1024))
    if doc.get("doi") != doi:
        raise ValueError(f"DOI-version mismatch: {doi}")
    candidates = [f for f in doc.get("files", []) if f.get("key", "").lower().endswith(".pdf")]
    if pub.get("pdf_filename"):
        candidates = [f for f in candidates if f["key"] == pub["pdf_filename"]]
    if len(candidates) != 1:
        raise ValueError(f"{doi}: select one of {[f['key'] for f in candidates]} in pdf_filename")
    file = candidates[0]
    name = file["key"]
    if not 0 < int(file["size"]) <= MAX_PDF_BYTES:
        raise ValueError(f"PDF too large or empty: {name}")
    source = f"https://zenodo.org/api/records/{record}/files/{urllib.parse.quote(name, safe='')}/content"
    data = fetch(source, MAX_PDF_BYTES)
    if not data.startswith(b"%PDF-") or len(data) != file["size"]:
        raise ValueError(f"Invalid or incomplete PDF: {name}")
    checksum_type, checksum = file["checksum"].split(":", 1)
    if checksum_type not in {"md5", "sha256", "sha1"} or hashlib.new(checksum_type, data).hexdigest() != checksum:
        raise ValueError(f"Zenodo checksum mismatch: {name}")
    path = pdf_path(pub)
    path.write_bytes(data)
    return {"doi": doi, "filename": name, "source": source, "sha256": hashlib.sha256(data).hexdigest()}


def update_schema(text: str, transform) -> str:
    def replace(match):
        obj = json.loads(match[2])
        transform(obj)
        return match[1] + json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + match[3]
    return SCHEMA.sub(replace, text)


def identity(person: dict) -> None:
    person["@id"] = PROFILE
    person["identifier"] = ORCID
    person["sameAs"] = list(dict.fromkeys([ORCID, GITHUB, *person.get("sameAs", [])]))


def article_identity(pub: dict) -> dict:
    return {"@type": "ScholarlyArticle", "@id": SITE + "publications/" + pub["slug"] + ".html#article",
            "name": pub["title"], "identifier": pub["doi"], "url": SITE + "publications/" + pub["slug"] + ".html"}


def enrich(pubs: list[dict], manifest: dict) -> int:
    count = 0
    for pub in pubs:
        path = ROOT / "publications" / (pub["slug"] + ".html")
        text = path.read_text(encoding="utf-8")
        pdf = SITE + "publications/" + pub["slug"] + ".pdf"
        available = verified(pub, manifest.get(pub["slug"], {}))
        text = re.sub(r'\s*<meta name="citation_(?:pdf_url|technical_report_number)"[^>]*>[ \t]*\n?', '', text)
        text = re.sub(r'\s*<a class="button secondary scholarly-pdf"[^>]*>[^<]*</a>', '', text)
        if available:
            text = text.replace("</head>", f'\n<meta name="citation_pdf_url" content="{pdf}">\n</head>', 1)
            marker = '<div class="paper-actions">'
            if marker not in text:
                raise ValueError(f"Missing action toolbar: {path}")
            text = text.replace(marker, marker + f'\n<a class="button secondary scholarly-pdf" href="{pdf}">Read full PDF</a>', 1)
            count += 1
        found = []
        def article(obj):
            if obj.get("@type") != "ScholarlyArticle":
                return
            found.append(True)
            obj.update(article_identity(pub))
            obj["sameAs"] = list(dict.fromkeys([f"https://doi.org/{pub['doi']}", *obj.get("sameAs", [])]))
            for role in ("author", "creator", "copyrightHolder"):
                if isinstance(obj.get(role), dict):
                    identity(obj[role])
            obj.pop("encoding", None)
            if available:
                obj["encoding"] = {"@type": "MediaObject", "encodingFormat": "application/pdf", "contentUrl": pdf}
        text = update_schema(text, article)
        if len(found) != 1:
            raise ValueError(f"Expected exactly one ScholarlyArticle: {path}")
        path.write_text(text, encoding="utf-8")
    works = [{"@type": "CollectionPage", "name": "Richard J. Reyes publications on Zenodo", "url": ZENODO_WORKS},
             *map(article_identity, pubs)]
    for relative in ("index.html", "researcher/index.html"):
        path = ROOT / relative
        def person_schema(obj):
            person = obj if obj.get("@type") == "Person" else obj.get("mainEntity") if obj.get("@type") == "ProfilePage" else None
            if not isinstance(person, dict) or person.get("@type") != "Person":
                return
            identity(person)
            existing = person.get("subjectOf", [])
            keys = {work["url"] for work in works}
            person["subjectOf"] = [w for w in existing if w.get("url") not in keys] + works
        path.write_text(update_schema(path.read_text(encoding="utf-8"), person_schema), encoding="utf-8")
    return count


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fetch", action="store_true", help="Retrieve and verify missing DOI-version PDFs from Zenodo")
    parser.add_argument("--require-all", action="store_true", help="Fail unless every publication has a verified PDF")
    args = parser.parse_args()
    pubs = json.loads((ROOT / "data/publications.json").read_text(encoding="utf-8"))["publications"]
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    failures = []
    if args.fetch:
        for pub in pubs:
            slug = pub["slug"]
            if verified(pub, manifest.get(slug, {})):
                continue
            try:
                manifest[slug] = archive_pdf(pub)
            except (OSError, ValueError, KeyError) as exc:
                failures.append(f"{slug}: {exc}")
        MANIFEST.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    count = enrich(pubs, manifest)
    print(f"ScholarlyArticle and identity entries: {len(pubs)}; verified local full-text PDFs: {count}/{len(pubs)}")
    if failures:
        print("Unresolved PDF downloads (no unverified citation_pdf_url emitted):\n" + "\n".join(failures))
    if args.require_all and count != len(pubs):
        raise SystemExit("Incomplete verified PDF coverage")


if __name__ == "__main__":
    main()
