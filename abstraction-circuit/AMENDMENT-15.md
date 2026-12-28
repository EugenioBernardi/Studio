# Amendment 15: is the abstract code used? A test large enough to answer

Written 28 December 2026, before any run on the new seeds. Requested by the user. The monkey recordings will not be requested, so the circuit is compared with published values only.

## Why this reopens a closed question
Amendments 8 and 9 ended with "no confirmation run", because four seeds showed no reliable effect. That rule guarded against confirming noise. It also left the paper with an unclear null: the interval ran from -0.19 to 0.32. This run is meant to be informative **whichever way it comes out**, and it repeats the pilot's measures without changing them.

## Design
Identical to amendments 8 and 9: same circuit (the more biological version, in which the timing result was confirmed; it later failed the main task's criterion), 12,000 grouping trials, 400 revaluation trials, 1,200 test trials with plasticity off, same transfer measure. Nothing is tuned.
**Seeds 61-100, 40 per training type.** Never used. 40 and not the 20 I first proposed: the pilot's paired difference had a standard deviation near 0.16, which gives a 95% half-width of about 0.05 with 40 seeds and 0.075 with 20. No interim analysis, no added seeds.

Arms, all from the same trained states, acting only during revaluation:
- **none**; **replay**; **shuffled replay** (amendment 9)
- **stable codes**: hippocampal and interneuron plasticity off. In the pilot this raised transfer in 4 of 4 seeds, found after the fact and without a random-training comparison. Tested properly here.
- **replay with stable codes**: secondary, the most favourable case.

## Primary contrasts (paired by seed, 100,000 sign flips, two-sided, Holm over four)
1. none: grouped minus mixed training
2. stable codes: grouped minus mixed
3. replay: grouped minus mixed
4. grouped training: replay minus shuffled

## How each result will be read
**Smallest effect of interest: 0.10** reward units, about one eighth of the direct effect (0.78). A judgement made before the data.
- **Used:** Holm p < .05 and mean above zero. If the interval also lies wholly below 0.10, "used, but weakly".
- **Not used to a relevant degree:** the 95% interval lies within -0.10 to 0.10 and is not significant.
- **Undecided:** anything else.

Contrast 1 speaks to the circuit as it is. Contrasts 2 to 4 ask what would let the code be used; they cannot show that the circuit normally uses it.

## Checks
- Direct effect at least 0.3 on average in each arm, otherwise that arm is not interpretable.
- Group code present after grouped and not after mixed training (hippocampus, during the stimulus).
- No seed excluded. Secondary, descriptive: transfer against code strength across seeds; accuracy; direct effect.

## Predictions
| Account | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Abstract geometry does work as such | above 0 | above 0 | above 0 | - |
| By-product | about 0 | about 0 | about 0 | about 0 |
| Reactivation is needed (Wimmer & Shohamy 2012; Liu et al. 2021) | about 0 | about 0 | above 0 | above 0 |
| Stability is needed (ours, from the pilot) | about 0 | above 0 | - | - |

**My expectation:** 1 below 0.10; 2 small and positive; 3 small and positive; 4 undecided.
**Limit:** this measures the value the circuit assigns, not its choices, and in one circuit.
