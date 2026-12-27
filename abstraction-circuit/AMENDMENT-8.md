# Amendment 8: does knowledge travel along the abstract code?

Written 27 December 2026, before any run. The user left the choice of the next test to me. Amendment 7 confirmed that a group code forms from timing alone. A code that is present but does nothing is not an account of abstract thinking.

## Paradigm (published, not ours)
Sensory preconditioning / acquired equivalence: stimuli are first associated without reward consequence, then one gets a new value, then the other is tested. Value spreads to the associate through the hippocampus in humans (Wimmer & Shohamy 2012, 10.1126/science.1223252; abstract). Models: Gluck & Myers 1993 (10.1002/hipo.450030410) and Moustafa et al. 2010 on hippocampal-striatal patients (10.1016/j.bandc.2010.07.013); abstracts only. Orbitofrontal cortex is also needed (Hart et al. 2020, 10.7554/eLife.59998; abstract).

## Design
1. **Grouping:** 12,000 trials as in Amendment 7, blocked or random. Groups {1,4} and {2,3}. Stimuli 1 and 2 are rewarded, 3 and 4 are not.
2. **Revaluation:** 400 trials with stimuli 1 and 2 only, mixed. One of them stops being rewarded; the correct actions do not change. Done twice from the same state, once for each stimulus.
3. **Test:** all four stimuli mixed, plasticity off. Read the critic's value during the stimulus, before the choice.

Stimuli 3 and 4 never appear in step 2 and had equal reward before it.
**Transfer** = value of the partner of the still-rewarded stimulus minus value of the partner of the devalued one, averaged over the two revaluations. Baseline differences between stimuli cancel. **Direct effect** = the same for stimuli 1 and 2 (manipulation check).

**Primary contrast:** transfer after blocked minus after random training, paired by seed.
**Lesion:** CA3 Hebbian plasticity off during step 1 only.

## Predictions
| Account | Blocked - random | With CA3 lesion |
|---|---|---|
| The abstract code is used | above 0 | gone |
| The code is a by-product | about 0, although the group code is present | about 0 |
| Overgeneralization | transfer equal in blocked and random | - |

**Counts against use:** no blocked-minus-random transfer while the direct effect is clear.
**Not interpretable** if the direct effect is absent.
My expectation: small positive transfer. The confirmed code was measured before the stimulus, and the test needs it during the stimulus, where identity may dominate. That code is therefore measured as well.
**Limit:** this measures value, not choice, because the correct actions within a group differ.
**Status:** pilot on seeds 101-104. If it is worth confirming, new seeds 61-80, same rules as Amendment 7.

## Pilot result (seeds 101-104)
Transfer, blocked / random: 0.012 / -0.054; difference per seed -0.04, +0.30, -0.03, +0.03, mean 0.066, 95% CI [-0.19, 0.32]. Direct effect 0.78 / 0.68, so the test is interpretable. CA3 lesion: -0.035 / 0.049.
**No evidence that value spreads.** This matches the by-product row, but four seeds cannot exclude a moderate effect (the interval reaches about 0.3 against a direct effect of about 0.8).
My expectation about the reason was wrong: the group code is as strong during the stimulus (hippocampus 0.94, random 0.53) as before it (0.95).

## Exploratory follow-up (after seeing the result; not evidence for the predictions)
- During the stimulus, the group accounts for 77-84% of the between-stimulus variance in hippocampus and 37-56% in PFC. Similarity of partners: hippocampus 0.54 to 0.67, PFC -0.26 to 0.13. So hippocampus says "same", PFC says "different".
- Revaluation mixes stimuli 1 and 2, and hippocampal plasticity partly regroups them: the group code falls from 0.94 to 0.78. With hippocampal plasticity off during revaluation, transfer rises in 4 of 4 seeds, from 0.012 to 0.084 on the mean, about 11% of the direct effect. Blocked training only, no random-training comparison.
- Reading: the code is strong enough to carry a little value, but the circuit has no mechanism that brings the partner to mind while value changes. In people that reactivation is the proposed mechanism (Wimmer & Shohamy 2012, abstract).
Decision: no confirmation on new seeds, because there is no effect to confirm.
