# Amendment 4: sleep-like hippocampal replay

Written after 23 of 30 tuning configurations and before any simulation containing sleep. Suggested by the user. Seeds 1-20 are still untouched. The version to beat is metaplasticity alone (steady 0.893, inference 0.802 on seeds 101-104).

## What is added
After every 1,000 trials the circuit goes offline: no stimulus, action, outcome or dopamine.
- 200 replay events. Random noise cues CA3, which settles for five recurrent steps into a stored state. Recently replayed cells adapt, so one state cannot dominate.
- Active cells move their incoming CA3 weights towards the replayed state, keeping total synaptic strength constant. Strengthening of replayed inputs is therefore paired with weakening of the rest.

Replay uses only what the synapses already hold. No trials, contexts or correct answers are supplied. Background: hippocampal reactivation in sleep (Wilson & McNaughton 1994, 10.1126/science.8036517); synaptic renormalisation in sleep (Tononi & Cirelli 2014, 10.1016/j.neuron.2013.12.025). Not read in full.

**Not modelled:** transfer of memories to cortex, sleep stages, spindles, ripples.

## Predictions, and what would count against them
| # | If replay consolidates the hippocampal code | Counts against |
|---|---|---|
| S1 | Sleep without metaplasticity beats neither (steady 0.714) | No gain |
| S2 | Sleep plus metaplasticity beats metaplasticity alone | No gain: the two do the same job, or sleep adds nothing |
| S3 | Replaying random patterns with the same amount of weight change removes the gain | Same gain: content does not matter |

## Development rule
Two configurations (S1, S2), plus S3 only if there is a gain to explain. Adopted only if S2 exceeds 0.893 on seeds 101-104; otherwise kept as a switchable variant.
