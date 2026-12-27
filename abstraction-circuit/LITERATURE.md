# Literature check and publishability

27 December 2026. Searches: UnderMind (two deep searches), Firecrawl, PubMed.
**No paper below was read in full by me.** Marks: [Q] full text queried through UnderMind's reader; [F] I read the relevant
figure and passage myself; [A] abstract or search-report summary only. Preprints are marked (P). All DOIs resolved.

## The question
Which biological proposals about abstraction hold up inside one circuit? The task tests one elementary form: inferring a hidden
context and applying it to stimuli not yet seen since the switch. It says nothing about analogy, composition or relational reasoning.

## Proposal by proposal
| Proposal | This circuit (20 seeds) | Closest evidence | Reading |
|---|---|---|---|
| Abstract geometry (Bernardi 2020, 10.1016/j.cell.2020.09.031 [F]) | PFC context CCGP .994, null .560; falls on errors more than decoding does. Removing the context axis harms behaviour, but a variance-matched PFC control harms it equally | Monkeys: context CCGP lower on errors, decoding not significantly so. The deep search found no neural test with a variance-matched control | Tracks behaviour; causal role not shown |
| Mixed selectivity | Removing the stimulus x context part = matched control | - | No specific role found |
| Slow learning, then activity dynamics (meta-RL) | With all plasticity frozen after training, inference is unchanged (.848 vs .851); blocking dopamine or Hebbian learning during training: 0/20 learn | Lee 2025 (P, 10.64898/2025.11.30.691382 [Q]); Hattori 2023 (10.1038/s41593-023-01485-3 [A]): plasticity needed to acquire, largely not to express, expert reversal | Best match to animal data. PFC recurrent plasticity is off, so not a test of meta-RL in PFC |
| Fast Hebbian plasticity at test | Not needed after training | Lee 2025: CaMKII block in ventral hippocampus spared expert reversal | Prediction failed; needed for learning only |
| Hippocampus supplies context | Silencing it: inference .489 (chance) | Lee 2025: ventral hippocampal silencing impairs dynamic reversal; Mishchanchuk 2024 (10.1126/science.adq5874 [A]); Julian 2026 (P, 10.64898/2026.07.06.732916 [Q]): reactivated engrams reinstate PFC context | Consistent |
| Basal ganglia gating | Closed or random gates harm test behaviour; always-open spares inference | Frank & Badre 2012 (10.1093/cercor/bhr114 [A]); Collins & Frank 2013 (10.1037/a0030852 [A]) | Partial support |
| Predictive map | Running | - | Open |

**Behaviour against monkeys** (first presentation of the 2nd, 3rd, 4th image after a switch; monkey values read by eye from Fig. 1C [F]):
monkeys about 55, 73, 87%; circuit 67, 89, 94%. The brief's "one trial should be enough" is stricter than the animals' behaviour.
The circuit is somewhat better than the animals, so it is not a quantitative fit.

## Closest models
| Model | Overlap | What it lacks |
|---|---|---|
| Wang, Lynch & Halassa 2025, CogLinks (10.1038/s41467-025-63994-y [A]) | Hidden-context reversal, local learning, corticostriatal + thalamocortical, lesions | Unseen-stimulus test, geometry, hippocampus |
| Wang 2025 (10.1038/s41467-025-63995-x [Q]) | Same family, local rules, human and mouse data | Unseen-stimulus test, CCGP |
| Bhatia 2026 (P, 10.64898/2026.11.14.765964 [Q]) | **Same Bernardi task**, high context CCGP | Trained by minimising prediction error (backpropagation); does not choose actions |
| Hummos 2026, NeuraGEM (P, 10.64898/2026.03.31.715618 [Q]) | Latent context, CCGP, fast activity + slow weights | Local learning, brain areas |
| Wang, Johnston & Fusi 2026 (P, 10.64898/2026.10.24.761577 [Q]) | High-dimensional hippocampus helps abstract PFC codes, the pattern we also see | Hidden context, local learning, basal ganglia |
| Zheng 2024 (10.1038/s41467-024-52289-3 [Q]) | Hebbian context inference | Unseen-stimulus test, CCGP; backpropagation for complex tasks |
| He 2025 (P, 10.1101/2025.03.13.643078 [Q]) | Basal ganglia-thalamus-cortex, hidden state | Hippocampus, geometry, unseen-stimulus test |
| Liu & Wang 2024 (10.1038/s41467-024-50501-y [A]) | E/I cell types, uncued switching, subspaces | Local learning |

Tang 2026 (10.1038/s41593-026-02491-x), on hippocampal circuit mechanisms for disentangled codes, could not be opened. It must be read before any novelty claim.

## What looks new, and what doesn't
- **Probably new:** the combination. No model found has local learning only, several areas, hidden-context inference to unseen stimuli, CCGP, and lesions with matched controls.
- **Possibly new:** drifting hippocampal codes degrade a learned readout and activity-dependent metaplasticity rescues it (1/20 to 18/20 seeds). The deep search found no direct precedent, but this needs its own search.
- **Not new:** local learning of context inference; abstract geometry on this task; activity-based expert reversal; hippocampal need for context.

## Is it publishable?
**Not yet; plausibly yes, as a computational paper, after the work below.** The honest framing is "competing proposals tested in one locally learning circuit", including the failed predictions.

Blocking:
1. Finish the learning-time lesions, predictive-map test and sensitivity runs.
2. Replace or justify the riskiest simplifications: cell-by-cell mean subtraction called inhibition, no PFC recurrent learning, 1 s cell time constant (`BIOLOGY_AUDIT.md`).
3. Generalise beyond one task: at least a third context and new stimuli. Metaplasticity that never recovers may fail here.
4. Compare with data, not only with other models: switch curves and error-trial geometry from Bernardi 2020.
5. A causal geometry test that removes the whole redundant context code, with a matched control.
6. Read the closest papers in full, above all CogLinks, Bhatia, Wang-Johnston-Fusi and Tang.

Venues, author pays nothing (requirement set by the user; fees checked 27 December 2026):
- **Neurons, Behavior, Data Analysis, and Theory (NBDT)**: best fit. Computational neuroscience, open access, no fees (DOAJ), still publishing (latest article November 2026). Small journal.
- **Journal of Computational Neuroscience** (Springer): free on the subscription route; decline the open-access option. A preprint keeps the work readable.
- **Preprint** on bioRxiv or arXiv first.

Ruled out: PLOS Computational Biology (about $3,000 per article; fee assistance exists but isn't guaranteed), Neural Computation (non-refundable submission fee since May 2025).
eNeuro not checked.
