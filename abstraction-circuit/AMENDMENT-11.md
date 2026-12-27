# Amendment 11: strengthening the striatal action choice

Written 27 December 2026, before running. Follows `DIAGNOSIS-2.md`. Mechanisms are taken from published models; none is claimed as new.

## What the published models say (passages read, not in full)
| Model | Mechanism | In our circuit |
|---|---|---|
| Lindsey et al. 2025, [10.7554/eLife.101747](https://doi.org/10.7554/eLife.101747) | Three-factor rule: dopamine x presynaptic x **postsynaptic activity**. D1 and D2 cells of the chosen action must be co-active after the choice, or D2 learning goes the wrong way | Co-activation is in effect present (the choice tags both pools). Postsynaptic activity is **missing**: any active cell learns equally |
| Collins & Frank 2014, [10.1037/a0037015](https://doi.org/10.1037/a0037015); Jaskir & Frank 2023, [10.7554/eLife.85107](https://doi.org/10.7554/eLife.85107) | The same Hebbian term amplifies differences between actions; learning rate falls as certainty grows, because the term is otherwise unstable | Missing |
| Franklin & Frank 2015, [10.7554/eLife.12029](https://doi.org/10.7554/eLife.12029) | Cholinergic pauses let striatal populations diverge, giving less random choices and robustness to spurious outcomes, at the cost of slower reversal | Missing; every other plastic area already slows with experience, the striatum does not |

## Step 1: is the action readable at all? (offline, uses no configuration)
Record PFC excitatory activity during the stimulus (200-500 ms) in the trained circuits, seeds 21-40, 3,000 trials. Train ideal readouts of the correct action on half the blocks, test on the other half: linear (ridge), and a 400-cell random expansion that allows stimulus x context mixing. Settled trials only.
**Decision, fixed now, on the 14 failed seeds:**
- Best ideal readout at least 0.05 above the circuit's own accuracy: the information is there and the striatum loses it. Go to step 2.
- Less than 0.05 above: PFC activity is the limit. **No striatal change is tried**, because it could not work.

## Step 2: compare the rules offline on the same recordings
From the trained striatal weights: (a) present rule, (b) with postsynaptic activity, (c) with learning that slows with experience, (d) both. All settings compared are reported. Only a rule that beats (a) goes into the circuit.

## Step 3: in the circuit
At most 4 of the 11 remaining configurations, tuning seeds 101-104, 48,000 trials as in the frozen circuit (reference there: 0.783 steady / 0.797 inference). Adopt only if steady accuracy and inference both rise and at least 3 of 4 seeds improve. Then freeze and confirm on **seeds 61-80** with the unchanged rule (at least 15 of 20). A third circuit version confirmed after a failure is reported as such.
