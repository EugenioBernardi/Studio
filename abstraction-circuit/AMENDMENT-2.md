# Amendment 2: a thalamic gate

Written after 13 of 30 tuning configurations and before any simulation containing a thalamus. Requested by the user. Seeds 1-20 are still untouched.

## Why
Learned Go/NoGo gates did no better than random or always-open gates on two tuning seeds. Hand-set gate timing did better (diagnostic only). The striatum switched PFC stripes directly, all-or-none, once per trial epoch.

## What is added
- 40 thalamic relay cells, 10 per PFC maintenance stripe, with fixed random excitatory input from PFC.
- Tonic pallidal inhibition, relieved in a graded way by Go minus NoGo activity, updated every 20 ms.
- A reticular-like inhibitory pool: each stripe's relay cells suppress the other stripes.
- Relay activity scales how fast its PFC stripe updates. This follows the idea that mediodorsal thalamus amplifies prefrontal connectivity rather than relaying content (Schmitt et al. 2017, 10.1038/nature22073; Rikhye et al. 2018, 10.1038/s41593-018-0269-z; neither read in full).
- Learning: slow random fluctuations in relay drive x cortical input x dopamine. Local, no backpropagation.

The thalamus receives no context signal. It is also **not** wired to close during the stimulus: hand-set timing would be my solution, not the circuit's.

## Predictions, and what would count against them
| # | If thalamic routing helps | Counts against |
|---|---|---|
| T1 | Steady accuracy and inference exceed random gates, always-open gates and the earlier direct gates | 95% CI of the paired difference includes 0 |
| T2 | Holding relay activity at its own average, or replaying it from another trial, removes the gain. (Full silencing also shuts the gate, so it is not decisive alone.) | Performance is kept |
| T3 | Relay activity becomes lower during the stimulus than during outcome and delay, by learning | Gain without this pattern: the timing explanation is wrong |
| T4 | Removing cross-stripe inhibition reduces the gain | No change: competition between stripes is unnecessary |

Context decoding from relay cells is exploratory. **Synchrony is not tested here:** rate units have no spike timing. It belongs to stage 2.

## Development rule
At most 6 tuning configurations, on seeds 101-104. The thalamus is kept as the main circuit only if its mean steady accuracy on those seeds exceeds direct learned, random and always-open gates. If not, that is reported, and it stays as a switchable variant.
