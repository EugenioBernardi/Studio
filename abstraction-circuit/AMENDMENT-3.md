# Amendment 3: a cerebellar loop onto the thalamus

Written after 18 of 30 tuning configurations and before any simulation containing a cerebellum. Suggested by the user. Seeds 1-20 are still untouched. At this point the thalamic gate is no better than random gates and worse than direct gates.

## What is added
- 400 granule-like cells: fixed random, sparse mixtures of current input, a 200 ms trace of that input, and PFC activity.
- Purkinje/nuclear output that learns to predict the circuit's own input channels 100 ms ahead. Teaching signal (climbing-fibre-like): actual minus predicted input. Local delta rule.
- The size of the prediction error excites thalamic relay cells through non-negative weights, learned by the same dopamine rule as the gates.

The teaching signal is only what the circuit senses: stimulus, fixation, its own action, reward, time-out. It never contains the correct action or the context.

Motivation: a cortico-cerebellar loop through thalamus sustains preparatory frontal activity (Gao et al. 2018, 10.1038/s41586-018-0633-x) and granule cells carry reward expectation (Wagner et al. 2017, 10.1038/nature21726). Neither was read in full. Neither shows the mechanism modelled here; that is a hypothesis.

## Predictions, and what would count against them
| # | If the cerebellum refines thalamic output | Counts against |
|---|---|---|
| C1 | Thalamus + cerebellum exceeds thalamus alone in steady accuracy and inference | 95% CI of the paired difference includes 0 |
| C2 | The gain needs prediction: with cerebellar learning off, the "error" is just raw input, and the gain disappears | Same gain without learning: it was only extra input |
| C3 | Outcome prediction error is larger just after a switch than late in a block | No difference: it does not signal a context change |
| C4 | Silencing it after learning lowers performance | No change |

## Development rule
At most 4 configurations, seeds 101-104, 24,000 trials. Adopted only if mean steady accuracy exceeds **direct** gates (0.714), not just thalamus alone. Otherwise reported as no help and kept as a switchable variant.
