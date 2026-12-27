# Why do 14 of 20 seeds stall below 0.80?

Exploratory, on the used seeds 21-40. Nothing here can confirm anything; it can only choose what to fix. Written before running.

## Already visible in the confirmation data (so not predictions)
- Turning the NMDA-like current off at test raised accuracy in several weak seeds (22, 24, 27, 31) and lowered it in others (23).
- Turning all plasticity off did not rescue weak seeds, which speaks against ongoing learning as the main cause.

## Every settled error (trial > 10 in its block) gets one cause
| Cause | Definition | If this dominates |
|---|---|---|
| Lapse | The circuit favoured the right action but the random choice went the other way | Choice noise sets the ceiling: not a memory problem |
| Hippocampus wrong | Favoured the wrong action; context decoded wrongly from hippocampus before the stimulus | The hippocampal context code is the weak link |
| PFC wrong | Favoured the wrong action; hippocampus right, PFC wrong | Transfer to, or holding in, PFC is the weak link |
| Readout | Favoured the wrong action; both right | The striatum does not use a context that is there |

Decoders are trained on half the blocks and tested on the other half. The leading cause is the one whose rate differs most between seeds that failed and passed.
**Sticking:** if PFC gets stuck, wrong-context trials come in runs, and the NMDA-like current off shortens them.

## Error found in the confirmation lesions (27 December 2026)
The lesion `no_nmda` set the flag `nmda=0`. In `circuit2.cpp` that does not remove persistent activity: it switches maintenance cells back to version 1's 1 s, gate-frozen memory. Check (seed 28, gates closed, 60 trials): trial-to-trial correlation of maintenance activity 0.998 intact, 0.9999 with the flag, 0.10 when the current is truly removed (strength 1e-9). **The `no_nmda` rows in `results/lesion2_test`, `results/confirm2.txt`, AMENDMENT-10 and results/diagnose2 therefore show "current replaced by frozen memory", not "current removed".** `R/lesion_test2.R` is left as it ran.

## Follow-up, written before running
1. **Current truly removed** at test (`nmda=1e-9`), same states, trials and seeds. AMENDMENT-10 predicted a cost to inference.
2. **Error cascade.** Seen first: after a chance slip (context right, right action favoured, wrong one drawn), next-trial accuracy is 0.26 lower than after a matched correct trial, and the hippocampal context is wrong far more often. Causal test: make the final choice less random at test (`beta_s` 12 -> 36). If slips cost only themselves, accuracy rises by about the lapse rate; if they cascade, by clearly more. This is a diagnosis, not a fix: a sharper choice also reduces exploration.

## Results (exploratory, seeds 21-40, 3,000 trials each, settled trials)
| Share of all trials lost to | 14 failed seeds | 6 passed seeds | Difference [95% CI] |
|---|---|---|---|
| Readout (hippocampus and PFC both right) | 0.103 | 0.068 | 0.035 [0.003, 0.068] |
| Lapse (choice noise) | 0.084 | 0.048 | 0.035 [0.016, 0.055] |
| PFC wrong | 0.039 | 0.015 | 0.024 [-0.011, 0.058] |
| Hippocampus wrong | 0.030 | 0.027 | 0.004 [-0.008, 0.015] |

- *(Corrected in AMENDMENT-11: the weak link is the joint signal in PFC, not the striatum.)*
- **Main bottleneck: turning context plus stimulus into a confident action.** Readout and lapses make up 0.071 of the 0.098 accuracy gap. A lapse needs a weak preference, so both point to a weak striatal drive. With context right in both areas, accuracy is only 0.82.
- **The hippocampal context code is not the limit** (0.94 failed, 0.96 passed). PFC context during the stimulus is weaker in failed seeds (0.82 against 0.88) and tracks accuracy (rho 0.86). Seed 25 is the exception: PFC errors dominate there.
- **Sticking: not supported.** Wrong-context runs in PFC last 1.4 trials on average.
- **Error cascade: real after a slip, not shown to matter overall.** Sharper choices cut lapses by 0.051 but raised accuracy by only 0.027 [0.003, 0.051] (19 of 20 seeds up, seed 36 down by about 0.16); the cascade account predicted more than the lapse reduction. 11 of 20 seeds then reach 0.80 on these trials, against 7 intact: not enough.
- **Memory current truly removed:** inference 0.768 -> 0.399, difference -0.369 [-0.418, -0.320], worse in 20 of 20. The predicted cost is present. Accuracy falls well below chance (0.26), so the circuit is pushed into systematic errors, not just left without memory. Not a theory verdict, because the learning criterion failed.
- Replacing the current by frozen memory (the mislabelled lesion) raised PFC context decoding from 0.87-0.93 to about 0.96 but accuracy by only 0.031 [0.001, 0.060]: cleaner memory alone does not solve it.

Limits: decoders are linear and trained on the circuits' own noisy trials, so "both right" may hide a context code that is present but too weak to use. The split between readout and PFC is therefore approximate.
