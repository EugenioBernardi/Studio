# Progress report, 26 December 2026

**The circuit has started to learn the task but has not passed the learning criterion.** Every number here comes from tuning seeds (two per row) and is provisional. No theory has been tested yet.

## Where performance stands
Steady accuracy counts trials 11 onward after a switch. Inference is accuracy the first time each remaining stimulus appears after a switch. Both are scored on roughly the last 40% of 8,000 trials. Each pair is seed 101 / seed 102.

| Working-memory gates | Steady accuracy | Inference |
|---|---|---|
| Learned, best setting so far | 0.58 / 0.55 | 0.52 / 0.52 |
| Always open | 0.55 / 0.57 | 0.48 / 0.50 |
| Random | 0.54 / 0.52 | 0.54 / 0.56 |
| Always closed | 0.44 / 0.49 | 0.34 / 0.56 |
| Hand-set timing (diagnostic only) | 0.64 / 0.67 | 0.58 / 0.64 |
| **Needed to pass** | **0.80** | **CI above 0.50** |

- Learned gates are currently no better than random or always-open gates.
- The hand-set gates close during stimulus and action and open otherwise. They never receive the context, but the timing is my choice, so they cannot be the final model.

## What is built
- **PFC:** 160 excitatory and 40 inhibitory cells, Dale's law, 20% connectivity, slow maintenance cells.
- **Hippocampus:** dentate-like and CA3-like layers with fast Hebbian learning. Theta separates storing from recalling (after Jones & Breakspear 2026).
- **Basal ganglia:** 400 striatal cells for action, plus Go/NoGo gates on PFC memory.
- **Dopamine:** one reward-prediction-error signal gates all reward learning. There is no backpropagation.
- **Leak test:** changing the hidden context has no effect until the first outcome that reveals it. All 37 checks pass on the current circuit, including the striatal population.

## What went wrong, and what helped
1. Hippocampal context codes did not carry over to other stimuli. Competitive dentate learning and theta-limited recall helped.
2. Context was lost when the next stimulus arrived. Slow PFC maintenance cells kept it.
3. A simple action readout could not use the weak stimulus-by-context signal. A sparse striatal population could.
4. **Still open:** learning when to open the memory gates.

Not everything biological helped: dendritic gating with random weights and closed-by-default gates gave no gain.

## Cautions
- 13 of 30 tuning configurations are used. Many extra diagnostics on the tuning seeds also shaped the design; the main ones are in `CHANGELOG.md`.
- I checked that hippocampal codes could support context while designing them. Finding a context code there is therefore not independent evidence for a theory.
- The predictions were committed before any simulation. The hippocampal amendment came after tuning began, and is marked as such.
- Papers cited so far have verified DOIs, but none has been read in full.

## Next
1. Get gate learning to work with local rules, within the 17 configurations left.
2. If it passes: freeze it, run seeds 1-20, then the geometry measures, lesions, controls and sensitivity analysis.
3. Build the spiking version only if at least 15 of 20 seeds learn.
4. If it does not pass: report the failure and where learning breaks down.
