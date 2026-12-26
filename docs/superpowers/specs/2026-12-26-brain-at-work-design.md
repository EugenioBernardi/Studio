# The brain at work: design

Status: approved in conversation, 2026-12-26 ("Build separate tasks, but later I would like, if it's possible, to make videos out of it").

## Intent
One 3D brain on which eight tasks can be run, so that each structure is seen doing its part of a computation. For a neurologist: reasoning from mechanism to clinical sign, and teaching it. It joins three earlier projects in this repository: the Jülich atlas (anatomy), the atlas of computational neuroscience (honesty rules, Marr's levels, R companions) and the circuit simulators.

## Approaches
1. **Separate tasks on one shared brain (picked).** Each task runs its own tested circuit. Lesions and dopamine belong to the brain and persist when the task changes. Cost: no single story through the whole brain.
2. **One continuous episode.** Striking, but the signals between circuits would be invented and no data could validate them.
3. **One large coupled whole-brain model.** No published model performs all eight tasks with these structures; it would look integrated and mean little.

## Tasks
| Task | Computation | Source of the model |
|---|---|---|
| Release a movement sequence | gating by disinhibition | `models/basal-ganglia.js` (circuit simulators) plus a new sequencing layer |
| Correct a reach | prediction against sensory delay; error-driven adaptation | new; adaptation law as in the atlas's Marr-Albus page |
| Relay and broadcast a sensation | gated relay, then ignition | new |
| Map a space, then replay it | grid to place code, sequence learning, replay | new, compact |
| Learn a threat, then safety | prediction error, context-gated extinction | `models/amygdala.js` (circuit simulators) |
| Hold a rule and decide | persistent activity, evidence accumulation | Wong and Wang 2006 equations plus a rule layer |
| Recognise an object | form and motion streams | `integrated-loop/src/vision.js` (circuit simulators) |
| Know what it means | hub and spokes | new, after Rogers 2004 and Saxe 2019 |

## What the person sees
- The brain in the centre; tasks beside it; a panel with the behaviour, the key signal and what each structure computes; a timeline that plays, pauses and scrubs.
- Structures glow with the model's activity; pulses travel along the connections.
- Click a structure to lesion it; one dopamine control. Both carry over between tasks. The behaviour changes only because the model changes.

## Rules
- Glow is labelled simulated, not measured. Nothing is scripted: text may describe a phase, never announce a result the model did not produce.
- Each model is tested against a known result, intact and lesioned.
- Failures and limits of each model are stated on its page. Where dopamine does not enter a model, the page says so.
- References checked in PubMed. Clinical claims graded established, plausible or speculative.
- One R Markdown companion per task, written independently and compared with the JavaScript.
- The Jülich maps are CC BY-NC-SA 4.0: credit and non-commercial use stay visible.

## Videos later
A run is computed once into a recording from a fixed seed. The page is a pure function of (task, brain state, time, camera), so any moment can be redrawn exactly and exported frame by frame. Exporting video is not part of this version.

## Non-goals
Not a coupled whole-brain simulation, not a fit to patient data, not clinical advice. The three earlier projects are copied from, never changed.
Failure would be a pretty light show whose lesions are scripted.

## Builder's calls
Plain JavaScript modules and three.js in `brain-at-work/`; models run in a web worker; one build script; look matches the Jülich atlas.
