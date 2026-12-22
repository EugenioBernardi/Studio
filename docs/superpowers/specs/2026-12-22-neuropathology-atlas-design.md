# Neuropathology atlas: design

Status: approved by the repository owner on 2026-12-22 ("Build as proposed").

**Intent.** One searchable archive of normal microscopic neuroanatomy and neurodegenerative
neuropathology, with expert commentary attached to the images. Main use: a neurologist's own study and
teaching.

**Goals**
- Normal anatomy pages by region: cell types, layers, stains, diseases affecting the region.
- Disease pages in a fixed order: protein and isoform, gross, microscopy, stains, regional distribution,
  staging, diagnostic criteria, mimics, co-pathology, clinical correlation.
- Comparison pages for easily confused lesions.
- A catalogue that loads directly in R: disease, region, stain, lesion, source, licence, link.
- Commentary in two visibly separate layers: source captions (quoted, credited) and referenced synthesis.

**First slice.** Catalogue of the WashU neurodegeneration, prion and normal albums; PSP; midbrain; one
comparison page. The owner critiques it before other diseases follow.

**Non-goals.** Diagnostic use; quantitative image datasets; whole-slide hosting.

**Failure would be** a caption detached from its credit, a synthesis claim passed off as a source's
words, or an uncited claim.

**Approaches**
1. *R Markdown site over a CSV catalogue, images loaded from their source* (picked): fits the owner's R
   workflow and keeps the repository small. Costs: needs a connection, and links can rot; the download
   script covers both.
2. *Commit all images*: offline, but hundreds of MB in git and a wholesale mirror of someone's atlas.
3. *Link list only*: simplest, but loses the commentary, which is the point.

**Reuse rules**
- WashU: "Image courtesy of Robert Schmidt" on every image. Honour robots.txt (no `/albums/`, `/zp-core/`).
- Papers: only figures whose licence is confirmed open; legend and citation travel with the figure.
- Other sites: summarise and link until their terms are checked.

**Builder's calls.** Region, stain and lesion labels are derived by rule from captions and titles, and
are labelled as automatic. Folder: `neuropathology-atlas/`.
