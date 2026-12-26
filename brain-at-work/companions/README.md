# R companions

One R Markdown file per task. Each works the same model through in R, prints the numbers the page
prints, and draws its own figure. `atlas.R` holds the shared helpers, including the page's own
random generator (mulberry32) rewritten in R, so a companion that restates a model reproduces it
exactly rather than approximately.

They are not all the same kind of document, and each says at the top which it is.

| Companion | What it is | Compared to |
|---|---|---|
| `reach.Rmd` | the page's model, equation for equation | 1e-6 |
| `relay.Rmd` | the page's model, equation for equation | 1e-6 |
| `rule.Rmd` | the page's model, equation for equation | 1e-6 |
| `place.Rmd` | the page's model, equation for equation, same random weights | 1e-6 |
| `sequence.Rmd` | the classical rate box model of the same circuit | a fitted threshold, then predictions |
| `threat.Rmd` | Rescorla–Wagner over the page's own session | five dissociations |
| `vision.Rmd` | motion energy over a drifting grating | signs and dissociations |
| `meaning.Rmd` | the same architecture, trained again in R from a different start | three orderings |

## Running them

```bash
Rscript -e "rmarkdown::render('companions/reach.Rmd')"
```

Needs `knitr`, `rmarkdown`, `jsonlite` and `ggplot2`. Nothing else, and no network.

## Checking them against the page

```bash
node test/crosscheck.mjs
```

That runs each companion's code (not its figure), reads its `metrics` as JSON, and compares every
entry with the number the JavaScript model gives, at the tolerance stated for it. It takes about
forty seconds. If a change to either side moves a number, this is what says so.
