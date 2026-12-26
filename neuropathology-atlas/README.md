# Neurohistopathographia

An R Markdown atlas of the human brain under the microscope, in two sections: normal anatomy and pathology.
It combines a searchable catalogue of the [WashU neuropathology atlas](https://neuropathologyatlas.wustl.edu/)
with written, referenced pages. Study and teaching only.

## Open it

You need R with `rmarkdown`, `readr`, `htmltools` and `DT`, and an internet connection (images load from their source).

```r
setwd("neuropathology-atlas")
rmarkdown::render_site()
browseURL("_site/index.html")
```

## Use the catalogue as data

```r
library(dplyr)
atlas <- readr::read_csv("data/wustl_images.csv")
atlas |> filter(grepl("Substantia nigra", region), stain == "H&E") |> count(disease, sort = TRUE)
```

Stain, region and lesion labels are automatic, taken from titles and captions. Read the caption before relying on one.

## Files

| Path | What it is |
|---|---|
| `disease-*.Rmd`, `region-*.Rmd`, `compare-*.Rmd` | The written pages |
| `research-*.Rmd` | New papers, one page per quarter |
| `data/paper_log.csv` | Every paper the search found, with the decision and the reason |
| `scripts/find_papers.R`, `scripts/read_paper.R` | Find new open-access papers; read one in full |
| `scripts/UPDATING.md` | How the automatic updates work, and their rules |
| `data/wustl_images.csv` | One row per WashU image |
| `data/paper_figures.csv` | Openly licensed figures from papers and image collections, with licence, link and legend |
| `plates/`, `scripts/allen_plates.py` | Plates cropped from the Allen Human Reference Atlas, and the script behind the first ten. The later ones were cut with the same service; `data/allen_crops.csv` gives their positions. Non-commercial use only |
| `references.bib` | References |
| `data/source_access.csv` | For each cited paper, whether it was checked in full text or only as an abstract |
| `scripts/harvest_wustl.R`, then `scripts/build_catalogue.R` | Rebuild the catalogue (about 20 minutes, resumable) |
| `scripts/download_images.R` | Optional local copy of the images, by disease |
| `scripts/check_links.R` | Checks that the images still load |
| `scripts/build_artifact.R`, `artifact/template.html` | Bundle the rendered site as one page in `_artifact/`. `artifact/words.yml` holds the wording of its home page |
| `scripts/pack_artifact.R` | Turn that into `_publish/`, the folder to upload. An artifact holds at most 512 files and 256 MiB, plus 1 GiB of assets, so the large anatomy plates are assets and photos are packed page by page. All are recompressed without loss. Needs `jpegtran` and `cwebp` |
| `data/asset_ids.csv` | The plates already uploaded as assets, with their addresses |
| `data/pairs.csv`, `compare-viewer.Rmd` | The side-by-side viewer: one row per pair of images. Both must already be on a page |
| `data/structures/`, `region-structures.Rmd` | The structure index: the Allen list, the facts (`acronyms\|P, C or A\|fact`) and the sources of those checked. `functions.csv` says what each main structure does; `same_as` lets a gyrus or tract use another's text, and `function_table()` in `R/structures.R` prints the table on each region page |
| `viewer/` | Script and style of both |
| `tests/testthat.R` | Tests |

Patient histories stay at the source, because this repository is public.
For a private copy: `KEEP_HISTORIES=yes Rscript scripts/build_catalogue.R`.

## Add a page

Copy `disease-psp.Rmd`, pick images by `image_id`, and add the page to `_site.yml`.
`W("WU-…", "what to look for")` shows an image with its caption and credit; it stops with an error if the credit or link is missing.

## Image quality

- Paper figures are used at the publisher's full size. Where the paper's PDF holds a larger copy, or the server refuses, the figure is taken from the paper's open PDF (`pdfimages -all`), kept in `plates/` and marked in the `changes` column.
- WashU images are the atlas's 595-pixel previews. Its `robots.txt` closes the full-size originals to scripts.
- To use an original you have permission for, save it as `images/originals/<image_id>.jpg`. `scripts/build_artifact.R` uses it in place of the preview.

## Status

Written: two foundation pages (stains; basic reactions and artefacts), thirteen regions, an index of structures, thirty-four diseases, ten comparison pages and a quarterly page of new research. The navigation menu in `_site.yml` lists them.
Self-test: the questions are rows in `data/selftest.csv`; add a row to add a question. The image can be any `image_id` from the WashU catalogue or `figure_id` from `data/paper_figures.csv`. If it is a figure on the page named in the `page` column, the answer links to it there; otherwise the answer links to that page as further reading, and the image is bundled for the self-test.
The spinocerebellar ataxia page uses paper figures, because WashU has no album for them.

## Credit

WashU images: "Image courtesy of Robert Schmidt". Other terms are on the Sources page.

## Copies that work offline

After `Rscript scripts/build_artifact.R`, run `python3 scripts/export_offline.py`. It writes two files to `_export/` (not committed):

- `Neurohistopathographia.zip` for a computer: unzip it and open `index.html`. Everything works and images are at full quality.
- `Neurohistopathographia.epub` for a phone or tablet: the written pages as an e-book, with large plates reduced to 1,600 pixels. The viewer, structure index, self-test and catalogue search are not in it.
