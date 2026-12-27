# Amendment 12: more mixing cells in PFC (version 3)

Written 27 December 2026, before any learning run. The last repair attempt: if it fails, the more biological circuit is written up as not reaching the criterion.

## How the literature says to build it
| Question | Source | Choice |
|---|---|---|
| Which cells to add? | Rigotti et al. 2010, [10.3389/fncom.2010.00024](https://doi.org/10.3389/fncom.2010.00024) (via PubMed, main passages): context problems are solved by randomly connected cells mixing stimulus and state; their simulations use **four per recurrent cell** | Ungated ("mixing") cells 80 -> 320; memory cells stay 80 |
| How many conditions should each respond to? | Same source: best near 1/2. Barak et al. 2013, [10.1523/JNEUROSCI.2753-12.2013](https://doi.org/10.1523/JNEUROSCI.2753-12.2013) (abstract only): near 0.1 when noise matters. **The two disagree.** | Unchanged: ours respond to 0.47 of the 8 conditions |
| How to enlarge without changing the dynamics? | van Albada et al. 2015, [arXiv:1411.4770](https://arxiv.org/abs/1411.4770) (passages): keep inputs per cell and their strength; shared fluctuations then shrink with size | Each cell keeps 16 inputs from memory cells, 16 from mixing cells, 8 from inhibitory cells. Inhibitory cells 40 -> 100, so 80/20 holds |
| Is random wiring enough? | Lindsay et al. 2017, [10.1523/JNEUROSCI.1222-17.2017](https://doi.org/10.1523/JNEUROSCI.1222-17.2017) (abstract only): no, monkey PFC mixes more than random wiring predicts; Hebbian learning closes the gap | **Not added:** one change at a time. Noted as a limitation |

Total PFC: 200 -> 500 cells. `src/circuit3.cpp` with one mixing cell per memory cell is identical to version 2 (tested).

## Seen before writing this (recordings of seeds 21-40)
Ideal linear readout from 20, 40, 80, 120, 160 excitatory cells, failed seeds: 0.634, 0.687, 0.739, 0.767, 0.788, still rising. Expansion readout: 0.767, 0.800, 0.811, 0.815, 0.816, flat. So more cells should make the action easier to read, but not add much information: **a gain of a few points at most is expected, and it may not be enough.**

## Tuning run (configuration 20 of 30)
Seeds 101-104, 48,000 trials, everything else as frozen in version 2. Reference: same seeds, same length, version 2.
- **P1:** steady accuracy and inference both rise, in at least 3 of 4 seeds each.
- **P2:** the ideal linear readout of the action rises.
- **Against it:** no rise, or P2 without P1 (then the readout from PFC was not what limits the circuit).
**Gate 1:** P1 holds and at least 3 of 4 seeds pass the 0.80 criterion. No other size or setting is tried.
**Gate 2:** four seeds misled us before (3 of 4 passed, then 6 of 20). So the same settings then run on the **used** seeds 21-40, paired with version 2 (0.765 steady / 0.760 inference, 6 of 20). Confirmation goes ahead only if at least 15 of these 20 pass. This is a development test, not a confirmation.

## Confirmation, only if both gates are met
Freeze; seeds 61-80, never used; criterion unchanged (at least 15 of 20). Reported together with the failed confirmation of version 2.

## Result (27 December 2026): gate 1 FAILED, stopped
2 of 4 seeds pass at 48,000 trials (101 and 104); 3 were needed. Gate 2 and the confirmation are not run. Seeds 61-80 stay unused.

| Seed | Steady, version 3 / 2 | Inference, version 3 / 2 |
|---|---|---|
| 101 | 0.824 / 0.806 | 0.847 / 0.837 |
| 102 | 0.727 / 0.826 | 0.751 / 0.834 |
| 103 | 0.740 / 0.686 | 0.750 / 0.673 |
| 104 | 0.913 / 0.815 | 0.890 / 0.843 |
| Mean gain [95% CI] | 0.018 [-0.116, 0.152] | 0.013 [-0.098, 0.123] |

- **P1 met in direction** (3 of 4 seeds up on both), but the gain is small and its interval is wide. The first new stimulus after a switch did not improve (up in 1 of 4).
- **P2 met in direction:** ideal linear readout 0.834 -> 0.886, up in 3 of 4 seeds.
- Learning was faster: at 24,000 trials 0.754 against 0.650, at 36,000 0.829 against 0.787 with 3 of 4 passing. **The endpoint was fixed at 48,000, so the 36,000 result does not count as a pass.**
- **Accuracy wanders within a seed.** On 3,000 further trials from the final states: 0.716, 0.849, 0.879, 0.926, against 0.824, 0.727, 0.740, 0.913 in the last training stage. A pass or fail of one seed is therefore partly luck. This applies to version 2 as well and is a limitation of the criterion, not a reason to change it now.
