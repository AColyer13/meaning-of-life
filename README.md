# The Meaning of Life

A static GitHub Pages reading of this repository’s research wiki. It compiles the real markdown pages and `research/findings.tsv` into `_site/`. It does not pick a winning answer to the question of meaning.

The published site is meant to live at [https://acolyer13.github.io/meaning-of-life/](https://acolyer13.github.io/meaning-of-life/). Routing uses `#/...` hashes, and assets use relative `./` paths, so the same build works under that project path.

## Pages

| Section | Hash route | What it holds |
| --- | --- | --- |
| Overview | `#/` | The locked brief questions, wiki counts, and a map of the sections the research files support. |
| Religious answers | `#/religious` | Ecclesiastes (KJV), Tolstoy’s *Confession*, Gallup on religion and purpose, and Pew’s religion figures. |
| Philosophical answers | `#/philosophical` | Camus, Nagel, Wolf, the absurd as two primary texts, and the 2020 PhilPapers Survey. |
| Scientific and secular answers | `#/scientific` | Frankl, the Meaning in Life Questionnaire, happiness and meaning, health and mortality estimates, and Pew and Gallup. |
| Wiki | `#/wiki` | Nineteen sources, fourteen entities, seven concepts, three syntheses, the catalog, and the log. |
| Findings | `#/findings` | Every row of `research/findings.tsv`, with status, question, and tier filters. |
| Brief | `#/brief` | `research/research-brief.md`. |
| Search | `#/search` | Client-side full-text search across pages and ledger claims. |

The repository’s earlier page list also named Practice and Personal reflection. Those pages are omitted because the research files contain no diagnostic, ritual, or first-person working note.

## Build locally

Requires Node.js with no npm packages.

```bash
node scripts/build.js
```

That writes `_site/`, including `_site/index.html` and `_site/.nojekyll`. Open `_site/index.html` in a browser, or serve the folder:

```bash
python3 -m http.server --directory _site 8080
```

## GitHub Pages

`.github/workflows/pages.yml` builds on every pull request and deploys from `main` (and from a manual run). Pull request checks compile the site without uploading a Pages artifact, so they can pass before Pages is enabled.
