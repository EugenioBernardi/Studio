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

## Result (27 December 2026): the criterion FAILED
**6 of 20 seeds passed; 15 were needed.** Seeds 28, 29, 30, 35, 36, 37. No seed excluded.
Final stage: steady accuracy 0.765 [0.742, 0.789], range 0.644-0.852; inference 0.760 [0.733, 0.785]; first new stimulus after a switch 0.710 [0.682, 0.736].
What failed is the 0.80 accuracy bar: the 95% interval of inference is above 0.5 in 20 of 20 seeds.
Mean accuracy changed by 0.011 [-0.010, 0.032] from 36,000 to 48,000 trials: little sign that more training would fix it.
As fixed beforehand: the lesions below are shown but not used to judge the theories, and no spiking version is built on this circuit.

Inference difference from intact, all 20 seeds [95% CI]: gates open -0.348 [-0.394, -0.298]; gates random -0.228 [-0.260, -0.195]; hippocampus silenced -0.351 [-0.402, -0.295]; NMDA-like current off -0.032 [-0.061, -0.003] (WITHDRAWN: this lesion swapped in frozen memory, see DIAGNOSIS-2.md); Hebbian plasticity off -0.004 [-0.019, 0.011]; PFC plasticity off -0.006 [-0.022, 0.009]; dopamine learning off 0.026 [0.001, 0.048]; all plasticity off 0.038 [0.017, 0.059].

**Flaw in the plan:** with 6 learners the smallest possible paired rank p is 0.031, so 0.25 after Holm over 8 lesions. "Costs inference" could never be reached in the main (learners-only) analysis; its "undecided" verdicts for the gate and hippocampal lesions reflect that, not small effects. The rule was not changed after the fact. Future plans need a minimum number of learners.
