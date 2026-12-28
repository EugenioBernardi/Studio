# Amendment 16: positive control for the value-spread test

Written 28 December 2026, before any run. Requested by the user after internal review (round 1, issue 3).

## Question
Amendment 15 found that value does not spread along the time-made group code to a relevant degree. Could that test have detected spread if there were any? Partners that **look alike** should share value by ordinary stimulus generalisation through shared elements (Blough 1975, https://doi.org/10.1037/0097-7403.1.1.3; Rescorla 1976, https://doi.org/10.1037/0097-7403.2.1.88; records checked, papers not read).

## Design
Same circuit, seeds, schedules, revaluation, test and measure as amendment 15, arm "none", **mixed** training. One change: each sensory channel of a partner (stimulus 4 for 1, 3 for 2) is copied from its partner with probability q, otherwise left as drawn. The share of active channels stays 0.3 on average.
- q = 0: the saved mixed-training circuits of amendment 15. q = 0.5 and q = 0.8: trained anew. Seeds 61-80, paired.
- The seeds were used before. Nothing is tuned on them, and pairing with the very circuits whose null is in doubt is the point.
- The saved circuits of amendment 15 (seeds 61-100, both trainings) are replayed with activity recorded, to split value by route. Their spread must reproduce the stored values; if not, this is reported.

**Route split.** Most of the group code is hippocampal, but look-alike partners overlap in PFC too. The critic is linear and, with learning off, does not affect behaviour. So the test is run twice from the same state, the second time with the critic's hippocampal weights set to zero: that gives the PFC part, and the difference is the hippocampal part. The script stops if the two runs choose differently. The same spread measure is applied to each part.

## Primary contrasts (paired, exact sign flips, two-sided, Holm over three)
1. Total spread, q 0.8 minus q 0
2. Total spread, q 0.5 minus q 0
3. Hippocampal part of the spread, q 0.8 minus q 0

## How each result will be read
- **The test is sensitive:** contrast 1 has a 95% interval wholly above 0.10, the smallest relevant effect of amendment 15. **Weakly sensitive:** above 0 (Holm p < .05) but the interval reaches 0.10 or less. **Not sensitive:** otherwise. In that case the claim "formed without being used" is withdrawn from the paper.
- **The hippocampal route can carry spread:** contrast 3 above 0, Holm p < .05. If not, a null for a hippocampal code cannot be told apart from a route that never carries value between stimuli, and the paper must say so even if contrast 1 passes.

## Checks and secondary, descriptive
Direct effect at least 0.3 in each condition; accuracy. Similarity of partners' mean patterns in each area, against spread, for look-alike, grouped and mixed circuits: how alike does the *pattern* have to be for value to spread?

## My expectation
Contrast 1 clearly passes (0.3 or more); 2 smaller, above 0; 3 above 0 but small. Grouped circuits: a high decoding score but low pattern similarity, which would explain the null. No interim analysis, no added seeds.

## Script check (before commit; tuning seed 101, 600 training trials instead of 12,000)
Seen: spread 0.44 at q 0.8 and 0.25 at q 0.5 with this very short training, after which these circuits still chose poorly. Fully trained saved circuits gave 0.04 (grouped) and 0.07 (mixed), as in the pilot. My expectation above was written before this. Changed because of the check: an approximate route split from recorded activity was replaced by the exact one.
Second check, exact split, 200 training trials: hippocampal part of the spread 0.18 at q 0.8, -0.02 in the saved grouped circuit of seed 101. That grouped circuit already had fairly similar hippocampal patterns for partners (0.55, on a scale where 1 is identical), so my expectation of *low* pattern similarity may be wrong. It is left as written.

## Result (28 December 2026)
120 of 120 runs finished; no seed excluded; the analysis was run once. A separate Python recalculation agrees (`review/recompute_control.txt`). Replayed saved circuits reproduced the stored spread exactly.

| Contrast | Mean [95% CI] | Seeds above 0 | Holm p |
|---|---|---|---|
| 1 total, q 0.8 - 0 | 0.317 [0.217, 0.421] | 19/20 | 0.00002 |
| 2 total, q 0.5 - 0 | 0.232 [0.149, 0.317] | 19/20 | 0.00009 |
| 3 hippocampal part, q 0.8 - 0 | 0.076 [0.041, 0.109] | 18/20 | 0.0006 |

**Reading by the fixed rules: the test is sensitive, and the hippocampal route can carry spread.** The claim stays.

Checks: direct effect 0.71 to 0.75 in every condition. Accuracy fell with likeness (0.94, 0.90, 0.73), as expected when look-alike partners need different actions; spread was already clear at 0.90.

Descriptive: PFC part 0.240 [0.146, 0.337] at q 0.8; hippocampal part at q 0.5 -0.004 [-0.019, 0.012]; grouped minus mixed, hippocampal part -0.010 [-0.019, -0.001].

**Against my expectation.** 1 to 3 as expected. The explanation I offered was wrong: grouped partners had *more* similar mean hippocampal patterns (0.60) than look-alike ones (-0.03), yet did not share value.

**Caution.** Even strong likeness moved only 0.076 through the hippocampus, below the 0.10 taken as relevant. For a hippocampal code, the overall threshold is therefore lenient. The better evidence is the route itself: none of the change reached the partner after grouping. That comparison is descriptive.
