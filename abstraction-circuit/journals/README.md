---
title: "Which pack to send, and how"
---

**Send the paper to one journal at a time.** Sending it to two at once breaks every journal's rules. Move to the next pack only after a rejection or a formal withdrawal.

| Order | Journal | In the pack | What is stressed |
|---|---|---|---|
| 1 | *Neural Networks* | manuscript, highlights, cover letter, supplementary methods | An abstract code is weak evidence of use |
| 2 | *Cognitive Neurodynamics* | manuscript, title page with declarations, cover letter, online resource | Forming against expressing an abstraction; the clinical prediction |
| 3 | *Journal of Computational Neuroscience* | manuscript with declarations, cover letter, online resource | Several theories tested by lesions in one circuit |

Methods, results, figures and references are identical. Title, abstract, keywords, letter, declarations and section numbering differ. None of the science was changed to suit a journal.

# How sure the rules are

| Journal | Author rules read | Free route |
|---|---|---|
| *Neural Networks* | Live page, 28 December 2026 | Confirmed: subscription route |
| *Cognitive Neurodynamics* | Archived copy, 8 May 2026 | **Not confirmed.** Check "How to publish with us" before sending |
| *Journal of Computational Neuroscience* | Archived copy, April 2021: **old** | Archived page, December 2024: no charge on the subscription route |

Springer's site was down each time it was tried. Reread each page on the day you submit. *Journal of Cognitive Neuroscience* is left out: it charges 1,500 US dollars, with a waiver only on request.

# How to work

1. Rewrite the text in pack 1 only. When it is final, the same text goes into the other packs.
2. Fill in everything in [square brackets]: name, affiliation, repository link and the statements marked "Confirm".
3. Sign the AI statement only once it is true: it says you checked the code, the analysis and the text.
4. Redraw Figure 1 yourself.
5. References were fetched by DOI. Titles keep each publisher's capitals. Some papers were read only in part; `paper.docx` marks which. Read those you rely on.
6. Decline open access at acceptance. It is the paid route.

`Rscript R/make_journal_versions.R` rebuilds the packs from `paper.Rmd` and **overwrites these Word files**. Do not run it after you start editing here.
