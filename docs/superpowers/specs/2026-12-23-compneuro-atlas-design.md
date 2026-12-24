# Atlas of Computational Neuroscience: design

Status: approved in conversation, 2026-12-23.

## Intent
An interactive atlas of runnable computational-neuroscience models, made for a
neurologist who works across basic, computational, translational and clinical
neuroscience and does research in R Markdown. It connects mechanism to clinic
and gives code that can be reused.

## Approaches
1. **Interactive site plus R Markdown companions (picked).** Live sliders in the
   browser, reusable analysis in R. Cost: each model is implemented twice, so
   the two must be checked against each other.
2. **R Markdown / Shiny only.** One language, but live simulation needs an R
   server and the map becomes a plain index.
3. **Static illustrated reference.** Cheapest, but nothing to explore.

## What it is
- **Home: a map.** Rows: synapse, neuron, circuit, whole brain. Columns:
  biophysics, dynamics, computation, disease. Finished models open; the others
  are visibly marked as planned.
- **Model page:** live simulation with sliders; equations; what it explains;
  where it fails; clinical bridge; key references; links to related models;
  its R Markdown companion.
- **Clinical bridge:** every claim is labelled established, plausible or
  speculative.
- **References:** each one checked against PubMed; anything not found there is
  marked as such.
- **R Markdown companion:** self-contained, reproduces the page's main figure.

## First version: eight models
Hodgkin-Huxley, FitzHugh-Nagumo, leaky integrate-and-fire, STDP, E/I balance,
attractor memory (Hopfield), drift-diffusion, Epileptor.

## Second version: three rhythm models
Shared question: does the rhythm do the work, or only accompany it?
- **Parkinson's beta:** Holgado et al. (2010), equations and parameters from the
  paper. Noise and stimulation are the atlas's additions and are labelled so.
- **Communication through coherence:** a schematic with a gate that can be
  switched off, so coherence without selection is visible.
- **Rhythms for syntax:** a structure-building listener against a word-only one.
  Cross-frequency coupling is not simulated.
- New row, "Between regions". Hippocampal diffusion (Jones and Breakspear, 2026)
  is planned and waits for the full paper.

## Third version: how rhythms form
- **Gamma:** excitatory-inhibitory network after Borgers and Kopell (2003, 2005).
  Parameters are the atlas's own. Single-cell rate is checked against the exact one.
- **Kuramoto:** fills the "Metastability" square. Uniform network is checked
  against the exact order; eight communities with a lag give metastability.
  Frequencies must differ slightly, or metastability fades in long runs.

## Fourth version: Marr's levels, the Systems row, and the last planned cells
- **Marr's three levels on every page.** `src/levels.js` holds a triple per model:
  what problem is solved, by what procedure, in what tissue. Several answer
  "none claimed", which is itself informative.
- **Systems row:** Marr-Albus cerebellum, Marr-Hildreth edge detection,
  dopamine and reward prediction error, predictive coding.
- **Neural mass** (Jansen-Rit) and **NMDA receptor hypofunction** (after Murray's
  spiking model, reduced to a ring).
- **Receptor kinetics:** two-state AMPA, NMDA and GABA-A with the rate constants
  Destexhe, Mainen and Sejnowski fitted, and the Jahr-Stevens magnesium block.
  The exact piecewise-exponential solution is what the page integrates against.
- **Short-term plasticity:** Tsodyks-Markram, plus an added neuromuscular stage
  that reproduces the myasthenia and Lambert-Eaton patterns. The muscle
  parameters are illustrative and the page says so.
- **Channelopathies:** a muscle fibre after Cannon, Brown and Corey (1993), with
  one compartment and a tubular potassium pool. Myotonia needs the tubules;
  more leak gives a second, depolarised resting state.
- **Conduction delays:** two phase oscillators with a delay. Both locked
  branches are solved exactly, and the simulation is checked against them.
- **Hippocampal diffusion:** a toy of the SLOD proposal (Jones and Breakspear,
  Brain 2026), read in full. Six latent scenes, a theta-scheduled diffusion, two
  decoding streams. Each dementia is a different broken stage. The page states
  plainly that the arithmetic is the atlas's own and that the syndromes get no
  distinctive signature here, which is what the authors ask to be tested.
- Every cell of the map is now a runnable model.

## Lessons the build taught
- The build derives each model's file from its id, so `models/<id>.js` must match
  exactly. A mismatch (`shortterm.js`) broke the build silently for several
  commits while the browser check ran against a stale page.
- `check.sh` now fails loudly on a failed build or browser check instead of
  showing only the tail of the error.
- `bars` is a property of a series, not of a chart. The content test now rejects
  a chart-level `bars`.

## Non-goals and anti-goals
- Not an anatomical atlas, not an exhaustive encyclopedia, not clinical advice.
- Failure would be: attractive demos with wrong dynamics, unverified citations,
  or clinical claims stated more strongly than the evidence allows.
- `Computational_Metaphysics` stays untouched.

## Builder's calls
- Plain JavaScript in `atlas/`, no framework. A small Node script builds one
  self-contained HTML file that works offline and can be published anywhere.
- Simulation code is separate from drawing code and tested on known results
  (spike thresholds, analytic rates, seizure-like cycling).
- R companions use base R plus ggplot2 so they knit with little setup.
