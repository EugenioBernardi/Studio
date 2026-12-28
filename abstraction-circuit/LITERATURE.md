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

Tang 2026 (10.1038/s41593-026-02491-x): the journal version could not be opened; its 2025 preprint was (see the source check below).

## What looks new, and what doesn't
- **Probably new:** the combination. No model found has local learning only, several areas, hidden-context inference to unseen stimuli, CCGP, and lesions with matched controls.
- **Possibly new:** drifting hippocampal codes degrade a learned readout and activity-dependent metaplasticity rescues it (1/20 to 18/20 seeds). The deep search found no direct precedent, but this needs its own search.
- **Not new:** local learning of context inference; abstract geometry on this task; activity-based expert reversal; hippocampal need for context.

## Is it publishable?
**Not yet; plausibly yes, as a computational paper, after the work below.** The honest framing is "competing proposals tested in one locally learning circuit", including the failed predictions.

Blocking:
1. Finish the learning-time lesions, predictive-map test and sensitivity runs.
2. Replace or justify the riskiest simplifications: cell-by-cell mean subtraction called inhibition, no PFC recurrent learning, 1 s cell time constant (`BIOLOGY_AUDIT.md`).
3. Generalise beyond one task. Done 28 December 2026 (amendment 14): context extends to new stimuli; a third rule missed its criterion (12 of 20).
4. Compare with data, not only with other models: switch curves and error-trial geometry from Bernardi 2020.
5. A causal geometry test that removes the whole redundant context code, with a matched control.
6. Read the closest papers in full, above all CogLinks, Bhatia, Wang-Johnston-Fusi and Tang.

Venues, author pays nothing (requirement set by the user; rules rechecked 28 December 2026). No acceptance rate was found for any of them:
- **PCI Neuroscience, then Peer Community Journal**: best fit. Free for authors and readers. AI-assisted text and code allowed if checked and disclosed; AI-generated illustrations are not. Needs a preprint DOI and code with a permanent DOI. Small: 17 recommended preprints listed since 2021, few of them models, so finding a recommender is the main risk.
- **Journal of Computational Neuroscience** (Springer): free on the subscription route; decline open access. Its own guidelines page could not be opened; check the AI policy before submitting.
- **Neurons, Behavior, Data Analysis, and Theory (NBDT)**: free, but **will not review papers that appear AI-written or in significant part AI-generated**. Earlier recommendation withdrawn. Ask an editor first, even after rewriting, because code and analyses were AI-assisted too.
- **Preprint**: bioRxiv asks for an institutional affiliation; arXiv is the alternative.

**Higher-impact options, checked 28 December 2026** (the author found the 1.4 impact factor of the Journal of Computational Neuroscience too low):
- **Neural Networks** (Elsevier), new first choice. Impact factor 7.2; no fee on the subscription route; scope names cognitive modelling and computational neuroscience, with Neuroscience and Cognitive Science sections; median 9 days to first decision, 78 to decision after review; abstract up to 250 words; AI use must be declared; preprints allowed (journal page and author guide read). Risk: mostly machine learning; a PubMed search found 17 papers since 2024 naming prefrontal cortex, hippocampus or basal ganglia with a model or circuit.
- **Cognitive Neurodynamics** (Springer), second. Impact factor 3.9 to 4.5 on third-party sites; hybrid, so a subscription route should exist. Publisher pages were down (503): confirm scope, fees and AI rules.
- **Hippocampus** (Wiley): author guide says no page charges. Weak fit, since our hippocampal code disagrees with recordings.
- **Journal of Cognitive Neuroscience** (MIT Press): impact factor about 3.0 (third party); author charges not confirmed.
- **Progress in Neurobiology** (Elsevier): impact factor 4.6, free route, but purely theoretical studies are out of scope.

