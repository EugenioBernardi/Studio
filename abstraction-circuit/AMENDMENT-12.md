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
