# Amendment 1 (2026-12-26): hippocampal account of Jones & Breakspear 2026

Added at the user's request, **after tuning had begun but before any confirmation seed was run** and before any
simulation of the elements below. Source: 10.1093/brain/awag325 (SLOD; read in part: introduction, circuit
mapping, Box 2, theta section, discussion of scope). The paper is a theoretical proposal, not data.

## What is added to the hippocampal module
| Paper | Here |
|---|---|
| Entorhinal compression of cortical input | the slowly decaying entorhinal-like cells already present |
| Dentate gyrus: sparse random projection ("frozen noise") plus stochasticity, giving pattern separation | 800 units, ~2% active, fixed random input, input noise |
| CA3: recurrent attractor completing patterns | the existing recurrent Hebbian units |
| Theta: input dominates one half-cycle, recurrence the other; noise is confined to the input half | 200 ms cycle that alternates input and recurrent gain |

Not modelled: CA1 comparison, CA2, semantic conditioning, travelling waves, dual output streams, disease.
So this tests selected elements, **not** SLOD as a whole, and it is not a diffusion model.

## Predictions
| Element | Prediction | Counts against it | Test |
|---|---|---|---|
| Dentate separation | Less sparse dentate code lowers conjunction decoding and inference | No change | dentate 2% -> 50% active |
| Theta gating | Constant mean gains (same average drive) impair inference more than steady accuracy | No change, or equal loss | remove theta alternation |
| Stochasticity | Intermediate dentate noise beats both none and high noise for inference | Best at zero noise | three or more noise levels |
| Attractor completion | Context CCGP is higher in the recurrent half-cycle than in the input half-cycle | Equal or reversed | compare by phase |

The authors note that attractor, successor-map and Tolman-Eichenbaum accounts make convergent predictions. The first and
fourth rows do not separate SLOD from classical attractor models; the noise prediction is the most specific one.
