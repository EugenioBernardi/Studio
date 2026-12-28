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

## Result (28 December 2026)
80 of 80 runs finished; no seed excluded; the analysis was run once, after the last file.

| Contrast | Mean [95% CI] | Seeds above 0 | Holm p | Reading (fixed rule) |
|---|---|---|---|---|
| 1 none: grouped - mixed | 0.031 [-0.024, 0.082] | 28/40 | 0.41 | Not used to a relevant degree |
| 2 stable: grouped - mixed | -0.019 [-0.048, 0.010] | 14/40 | 0.41 | Not used to a relevant degree |
| 3 replay: grouped - mixed | 0.051 [-0.009, 0.109] | 28/40 | 0.31 | Undecided |
| 4 grouped: replay - shuffled | 0.042 [0.024, 0.062] | 31/40 | 0.0006 | Used, but weakly |

Checks passed: direct effect 0.71 to 0.78 in every arm; hippocampal group code during the stimulus 0.94 after grouped and 0.53 after mixed training. The PFC group code during the stimulus was weak (0.56 against 0.52).

**Against the predictions.** 1 as expected. 2 wrong: the pilot's hint that a stable hippocampus lets value spread did not hold. 3 undecided, expected small and positive. 4 clearer than expected, but about 6% of the direct effect.

**Caution on contrast 4.** The fixed label "used, but weakly" says that the *content* of replay matters. It does not show that value travels along the *group code*. Exploratory, after the result (`R/use_code_posthoc.R`): after mixed training replay also beat shuffled replay slightly (0.020 [0.001, 0.040]), and the difference between trainings was not established (0.022 [-0.003, 0.048]). With contrast 3 undecided, dependence on the group code remains open.
