# Amendment 13: a relational task (transitive inference and list linking)

Written 27 December 2026, before any run of this task. Asked for by the user: the first task tests hidden-context inference only.

## Circuit
Version 1 exactly as frozen (`src/circuit.cpp`, `R/frozen.R`), trained from scratch on this task. No parameter is tuned and the code is not changed: only the stimuli, the correct answers and the schedule differ. If it fails to learn, that is reported.

## Task
- Ten items in two lists, A>B>C>D>E and F>G>H>I>J. Two items are shown together, left and right; the circuit chooses a side. Reward for the higher item, time-out otherwise. Item codes are random (6 of 20 channels per side, the same code on both sides); nothing in the input signals rank or list.
- **Training:** adjacent pairs of each list only, both sides, 12,000 trials, lists in alternating blocks of 50-70 trials.
- **Linking:** then only E>F, 100 trials, with a second look at 500. **Sham:** the same number of trials of B>C instead.
- **Probes:** all pairs, plasticity off, each probe a separate copy of the circuit after 3 ordinary trials, so no probe can teach anything. Measured: probability of the correct choice.

## What the task can and cannot show
Lippl et al. 2024, [10.1073/pnas.2314511121](https://doi.org/10.1073/pnas.2314511121) (via PubMed, main passages read): any learner that represents the two items separately and gets the trained pairs right **must** also get B>D right. **So transitive inference alone is not evidence of reasoning.** Linking is the critical test: such a learner changes only E and F. Miconi & Kay 2025, [10.1038/s41593-024-01852-8](https://doi.org/10.1038/s41593-024-01852-8) (preprint passages read): networks that link do so by reinstating items that are not shown; networks without reinstatement pass transitive inference and fail linking.

## Outcomes
1. **Premises:** trained pairs, last 2,000 trials, at least 0.80 correct. A seed below this has not learned the task.
2. **Transitive inference:** B>D and G>I (never shown, no end items).
3. **Linking (primary):** choice of the first-list item over {B,C,D} x {G,H,I}, linked minus sham, 100 trials. Also the conflict pairs C-G, D-G, D-H, where position within the list gives the wrong answer; full linking needs more than 0.5 there.

## Predictions
| Theory | Prediction | Counts against it |
|---|---|---|
| Fast plasticity with reinstatement | Linking present; lost if Hebbian learning is blocked during linking | No linking, or linking unaffected |
| Hippocampal relational memory | Silencing the hippocampus during training impairs B>D and spares premises; at test, impairs it too | No effect |
| Hippocampus shapes learning only (Frank 2003, [10.1002/hipo.10084](https://doi.org/10.1002/hipo.10084); mouse lesions, Van der Jeugd 2009, [10.1037/a0013990](https://doi.org/10.1037/a0013990); abstracts only) | Impairs in training, not at test | Impairs at test |
| Mixed selectivity / geometry | Seeds and areas with a more conjunctive pair code (Lippl's alpha) do worse on B>D | No or opposite relation |
| Grouping by time (our confirmed result) | Lists shown in blocks are linked more than lists shown intermixed | No difference |
| Plain associative learning | B>D passed, no linking | Linking |

**My expectation:** if premises are learned, B>D passes and linking fails, because value did not travel along the abstract code before (Amendment 8). Random conjunctions in PFC may even stop B>D.

References, labelled as not circuits: an additive error-driven learner (expected to pass B>D and fail linking) and item-by-item value learning (expected to fail both).

## Plan
Pilot on seeds 101-104, intact circuit only, to see whether the premises are learned in 12,000 trials; if not, 24,000 (the length used for the first task), nothing else. Then a fixed plan for 20 seeds with the lesions. Tested against 0.5 or against sham, paired by seed, Holm over the primary contrasts.
