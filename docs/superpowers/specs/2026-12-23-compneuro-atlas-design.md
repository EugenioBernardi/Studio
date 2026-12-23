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
