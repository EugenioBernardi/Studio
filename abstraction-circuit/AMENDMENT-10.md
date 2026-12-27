# Amendment 10: freeze of version 2 and its confirmation

Written 27 December 2026, before any run on seeds 21-40. Approved by the user.

## What is frozen
`src/circuit2.cpp` (md5 6263be83..., checked by `R/frozen2.R`) with fixes A, B and C of Amendment 5 and no optional mechanism: no thalamus, cerebellum, sleep, arousal or replay. 19 of 30 configurations were used; the settings were chosen because they are more biological, not because they score best.
**Training length: 48,000 trials.** From the tuning run, seeds 101-104: 36,000 trials 0.787 steady / 0.773 inference, 1 of 4 seeds pass; 48,000: 0.783 / 0.797, 3 of 4; 60,000: 0.792 / 0.798, 3 of 4. The shortest length on the plateau was taken.
**Numerical note:** the current code gives bit-identical results to the tuned code with exact arithmetic (1,500 trials). With the fast compiler settings used here, rounding differences of 1e-16 grow until runs diverge after about 1,000 trials. Single runs therefore repeat only with the same code and machine; the conclusions rest on statistics over seeds.

## Step 1: does it learn? Seeds 21-40, none excluded
Per seed, last 12,000 trials: steady accuracy >= 0.80 and the 95% interval of inference above 0.5. **At least 15 of 20 seeds must pass.** Three of four tuning seeds passed, so failing is a real possibility.
If fewer than 15 pass: reported as a failure of the criterion. Lesion results are then shown but not used to judge the theories, and the spiking version is not built on this circuit.

## Step 2: lesions at test, from the trained states (3,000 trials, paired by seed)
Main analysis on seeds that learned, because a circuit at chance cannot lose inference; all seeds shown as well.
**Costs inference:** 95% interval of the difference below 0 and Holm p < .05 over the 8 lesions. **No meaningful cost:** interval inside +/-0.05. Otherwise undecided.

| Lesion at test | Theory | Prediction (Amendment 5) | Counts against |
|---|---|---|---|
| All plasticity off | Activity-based inference (meta-RL) | No meaningful cost | A cost: version 1 owed it to frozen memory cells |
| Hebbian plasticity off | Fast plasticity | Costs inference | No cost, for the second time |
| Dopamine learning off | Relearning by reward | No meaningful cost | A cost |
| PFC plasticity off | Meta-RL | No meaningful cost once trained | A cost |
| Hippocampus silenced | Context read from hippocampus | Costs inference | No cost |
| Gates always open | Gating | Costs inference | No cost: gating not needed |
| Gates random | Gating | Costs inference | No cost |
| NMDA-like current off | Persistent PFC activity | Costs inference | No cost |

## Later steps, each planned before it runs
Lesions during training, geometry (whole context subspace against a matched control), untrained and shuffled controls, noise levels, sensitivity. Amendments 7 to 9 used these same settings, so the timing result (seeds 41-60) stands for the frozen circuit.
