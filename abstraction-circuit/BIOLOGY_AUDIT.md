# Biological audit of the frozen circuit

Written 27 December 2026 from the code (`src/circuit.cpp`, `R/frozen.R`), after the confirmation run.
**Aim of the project: to explore, computationally, biological proposals for abstract reasoning in the brain.**
The circuit is the instrument. An element matters here if its simplification could change what we conclude about a proposal.

## Grounded in biology
| Element | In the circuit |
|---|---|
| PFC | 160 excitatory and 40 inhibitory rate units, Dale's law, 20% connectivity, recurrence, never reset between trials |
| Hippocampus | sparse dentate code (2%), CA3 recurrence with Hebbian learning, theta alternation of input and recurrence |
| Basal ganglia | D1 and D2 striatal pools, Go/NoGo working-memory gates, sparse striatal activity |
| Dopamine | one scalar prediction error gating eligibility traces, no baseline per trial type |
| Interneurons | dendrite-targeting inhibition of stimulus input, plastic |
| Metaplasticity | plasticity falls as a cell's own synapses are rewritten |
| Learning | local to the synapse throughout; no backpropagation; context decides outcomes only |

## Simplified or not biological, by risk to the conclusions
| Element | Problem | What it could bias | More biological version |
|---|---|---|---|
| **Cell-by-cell mean subtraction** before striatum, gates and critic | Called "feedforward inhibition" in the code, but real feedforward inhibition is shared across cells. Here each input is measured against its own average, so excitatory axons can carry a negative signal | How easily the striatum reads context; geometry seen by the readout | Synaptic depression or spike-frequency adaptation, plus shared inhibition |
| **PFC recurrence does not learn** | Switched off during tuning. PFC geometry comes from fixed random wiring plus plastic input, interneurons and gates | **The meta-RL proposal cannot be judged fairly**, and nor can "PFC learns an abstract geometry" | Local plasticity stable enough to leave on |
| **1 s cellular time constant** in maintenance cells | Persistence is partly given, not learned | Overstates activity-based memory against synaptic memory: the "fast plasticity is not needed" result depends on it | NMDA-driven recurrent persistence; short-term facilitation |
| **Gate freezes the cell** (found later) | A closed gate slows a maintenance cell 200-fold and shrinks its noise | Memory is held by design: strongly favours activity-based memory | Bistable NMDA-like current, normal cell dynamics (version 2) |
| **Dense maintenance activity** (found later) | About 84% of maintenance cells active at once | Geometry and capacity of the PFC code | Stronger inhibition, sparser codes |
| **k-winners-take-all** in dentate, CA3 and striatum | Exact ranking of cells, not a circuit | Fixes sparseness by decree | Explicit inhibitory interneurons |
| **Metaplasticity never recovers** | Plasticity declines without limit | Tested in amendment 14: 12 of 20 trained circuits learned a third rule, and resetting the counters did not help | Bounded, reversible cascade or synaptic tagging |
| **Fixed trial clock** | Gates act at phase boundaries; choice is read at the end of the stimulus | Timing is supplied by the design, not learned | Continuous gating and accumulation to threshold |
| **Policy term (choice minus its probability)** | Needs an efference copy of choice probability at the synapse | Learning efficiency | Dopamine-dependent spike-timing rules |
| **Symmetric dopamine** | Negative errors as strong as positive ones | Learning from errors | Rectified dips; separate D1 and D2 rules |
| **Rates, not spikes; no conduction delays** | No synchrony, bursts or true oscillation | Proposals based on timing or synchrony are untested | Stage 2 (LIF) |
| **Compressed time** | 2 s trials, 24,000 of them; hippocampal trace of about 20 s of task time (10 s constant, advancing only in half of each theta cycle) | Comparison with animal learning speed | Realistic delays, fewer trials |

Missing areas: orbitofrontal and parietal cortex, CA1, entorhinal grid code, amygdala, acetylcholine, noradrenaline.
Thalamus, cerebellum and sleep replay were built and tested but did not help this circuit. That is not evidence against their role in the brain.

## Verdict
Biologically *constrained*, not biologically *realistic*, and **not yet as biological as it could be**. The first three rows
are the ones that could change a theoretical conclusion. They are not altered now, because the parameters were
frozen before the confirmation seeds; changing them would make those results exploratory. They define stage 2.

## What the task can and cannot say about abstract reasoning
It tests one ingredient: inferring a hidden rule and applying it to known stimuli not yet seen under it since the switch.
It does **not** test new stimuli, a new context, relations, analogy, composition of rules, hierarchy or language. Results should be
described as "context inference", an elementary form of abstraction, never as "abstract reasoning" in general.
