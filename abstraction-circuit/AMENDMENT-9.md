# Amendment 9: does replay put the abstract code to use?

Written 27 December 2026, before any simulation with value replay. Chosen by the user after Amendment 8 (value did not spread along the group code). Not the sleep test of Amendment 4: that asked whether offline replay stabilises memory. This asks whether awake replay at the outcome carries value to an associate that was not shown.

## Theory and sources
Liu et al. 2021 (10.1126/science.abf1357, main text read, supplement not): in people, replay of paths not taken, at reward receipt, accompanies learning about them; learning rates 0.60 (not taken) and 0.64 (taken); stronger with replay (0.70 vs 0.61). Kurth-Nelson et al. 2015 (10.7554/eLife.04919, abstract): in sensory preconditioning, retrieval of the indirect item during reward learning correlates with value transfer. Janssen et al. 2026 (10.1016/j.cub.2026.10.074, abstract): ventral striatal dopamine rises after sharp-wave ripples in mice. Pfeiffer & Foster 2015 (10.1126/science.aaa9633, abstract): replay moves between discrete attractors.

## Mechanism (flag `swr`, off by default)
At each outcome CA3 runs on its recurrent synapses alone for 8 steps, starting from its current state. Cells that were active during this trial's stimulus or earlier in the event are adapted, so activity moves to associated cells. The outcome's own dopamine signal then also changes the critic's synapses from the replayed cells, with the same learning rate as direct experience (fixed from Liu et al., not tuned).
Nothing tells the replay which stimulus, group or value to recall: content comes only from the CA3 synapses. The states of the ongoing trial are not altered.
**One free choice:** adaptation strength, set on replay **content** only (is the partner recalled more than the other stimuli?), without looking at value transfer.
**Not modelled:** replay in PFC, sequences, ripples, choice of what to replay by usefulness, replay during step 1 or in ordinary task training.

## Design
As Amendment 8. Replay acts only in step 2 (revaluation), from the same trained states in every arm, seeds 101-104:
- **none**; **replay**; **shuffled** (same events, activity values permuted across cells: same amount of learning, no content)
- after blocked and after random training.

## Predictions
| If replay uses the abstract code | Counts against |
|---|---|
| R1 content: after blocked training the partner is recalled more than the non-partners; not after random | No difference: the rest cannot be interpreted |
| R2 transfer, blocked: replay above shuffled and above none | Not above: replay does not carry value along the code |
| R3 transfer with replay: blocked above random | Equal: spread does not follow the group code |

The effect must not cost the direct effect (check). Pilot only. If R1-R3 all point the predicted way in at least 3 of 4 seeds, confirm on new seeds 61-80, with primary tests R2 (replay - shuffled) and R3, paired, Holm-corrected, 95% bootstrap intervals above zero.
My expectation: R1 holds; R2 positive but well below the direct effect, because only the hippocampal half of the critic's input is replayed.

## Pilot result (seeds 101-104)
Adaptation set to 1 on content alone; between 0 and 2 it made little difference.

**R1 holds.** Correlation of replayed activity with stimulus patterns, blocked: shown stimulus 0.46, partner 0.46, others -0.46; random: 0.07, -0.03, -0.02. So replay recalls the group as a whole rather than the partner specifically.

| Transfer | none | replay | shuffled |
|---|---|---|---|
| blocked | 0.012 | 0.078 | 0.054 |
| random | 0.033 | -0.005 | 0.032 |

Direct effect 0.78 to 0.86, test accuracy 0.94 to 0.95 in every arm.
**R2 fails its criterion.** Blocked: replay above shuffled in 3 of 4 seeds (mean +0.024), above none in only 2 of 4 (+0.066).
**R3 points the predicted way** in 3 of 4 seeds (+0.083).
**Decision, by the rule fixed above: no confirmation run.** As implemented, replay is not shown to put the abstract code to use. Four seeds with noisy transfer (-0.13 to +0.26) cannot exclude a small effect.
My expectation (R2 positive but small) is not supported.

## Exploratory follow-up (after seeing the result)
Splitting the critic's value by its source, blocked training: transfer through hippocampal synapses is 0.001 (none), 0.152 (replay), 0.032 (shuffled); replay is above none in 4 of 4 seeds and above shuffled in 3 of 4. Through PFC synapses: 0.043, 0.043, 0.076, varying between seeds. So value may move along the hippocampal code, and PFC does not cancel it on average but adds seed-to-seed noise. These parts use activity averaged over 200-500 ms, the main measure uses the end of the stimulus, so they do not add up to it.
Possible reasons for the small size, untested: learning stops once the shown stimulus is predicted correctly; the hippocampus regroups during revaluation (Amendment 8); only the hippocampal half is replayed.
