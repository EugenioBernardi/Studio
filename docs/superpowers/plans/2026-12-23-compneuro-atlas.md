# Atlas of Computational Neuroscience: implementation plan

**Goal:** an interactive map of eight runnable models, each with an R Markdown companion.
**Spec:** `docs/superpowers/specs/2026-12-23-compneuro-atlas-design.md`
**Architecture:** pure simulation modules, a page layer that draws them, a Node build that inlines everything into `atlas/dist/index.html`.
**Stack:** Node 22 (built-in test runner), KaTeX at build time only (to MathML), R 4.3 + ggplot2.

## Tasks
- [ ] 1. `atlas/models/*.js`: one exported `sim*` function per model, plain parameters in, arrays and summary numbers out, seeded noise. Tests in `atlas/test/models.test.js`.
- [ ] 2. `atlas/companions/*.Rmd`: independent R implementation, main figure, a `metrics` vector.
- [ ] 3. `atlas/test/crosscheck.mjs`: runs the R code and compares `metrics` with the JavaScript.
- [ ] 4. `atlas/src/`: content (`content.js`), charts (`plot.js`), pages (`app.js`), styles; `atlas/build.mjs`.
- [ ] 5. Browser check at 400, 720 and 1280 px, light and dark; README; publish privately.

## Review focus (each has a test or a browser check)
1. Slider extremes must not give NaN or hang the page.
2. Hodgkin-Huxley rate functions at their removable singularities (-40, -55 mV).
3. Drift of zero in the drift-diffusion formulas (0/0).
4. Subthreshold current in the analytic f-I curve (log of a negative number).
5. Unknown or planned model in the page address: show the map, not a blank page.
