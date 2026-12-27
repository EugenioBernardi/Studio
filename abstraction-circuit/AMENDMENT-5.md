# Amendment 5: a more biological circuit (version 2)

Written 27 December 2026, before any version 2 simulation. Version 1 (`src/circuit.cpp`, `R/frozen.R`) stays frozen; version 2 lives in `src/circuit2.cpp`.

## Why
The audit found simplifications that could change what we conclude about a proposal. Re-reading the code found one more, worse than those listed:
**closing a gate slows a maintenance cell 200-fold and shrinks its noise**, so working memory is held by freezing the cell. That favours activity-based memory.

## Changes, each with its own switch
| Fix | Version 1 | Version 2 |
|---|---|---|
| A. Inhibition (`homeo`) | Each input measured against its own average before striatum, gates and critic | Raw input rates. Each receiving cell adapts its own threshold to its average drive; striatal cells keep total input weight constant (synaptic scaling) |
| B. Memory (`nmda`) | 1 s cell time constant, state frozen by the gate | 100 ms cells with full noise. Memory held by a voltage-dependent NMDA-like current (100 ms) that is bistable; the gate lets input in and weakens that current |
| C. PFC learning (`lr_p`) | Off | Recurrent and hippocampal-to-PFC synapses learn by the dopamine-gated local rule, without random perturbations, with metaplasticity and synaptic scaling |

## Rules
1. A fix is adopted because it is more biological, **not because it improves performance**. If version 2 cannot learn, that is the result and it is reported.
2. Tuning: at most 30 new configurations, seeds 101-104, all logged. The 25 used for version 1 are reported as well.
3. Then freeze, and confirm on **new seeds 21-40** with the same learning criterion (steady >= .80 and inference CI above .5).
4. Fixes are added one at a time, so a failure can be traced.

## Predictions
- **Activity-based memory:** if version 1 owed its result to frozen cells, inference with all plasticity off after training will fall in version 2. If it stays, the claim is stronger.
- **Fast Hebbian plasticity:** if persistence becomes harder, blocking it at test should now cost inference. If it still costs nothing, the prediction fails a second time.
- **Meta-RL:** blocking PFC plasticity during training should reduce inference more than steady accuracy. An equal or absent effect counts against it.
- **Gating:** with memory no longer held by a frozen state, always-open gates should now harm inference. If not, gating is not needed for this form of abstraction.

## New tests of abstraction, after confirmation
- **Third context:** a new action mapping introduced after training. Metaplasticity that never recovers may prevent learning it.
- **New stimuli:** replaced after training. The question is whether the context code transfers, so that they are learned faster than in a naive circuit.
- **Geometry:** remove the whole context subspace, not one axis, against a control matched for variance and number of dimensions.
- **Monkey data:** switch curve and error-trial geometry against the values published in Bernardi 2020.

Spiking (stage 2) follows once these fixes are settled in the rate circuit, so that a failure can be attributed to spiking or to the fixes, not to both.
