# Semantic dementia and the borders of the subject in IIT

**Question.** When meaning is lost, is experience changed or only knowledge? **Answer for IIT 4.0:** it depends on whether the semantic hub lies inside the main complex.

| Folder | Content |
|---|---|
| `theory/` | Isabelle/HOL proofs, one session per folder (`hub/` is the clinical part) |
| `sim/` | PyPhi 2.0 calculations; every quoted number comes from `summarise.py` |
| `results/` | raw CSV files and `summary.md` |
| `paper/submission/` | **start here**: rewrite file (R Markdown to Word), highlights, checklist for *Consciousness and Cognition* |
| `paper/manuscript/` | full reference draft, written with AI, **not** by PaperOrchestra; not to be submitted as it is |
| `paper/raw_materials/`, `paper/template_cc/` | input for PaperOrchestra |

## Rebuild

Proofs (about a minute):

```bash
cd theory && isabelle build -d . IIT_Exclusion IIT_Exclusion_Ties IIT_Exclusion_Locality IIT_Exclusion_Hemispheres IIT_Exclusion_Moon IIT_Hub
```

Numbers, figures, paper materials (needs PyPhi 2.0 at commit `fca6b1f`, matplotlib, Graphviz):

```bash
python sim/summarise.py && python sim/figures.py paper/raw_materials/figures && python paper/build_materials.py
```

The simulations themselves (`lesion.py`, `gentle.py`, `atrophy.py`, `fragility.py`, `survey.py`, `large.py`, `similarity.py`, `concepts.py`, `concepts_on.py`, `active.py`) take minutes per seed; usage is at the top of each file. `atrophy.py` was stopped by a time limit, so a rerun on another machine can keep a different number of networks per seed; the networks and their order are fixed by the seed.

PaperOrchestra (needs a Gemini or OpenAI key; sends the materials to that provider and to Semantic Scholar):

```bash
python paper_writing_cli.py --raw_materials_dir <repo>/Computational_Metaphysics/iit/paper/raw_materials --latex_template_dir <repo>/Computational_Metaphysics/iit/paper/template_cc --output_dir <out>
```

## Read before citing

* Toy networks of five to seven units. They show what the theory says, not what happens in patients.
* Two assumptions about phi_s (`DEAD`, `SPLIT` in `hub/Hub.thy`) are assumed, not derived.
* The hub is not special: losing any member of the subject changes content just as early.
* The 2026-formalism runs reuse the networks of seed 1. Do not pool them with the 2023 runs.

The idea to use semantic dementia as the test case is the author's. Proofs, code and the reference draft were made with an AI coding assistant.