Ruled out: PLOS Computational Biology (about $3,000 per article; fee assistance exists but isn't guaranteed), Neural Computation (non-refundable submission fee since May 2025).
eNeuro not checked.

## Key sources checked against our claims (28 December 2026)
This section supersedes the reading marks above.

| Source | Read | What it changes |
|---|---|---|
| Bernardi 2020 (10.1016/j.cell.2020.09.031) | Main text | Says itself that inference does not require an abstract format. Error-trial pattern agrees with ours. **Disagrees on areas:** after stimulus onset context stays abstract mainly in hippocampus and is at chance in DLPFC; ours is the reverse. A frame cued context on 10% of trials. Data on request |
| Mishchanchuk 2024 (10.1126/science.adq5874) | Main text | vCA1 lesions after training impair hidden-state inference: supports the hippocampal result. Small groups. vCA1 context code abstract, unlike ours |
| Hattori 2023 (10.1038/s41593-023-01485-3) | Passages | OFC plasticity needed for learning across sessions, not for expert performance; OFC activity needed. **Our build/use split is therefore not new** |
| Lee 2025 (P, 10.64898/2025.11.30.691382) | Queried | Same split, plus ventral hippocampus needed in experts |
| CogLinks 2025 (10.1038/s41467-025-63994-y) | Main text, not methods | Local learning of hidden contexts, but two context populations and separate networks per context are built in; no unseen-stimulus test, geometry or hippocampus |
| Bhatia 2026 (P, 10.64898/2026.11.14.765964) | Queried | Same task; backpropagation; inference persists with frozen weights; no removal of the context code |
| Wang, Johnston & Fusi 2026 (P, 10.64898/2026.10.24.761577) | Queried | High-dimensional hippocampus, abstract PFC, as in our circuit; gradient descent, no hidden uncued context |
| Rigotti 2010 (10.1016/j.neuroimage.2010.01.047) | Passages | Already learns contexts locally and infers one stimulus's value from another's. Mechanism not new, and we do not claim it |
| Tang 2025 preprint (10.1101/2025.03.15.643456) of Tang 2026 (10.1038/s41593-026-02491-x) | Results and discussion passages; journal version abstract only | Disentangled CA1 code generalises across mazes; disturbing inhibition raises errors, but this targets its temporal dimension. No test of a matched removal of context |

**What remains ours:** several proposals removed one at a time from one locally learning circuit, while learning and after; an abstract code whose matched removal costs nothing detectable; a gating conclusion that reverses with more realistic memory cells; negative results reported in full.

## Published mechanisms to reuse (27 December 2026)

Asked for by the user: check existing models before building. Source: Firecrawl paper search and PubMed Central. Two UnderMind deep searches were still running when this was written. "Methods read" means the mechanism and equations were read, not the whole paper. "Abstract" means only that.

| Problem here | Published mechanism | Read | Decision |
|---|---|---|---|
| PFC loses the context the hippocampus keeps | **Attractor concretion**, Rigotti et al. 2010 (10.1016/j.neuroimage.2010.01.047). Hebbian term makes each event pattern self-sustaining; temporal sequence term links patterns that follow each other, so events of one context merge into one attractor. Both have soft bounds and stop once a pattern sustains itself. A mismatch signal resets activity. | Methods read | **Test next**, in place of the home-made PFC recurrent rule |
| Surprise overwrites good mappings | **SpikeSuM-C**, Barry & Gerstner 2024 (10.1371/journal.pcbi.1011839; code github.com/martinbarry59/SpikeSuMNet, not run). Surprise = eta1 tanh(A) + eta2 tanh(A) for A above a threshold (expected vs unexpected uncertainty). It also switches modules, and only the best-predicting module is plastic. | Passages read | Reuse the surprise function if arousal is kept. **Not the modules**: at least as many modules as rules must be supplied, which is close to building the contexts in |
| When the striatum may learn | **Cholinergic interneuron pause**, Franklin & Frank 2015 (10.7554/eLife.12029); Ashby & Crossley 2011 (10.1162/jocn.2010.21523) | Passages / abstract | Second candidate, in place of `amy_s` |
| Amygdala | Carrere & Alexandre 2015 (10.3389/fnsys.2015.00041): context from hippocampus and PFC selects fear or extinction cells, and the amygdala drives acetylcholine, which facilitates hippocampal learning. Moustafa et al. 2013 (10.1016/j.bandc.2012.10.005). | Abstracts | Template if an amygdala module is built; ours is only a scalar |
| Noradrenaline and acetylcholine as unexpected and expected uncertainty | Avery et al. 2012 (10.3389/fncom.2012.00005) | Abstract | Background |
| Striatal acetylcholine and new states in reversal | Stalnaker et al. 2016 (10.1523/JNEUROSCI.0157-16.2016); Lowes et al. 2026, preprint (10.64898/2026.07.29.741321) | Abstracts | Experimental support for the second candidate |

### What this means for the paper
Corrected after the user's comment. The aim is to test theories of how abstract thinking is implemented in the brain, not to propose a new algorithm or structure. Finding that a mechanism is already published therefore takes nothing from the contribution: published mechanisms make better instruments, because each theory is then represented by its authors' own proposal and not by our version of it. Anything we build ourselves is instrumental and must be labelled so.

- **Claim:** competing theories are put in one circuit, on one task, with predictions written first and matched lesions.
- **Not claimed:** that the circuit, its learning rules, or local learning of hidden context is new.
- **Rigotti et al. 2010 is a theory to test, not only a tool.** It proposes that abstract context forms because events that follow each other in time are merged. It joins the list of theories, with its own predictions and its own result that would count against it.
- The novelty section above, where it stresses the combination of model features, is replaced by this one.

### Deep-search results (UnderMind, finished 27 December 2026)
From the reports only; the papers below have not been read in full.
- **Surprise and context switching:** the main design choice reported is whether surprise raises a global learning rate or moves activity into another stored context; the second protects associations that become valid again. This is a contrast between proposals that our circuit can test.
- **Attractor switching:** He 2025 (10.1101/2025.03.13.643078), entropy of thalamic activity switches the active PFC attractor and does not change the striatal learning rate. Code not established.
- **PFC memory:** no published model found combines 100 ms cells, NMDA-like maintenance, sparse activity, retention over many trials, fast switching and local learning.

## Striatal action choice (Amendment 11; passages read, not in full)
- Lindsey et al. 2025, https://doi.org/10.7554/eLife.101747: three-factor striatal learning; D1 and D2 cells of the chosen action must be co-active.
- Jaskir & Frank 2023, https://doi.org/10.7554/eLife.85107, and Collins & Frank 2014 (abstract only), https://doi.org/10.1037/a0037015: opponent actors with a Hebbian term.
- Franklin & Frank 2015, https://doi.org/10.7554/eLife.12029: cholinergic pauses trade stability against flexibility.

## Size and wiring of PFC (Amendment 12)
- Rigotti et al. 2010, https://doi.org/10.3389/fncom.2010.00024 (via PubMed, main passages read): randomly connected mixing cells solve context problems; four per recurrent cell in their simulations; best when each responds to about half of the conditions.
- Barak et al. 2013, https://doi.org/10.1523/JNEUROSCI.2753-12.2013 (via PubMed, abstract only): optimum near 0.1 when generalization over noise matters. Disagrees with the above.
- Lindsay et al. 2017, https://doi.org/10.1523/JNEUROSCI.1222-17.2017 (via PubMed, abstract only): monkey PFC has more mixed selectivity than random wiring predicts; Hebbian learning closes the gap.
- van Albada et al. 2015, https://arxiv.org/abs/1411.4770 (passages read): how to change network size and keep rates and correlations.

## Relational reasoning (Amendment 13)
- Lippl et al. 2024, https://doi.org/10.1073/pnas.2314511121 (via PubMed, main passages read): transitive inference follows from additive codes and simple learning; conjunctive codes impair it.
- Miconi & Kay 2025, https://doi.org/10.1038/s41593-024-01852-8 (preprint passages read): list linking in trained plastic networks through reinstatement of absent items.
- Abstracts only: Frank et al. 2003, https://doi.org/10.1002/hipo.10084; Van der Jeugd et al. 2009, https://doi.org/10.1037/a0013990; Koscik & Tranel 2012, https://doi.org/10.1162/jocn_a_00203; Jensen et al. 2019, https://doi.org/10.1126/sciadv.aaw2089; Nelli et al. 2023, https://doi.org/10.1016/j.neuron.2023.02.014; Basile et al. 2020, https://doi.org/10.1126/sciadv.aaz0484; Sotelo-Parrilla et al. 2025, https://doi.org/10.1002/hipo.70007.

## Value transfer and replay (Amendments 8, 9 and 15)
- Wimmer & Shohamy 2012, https://doi.org/10.1126/science.1223252 (abstract only): value spreads between associated items through the hippocampus.
- Moustafa et al. 2010, https://doi.org/10.1016/j.bandc.2010.07.013 (abstract only): model of acquired equivalence in hippocampal and striatal patients.
- Liu et al. 2021, https://doi.org/10.1126/science.abf1357 (via PubMed, main text read, not the supplement): replay of paths not taken after reward goes with nonlocal learning.

## Have the predicted experiments been done? (28 December 2026)
Targeted searches in Firecrawl's paper index, Undermind and PubMed; not systematic. Absence below means "not found".
1. **Plasticity blocked in experts.** Largely done for familiar items: Lee et al. 2025 (preprint, 10.64898/2025.11.30.691382, passages read), Hattori et al. 2023. Adding new items to a known hidden context under such blockade: not found.
2. **Item taught in one hidden context.** Not found. Near: Cox & Fiez 2020 (10.1111/ejn.14577, abstract), Liljeholm & Balleine 2010 (10.1037/a0016484, read in full). Patients: Vila-Ballo et al. 2017 (10.1523/JNEUROSCI.3212-16.2017, abstract).
3. **Time-made groups and spread.** Close precedent, against the circuit: Pudhiyidath et al. 2022 (10.1162/jocn_a_01864, passages). It tested property judgements, not a change of value. Also Yu & Zhao 2018 (10.1016/j.cognition.2018.08.015, abstract), not cited.
4. **Matched disturbance of an abstract code.** Not found. Region-level: Pan et al. 2026 (10.1038/s41562-026-02627-w, passages); Marche et al. 2026 in macaques (10.1038/s41467-025-65766-0, abstract), not cited.
