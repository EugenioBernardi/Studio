# Neuropathology atlas (first slice) plan

**Goal:** catalogue, PSP page, midbrain page and one comparison page, rendered as an R Markdown site.
**Spec:** `docs/superpowers/specs/2026-12-22-neuropathology-atlas-design.md`
**Tech:** R 4.3+, rmarkdown, xml2, httr2, dplyr, DT, testthat. Executed inline.

## Review focus
- Image with no caption: kept, caption `NA`, never given another image's text silently.
- Album spanning many pages: every page read; count checked against page count.
- Names containing `&`, `+`, parentheses: URLs still resolve.
- Interrupted harvest: resumes, does not start over.
- Figure without a credit line: rendering fails.

## Tasks
- [x] 1. `R/parse.R`: `parse_album_page(html)`, `parse_image_page(html)`; tests on saved pages.
- [x] 2. `scripts/harvest_wustl.R`: polite, resumable; `scripts/build_catalogue.R` then writes `data/wustl_images.csv`.
- [x] 3. `R/classify.R`: `classify_stain()`, `classify_region()`, `classify_lesion()`; tests.
- [x] 4. `R/render.R`: `load_catalogue()`, `atlas_figure()`, `paper_figure()`; missing credit is an error; tests.
- [x] 5. Pages: index, catalogue, PSP, midbrain, comparison, sources. Every synthesis claim cited.
- [x] 6. `scripts/download_images.R`, README, link check, render, visual check.
