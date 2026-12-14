# Richard J. Reyes — Research Site

Source for [rickyjreyes.github.io](https://rickyjreyes.github.io/), the public research portal for Richard J. Reyes's work on Wave Confinement Theory (WCT) and related research.

## Purpose

The site is optimized for readability, access, and research navigation. A new reader can quickly answer:

- Who is Richard J. Reyes, and what is Wave Confinement Theory?
- Which paper should I read first? (a four-paper "Start here" path)
- What does each paper ask, claim, and rely on for evidence?
- Which results are derived, simulated, measured, proposed, or unresolved?
- How can the work be cited or reproduced?
- How can the core concepts be explored visually? (interactive glossary, equation explorer, maps, timeline, dependency graph, and toy simulation playground)

Three destinations are kept distinct throughout:

- **This website** — accessible summaries, research-status labels, publication discovery, and [interactive research tools](https://rickyjreyes.github.io/tools/).
- **GitHub research hub** ([`geometry_of_resonance`](https://github.com/rickyjreyes/geometry_of_resonance)) — equations, manuscripts, simulations, and the technical archive.
- **Zenodo** — permanent DOI records and downloadable releases.

## Structure

- `index.html` — homepage: identity, the WCT idea, the four-paper reading path, research branches, latest releases, and the archive link.
- `tools/index.html` — standalone interactive WCT tools: glossary hover cards, equation explorer, concept graph, research timeline, paper dependency graph, and educational simulation playground.
- `publications/` — generated per-publication landing pages plus the searchable archive (`publications/index.html`).
- `data/publications.json` — the single source of truth for every publication (title, date, DOI, category, research-status label, plain-language overview, evidence type, limitations, assets, and related works).
- `scripts/build_scholar_site.py` — generates the publication pages, archive index, and all machine-readable exports.
- `styles.css`, `publications/paper.css` — responsive visual design.
- `script.js` — mobile navigation and the scrolled-header state.
- `404.html` — fallback page.
- `robots.txt`, `sitemap.xml`, `feed.xml`, `llms.txt` — indexing and discovery support.

## Generated outputs

Running the build script regenerates these from `data/publications.json`:

- `publications/*.html` — one machine-readable landing page per release, with visible citation data, a research-status label, a plain-language overview, research assets, related works, Highwire Press metadata, Dublin Core metadata, and Schema.org `ScholarlyArticle` markup.
- `publications/index.html` — the complete chronological archive with search, category/status/year filters, and DOI display.
- `publications.bib`, `publications.ris`, `publications.json` — BibTeX, RIS, and JSON exports.
- `sitemap.xml`, `feed.xml`, `llms.txt`, `CITATION.cff`, `codemeta.json`.

## Building locally

```sh
python3 scripts/build_scholar_site.py
```

No external dependencies are required (standard library only). On `main`, the
GitHub Actions workflow in `.github/workflows/build-scholar-site.yml` runs the
same script and commits any regenerated files. The site deploys through GitHub
Pages.

## Editing publications

Edit `data/publications.json` and rerun the build script — do not hand-edit the
generated files in `publications/`. DOI values, titles, and dates are
authoritative and should match the Zenodo records exactly.

### Scholarly discovery and static overlap

The workflow renders the full overlap inventory directly into the page from the
same dated records, relationship overrides, and row renderer used by the
interactive filters. Run `node scripts/build_static_overlap.mjs` after editing
any overlap data, and use `--check` for a freshness check.

After the regular metadata generators, run
`python3 scripts/enrich_scholarly_metadata.py` to enrich the existing
ScholarlyArticle and author identity records. Use `--fetch` to mirror each
version-specific Zenodo PDF into `publications/<slug>.pdf`. The script verifies
the exact DOI, PDF signature, size and Zenodo checksum, and records the SHA-256
and source in `data/publication_pdfs.json`. Only verified local files receive a
visible full-text link, citation_pdf_url and Schema.org PDF encoding.
If a release has multiple PDFs, set its exact `pdf_filename` in
`data/publications.json`; the generator never guesses. Use `--require-all`
when complete PDF coverage is required. The build logs report missing PDFs.
