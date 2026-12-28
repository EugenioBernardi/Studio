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

## Pilot, seeds 101-104 (27 December 2026)
12,000 trials are enough: premises 0.923 (all four at least 0.86). B>D and G>I: 0.655 (0.83, 0.62, 0.48, 0.69).
**The linking test was not valid as designed:** after 100 trials E>F itself was chosen only 0.36 of the time. In training E always lost and F always won, so the new fact first has to overturn that.

**Change made after seeing this:** E>F is trained until it is learned (at least 0.80 of the last 100 trials, checked every 100 trials, at most 3,000), and sham gets the same number of trials for that seed. Fixed 100 and 500 trials stay as secondary time points. Seeds that never learn E>F are reported and cannot be counted as linking. Tried first on the same four pilot circuits.

### Pilot, reread with enough probes
The first probes were too few (8 for E>F, 16 for B>D and G>I; single probes are nearly all-or-none). Now about 120 for each key measure. Same four circuits: premises 0.855, B>D and G>I 0.645, E>F after linking 0.646 (0.51, 0.78, 0.56, 0.74), against 0.229 after sham.
First-list items chosen across lists: trained 0.437, linked 0.435, sham 0.345. Linking to criterion also cost old knowledge (premises 0.855 to 0.684; sham 0.783). Exploratory: the new fact is not simply held as a separate context (0.79 after E>F trials, 0.69 after old pairs).
The conjunctivity index was wrong once probe numbers differed between displays; fixed and tested before use.

## Plan for 20 seeds, fixed now
**Seeds 201-220**, never used. Version 1, frozen, nothing tuned.

Training conditions, 12,000 trials each: intact; hippocampus silenced; Hebbian learning blocked; lists intermixed instead of in blocks.
Test-time lesions of the intact circuits: hippocampus silenced; the same share of random PFC excitatory cells silenced as in the first task (80 of 160; first written as 20% by mistake, corrected before any lesion ran); gates always open.
Linking to criterion with matched sham: intact; intermixed; and intact circuits with Hebbian learning blocked during linking.

**Gate:** at least 15 of 20 intact seeds with premises at or above 0.80 (last 2,000 trials). Otherwise the lesions are not used to judge the theories.

**Primary contrasts** (all 20 seeds, two-sided exact sign-flip test, Holm over the 6; interval = bootstrap 95%):
1. Intact B>D and G>I against 0.5.
2. Linking: across-list choice, linked minus sham.
3. Hippocampus silenced in training minus intact, B>D and G>I.
4. Hippocampus silenced at test minus random PFC silencing, B>D and G>I.
5. PFC conjunctivity against B>D and G>I over seeds (Spearman, permutation test; predicted negative).
6. Linking effect, blocks minus intermixed.

**Reading rules**
- Contrast 2 counts as a test of reorganisation only in seeds whose probed E>F is above 0.5 after linking. With fewer than 10 such seeds: "not testable, the circuit cannot take in the new fact".
- "Linking present" needs contrast 2 above zero **and** the conflict pairs above 0.5. A positive contrast 2 alone can come from sham getting worse, as in the pilot, so linked minus trained is shown beside it.
- For 3 and 4 the premises are shown beside the inference. If premises fall too, the lesion is not specific to inference.
- Hebbian blocking during linking is interpreted only if linking is present.
- No effect is claimed from a non-significant result; intervals are given.

## Result (28 December 2026, seeds 201-220)
Gate passed: 20 of 20 learned the premises (0.94). **None of the six primary contrasts is significant after correction.** Full table: `results/ti_confirm.txt`.

| Contrast | Mean [95% CI] | p | Holm |
|---|---|---|---|
| 1. B>D, G>I minus 0.5 | 0.099 [0.034, 0.160] | 0.011 | 0.064 |
| 2. Linked minus sham, across lists | -0.015 [-0.071, 0.039] | 0.59 | 0.72 |
| 3. Hippocampus silenced in training, B>D | 0.036 [-0.013, 0.086] | 0.18 | 0.72 |
| 4. Hippocampus minus random PFC at test, B>D | 0.103 [0.011, 0.189] | 0.044 | 0.22 |
| 5. PFC conjunctivity against B>D, rho | 0.313 | 0.18 | 0.72 |
| 6. Linking, blocks minus intermixed | 0.032 [-0.011, 0.076] | 0.18 | 0.72 |

Reading, by the rules above:
- **Linking was testable (17 of 20 seeds took in E>F) and absent.** In those seeds linked minus sham is -0.012 [-0.074, 0.048]; conflict pairs 0.400 [0.350, 0.445], below 0.5. The interval still allows a small effect. Hebbian blocking during linking is not interpreted, because linking is absent.
- **Contrast 4 is not informative.** The random PFC lesion abolished choice altogether (premises 0.52), so its lower B>D is not specific. Beside intact, the hippocampal lesion left B>D unchanged (0.007 [-0.044, 0.058]) and cost premises 0.072: the opposite of what relational memory predicts.
- **Hippocampus or Hebbian learning blocked in training:** premises stay above 0.90 and B>D does not fall reliably. This version of the circuit does not need its hippocampus for this task.
- **Conjunctivity is low (0.14) and yet B>D is weak;** the sign of the correlation is opposite to the prediction, not significant.

Exploratory (`results/ti_explore.txt`): inference is 0.73 [0.70, 0.77] for untrained pairs with an end item, where win history suffices, against 0.60 [0.53, 0.66] for the inner pairs. Across lists the circuit prefers the item with the better place in its own list (0.70 with an end item, 0.57 without). Both fit choice by each item's reward history more than a shared relational order.

Limits: one task length; the circuit was set up for another task and not tuned for this one; linking also damaged the premises (0.87 to 0.70), so a link could be masked by interference.
