# Design and predictions, fixed before any simulation

Approved by the user on 2026-12-26 (approach A, reward rule of the paper). Committed before the simulation code.
Any later change is recorded in `CHANGELOG.md`, not here.

## Task (Bernardi et al. 2020, 10.1016/j.cell.2020.09.031)
- 4 stimuli, 2 hidden contexts, uncued switch after 50-70 trials (uniform).
- Action: context 1 = (1,0,1,0) for A-D (1 = release, 0 = hold); context 2 = (0,1,0,1).
- Reward for a correct response: context 1 = (1,1,0,0); context 2 = (0,1,1,0). Two stimuli change, two do not,
  so context, action and value are crossed over the 8 conditions.
- Outcomes: reward (correct, rewarded), nothing (correct, unrewarded), time-out signal (any error).
  After an error on an unrewarded stimulus the same stimulus is repeated.
- Scalar reward for dopamine: +1, 0, and a negative value for a time-out (assumption: stands for the cost of delay).
- The paper showed a context cue on 10% of trials. The model gets none.
- Trial: fixation 400, stimulus 500, action 300, outcome 300, delay 500 ms, in 20 ms steps. Activity is never reset.
- Robustness check: reward reverses for all four stimuli.

## Circuit
- PFC: 160 E / 40 I rate units, Dale's law, 20% connectivity.
- Hippocampus: 400 units, about 5% active, recurrent Hebbian weights learned from a decaying pre-synaptic trace.
- Basal ganglia: Go and NoGo weights for the action and for a gate on each PFC stripe.
- Dopamine: temporal-difference error from a critic reading circuit activity. One scalar gates all slow
  plasticity through eligibility traces. No baseline per trial type (it would reveal the context).
- No backpropagation. Context appears in no input, target, baseline or wiring.

## Primary measure
Accuracy on the first non-repeat presentation, after a switch, of each stimulus other than the one shown on the
first post-switch trial. Relearning each stimulus separately predicts below 0.5. Also shown by order (2nd, 3rd, 4th).

## Learning criterion
A seed has learned if steady accuracy (trials 11+ of a block) is >= 0.80 AND the 95% CI of the primary measure
is above 0.5. Stage 2 (spiking) runs only if >= 15 of 20 seeds learn.

## Predictions and what counts against them
| Theory | Prediction | Counts against it | Main test |
|---|---|---|---|
| Geometry | Pre-stimulus context CCGP above the random-geometry null; falls on error trials more than decoding does | Inference with context CCGP at chance; or removing the context axis no worse than a random axis | Remove context axis vs random axis |
| Mixed selectivity | High shattering, lower on error trials | Accuracy survives removal of the stimulus x context component | Remove that component vs a random one of the same size |
| Predictive map | Hippocampal codes shift more when transitions change than when only reward changes | Equal or opposite shifts | Change each alone |
| Meta-RL | With slow weights frozen after learning, inference persists; blocking dopamine plasticity in learning prevents it | Inference collapses when slow weights are frozen | Freeze in learning / at test |
| Gating | Disrupting the gate impairs carrying context between trials | No change | Gate forced open, closed or random |
| Fast plasticity | Blocking Hebbian plasticity at test removes inference, spares steady accuracy | No change | Block in learning / at test |

Freezing slow weights and blocking fast plasticity are crossed (2 x 2) at test.
Lesion controls: random silencing of equal size, and silencing with the remaining activity rescaled.
If the circuit does not learn, lesion effects on inference are not interpretable and will be reported as such.

## Statistics and tuning
- Tuning: at most 30 configurations, on seeds 101+, each logged. Then parameters are frozen.
- Confirmation: seeds 1-20. The seed is the unit. All seeds shown, bootstrap 95% CI, paired differences for lesions,
  Holm correction over the primary lesion contrasts.
- Decoding: correct trials at least 5 trials after a switch. Error analyses skip the first 5 trials after a switch.
- Controls: untrained circuit, shuffled labels, random-geometry null, three noise levels, fixed random PFC.
- References that are not circuit models: per-stimulus learner, ideal observer, small backprop RNN.
- Sensitivity: about 7 parameters varied one at a time around the frozen setting.
