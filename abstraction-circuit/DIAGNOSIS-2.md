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
