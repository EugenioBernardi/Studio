# Studio
A repository to creat visual biologically inspired neural networks models

## Atlas of computational neuroscience

`atlas/` holds an interactive map of computational neuroscience with twenty-four runnable models, every cell of its map filled. Open `atlas/dist/index.html` in a browser; it needs no server.

Each model has a live simulation, its equations, what it explains, where it fails, clinical links labelled by strength of evidence, references found in PubMed, and an R Markdown companion in `atlas/companions/`.

| Command, run in `atlas/` | What it does |
|---|---|
| `npm install` | Installs KaTeX, used only when building |
| `npm run build` | Rebuilds `dist/index.html` |
| `npm test` | Checks the models against known results |
| `npm run crosscheck` | Compares each R companion with the JavaScript model (needs R with `knitr`, `ggplot2` and `jsonlite`) |
| `npm run browser` | Drives the built page in Chromium (needs Playwright) |

To add a model: write `models/<id>.js` and `companions/<id>.Rmd`, describe it in `src/content.js`, replace its planned entry in `ROWS`, and add it to the two test files.
