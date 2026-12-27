# Amendment 7: does abstraction follow time or reward?

Written 27 December 2026, before any run of this test.

**Theory added:** temporal contiguity (Rigotti et al. 2010, 10.1016/j.neuroimage.2010.01.047; methods read, not the whole paper). Events that follow each other are merged into one abstract state.
**Contrast:** reward-driven accounts (meta-RL, dopamine-trained gating), where a grouping is learned because it earns reward.

## Why the first idea was dropped
Weakening the persistence of the context makes it harder to infer under every theory, so it would not single this one out.

## Design
One fixed rule throughout, so there is no hidden rule context and nothing to infer. The four stimuli are grouped as {1,4} and {2,3}. Within each group, one stimulus needs each action and one is rewarded, so the grouping predicts neither the action nor the reward.
- **Blocked:** 50-70 trials with one group only, then the other.
- **Random (control):** the same stimuli, all mixed.
Afterwards both circuits are tested on the same **random** sequence with plasticity off, so recent history cannot give the group away.

## Measure
Pre-stimulus activity, sorted by the previous stimulus. A decoder separates one member of group 1 from one member of group 2, and is tested on the other two stimuli (cross-condition generalization, averaged over the four ways of choosing). 0.5 means no abstract group code. Hippocampus and PFC memory cells separately.
Primary contrast: blocked minus random training, paired by seed.

## Predictions
| Account | Hippocampus | PFC |
|---|---|---|
| Temporal contiguity | higher after blocked training | higher after blocked training |
| Reward-driven only | no difference | no difference |
| Division of labour (time in hippocampus, reward in PFC) | higher | no difference |

**Counts against contiguity in this circuit:** no difference in either area.
**Limit:** our circuit does not contain Rigotti's own rule. Its hippocampus learns by a Hebbian rule with a slow temporal input, its PFC by a dopamine-gated rule. A null result in PFC therefore speaks about our rule. The authors' rule has to be tested as a second step.
**Status:** pilot on tuning seeds 101-104. The confirmation is on 20 new seeds, after version 2 is frozen.

**Decoder check before any result:** 300 random codes give 0.517 (SE 0.011), so chance is close to 0.5. A single random code varies widely (SD 0.19), so four pilot seeds can show only a large effect; the pilot cannot settle the question. (An earlier note here blamed missing values on undertraining. That was wrong, see the next paragraph.)

**Bug found from the first pilot run:** the measure was missing in all eight circuits although accuracy was about 95%. The simulator numbers stimuli 1-4 in its output; `R/contiguity.R` assumed 0-3. Fixed, with a check that stops the script if the numbering is wrong. The first run gave no usable value and was repeated. A 1,000-trial check of the fixed script on seeds 101-102 was seen before the repeat; design, measure and predictions are unchanged.

## Pilot result (tuning seeds 101-104)
Group-code generalization, blocked against random training: hippocampus 0.939 against 0.457 (difference 0.338 to 0.602 across seeds), PFC 0.739 against 0.413 (0.244 to 0.428). All four seeds in the same direction in both areas. Accuracy is the same (0.968 against 0.965). Matches the temporal-contiguity row. Four tuning seeds: a lead, to be confirmed on 20 new seeds.

## Step 2: where does the PFC code come from? (written before these runs)
Blocked and random training, each with one kind of plasticity off throughout training:
- **No PFC plasticity.** If the group code in PFC stays, PFC inherits it from the hippocampus and is not itself merging events. If it falls to the random-training level, PFC learning makes it.
- **No CA3 Hebbian plasticity.** If the hippocampal code goes, Hebbian association across time makes it.
- **No dentate plasticity.** If the code goes here instead, it comes from competitive learning on slowly changing input, a simpler mechanism than the merging of attractors that Rigotti et al. propose.
My expectation: PFC inherits it, and dentate learning matters at least as much as CA3.
- Added at launch: a fourth condition with all hippocampal plasticity off. If the code survives even this, it is not learned in the hippocampus at all.

## Confirmation plan (fixed before any of these seeds was run; lesion results not yet seen)
Requested by the user, to run when the lesions finish.
- **Seeds 41-60**, never used. Seeds 21-40 stay reserved for the main confirmation of version 2.
- **Circuit:** the current version 2 (ABC), same settings as the pilot, 12,000 training trials. Change from the first plan: version 2 is not frozen yet. If its settings change later, this test has to be repeated.
- **Primary:** group-code generalization, blocked minus random training, paired by seed, in hippocampus and in PFC. Bootstrap 95% CI of the mean difference (10,000 resamples) and two-sided Wilcoxon signed-rank test, Holm-corrected over the two areas.
- **Confirmed in an area** if the CI lies above 0, the corrected p is below 0.05, and the code after blocked training has a CI above 0.5.
- **Secondary, descriptive:** accuracy, action and value generalization. Every seed is shown, none is excluded; missing values are reported.

## Step 2 result (tuning seeds 101-104, no new seed seen)
Group code after blocked / random training (chance 0.5):

| Off during training | Hippocampus | PFC | Accuracy, blocked |
|---|---|---|---|
| Nothing (pilot) | 0.939 / 0.457 | 0.739 / 0.413 | 0.968 |
| PFC plasticity | 0.935 / 0.446 | 0.828 / 0.379 | 0.981 |
| CA3 Hebbian plasticity | 0.435 / 0.515 | 0.417 / 0.430 | 0.958 |
| Dentate plasticity | 0.508 / 0.304 | 0.484 / 0.394 | 0.964 |
| All hippocampal plasticity | 0.221 / 0.219 | 0.391 / 0.438 | 0.950 |

- **PFC inherits the code**, as expected: it survives without PFC learning, in 4 of 4 seeds.
- **CA3 association is necessary.** Without it no trace remains in either area. My expectation that the dentate matters at least as much is not supported: without dentate learning a smaller, inconsistent difference remains (hippocampus +0.03 to +0.40 per seed), and the code itself is at chance. Both are needed for a full code.
- This agrees with association across time as the mechanism, as Rigotti et al. propose, but in the hippocampus, not in PFC, and with our rule, not theirs.
- Values well below 0.5 without hippocampal plasticity mean that other groupings (here by action) dominate the code.
- Not affected: accuracy. The code is not needed for this task.

## Confirmation result (seeds 41-60, all 20 shown in `results/contiguity_confirm.txt`, none excluded or missing)
| Area | Blocked | Random | Difference [95% CI] | Seeds in this direction | Holm p | Confirmed |
|---|---|---|---|---|---|---|
| Hippocampus | 0.954 | 0.503 | 0.451 [0.412, 0.489] | 20/20 | 3.8e-6 | yes |
| PFC | 0.699 | 0.406 | 0.293 [0.228, 0.361] | 20/20 | 3.8e-6 | yes |

Accuracy difference 0.001 [-0.002, 0.005]. The PFC code is weaker and varies more: one seed (57) is below 0.5 after blocked training.
Confirmed: in this circuit an abstract code forms from temporal contiguity without reward relevance. The source of the code (step 2) rests on four tuning seeds and is not confirmed. To be repeated if version 2 changes before it is frozen.
