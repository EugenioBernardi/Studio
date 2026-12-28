---
title: "Outline for the rewrite"
---

Numbers are means over seeds with 95% intervals, taken from the current `paper.docx`. "Simpler" is the circuit that learned the task; "biological" is the version with fewer shortcuts, which missed the criterion. Always say which one a result comes from.

# The paper in one sentence

**In one circuit that learns only locally, building an abstraction, expressing it, and holding an abstract code turned out to be three different things.**

Possible titles:

1. Building an abstraction is not using it: competing theories tested in one locally learning circuit
2. An abstract neural code need not be used: lesion tests in a prefrontal-hippocampal circuit model

## Three claims to defend

| Claim | Best evidence | Strength |
|---|---|---|
| **1. Plasticity builds the abstraction; activity expresses it** | Simpler: 0 of 20 learned without dopamine-gated or Hebbian plasticity. After training, freezing all plasticity changed inference by 0.00 (-0.02 to 0.01) | Strong in this model; agrees with mouse data, so not new |
| **2. An abstract code can exist without being used** | Biological: strong group code (0.94), but value spread only 0.03 (-0.02 to 0.08), 40 seeds. Simpler: better matched removal of the context axis cost 0.00 (-0.06 to 0.07) | First part firm for value, and the test is sensitive: look-alike partners shared 0.32 (0.22 to 0.42). But most of that went through PFC, and the hippocampal route carried only 0.08 (0.04 to 0.11). Second part exploratory and leaves room for a moderate effect |
| **3. Modelling shortcuts can change the verdict on a theory** | Always-open gates after training changed inference by 0.00 (-0.04 to 0.04) in the simpler circuit and -0.35 in the biological one. They cost steady accuracy in both (-0.09 and -0.27) | **Weak**: the circuits differ in degree, and the second failed its criterion |

Everything else supports, limits or qualifies these. If a paragraph serves none of them, move it to the supplement.

# Target journal

**First choice: *Neural Networks*, section "Neuroscience".** Free on the subscription route. Second: *Cognitive Neurodynamics*. Third: *Journal of Computational Neuroscience*. Ready packs for all three are in `journals/`.

What this changes in the text:

- Readers know networks better than brains: explain each theory in one plain sentence.
- Put more weight on claims 2 and 3. "A decodable, abstract representation is not evidence that a network uses it" matters to anyone who analyses networks.
- State what local learning achieves next to the backpropagation reference.
- Abstract up to 250 words; 3 to 5 highlights of at most 85 characters each; numbered sections.
- An AI declaration goes before the reference list.

# Section by section

## Abstract (at most 250 words; the draft has about 280)
Problem, one circuit, task, claims 1 to 3, one sentence of limits. Keep four numbers: 18 of 20, 83%, 0 of 20, 40 circuits. Include the failure: 6 of 20.

## Introduction (4 paragraphs)
1. **Phenomenon.** After a rule change, one surprise can update cases not yet met. You could open with a clinical example of failed set shifting; that is your ground and the draft has none.
2. **Theories.** Format (geometry, mixed selectivity) against mechanism (predictive map, meta-RL, gating, fast plasticity, grouping by time, relational memory).
3. **Gap.** Each theory has its own model and task, so nobody can say which ingredient is needed when all are present.
4. **Approach.** One circuit, predictions written first, two questions per theory: needed to *build*? needed to *use*? Say here that the circuit is an instrument and its rules are not new.

## Methods
Main message: *nothing in the inputs, targets or wiring gives the context away.*

- Task, and the inference measure (a stimulus-by-stimulus learner scores 0.03).
- Circuit in one figure and one table; equations in the supplement.
- Criteria fixed beforehand: accuracy 0.80, inference above 0.5, 15 of 20 seeds.
- Plans were committed to the repository, **not** to a public registry. Do not write "preregistered" without saying so.

## Results

| # | Heading | Main message | Numbers to cite | Figure |
|---|---|---|---|---|
| 1 | The circuit infers a hidden context | It learns with local rules | 18/20; accuracy 0.89 (0.87 to 0.92); inference 0.83 (0.81 to 0.85); untuned-setting check 8 to 10 of 10 | 2, 3 |
| 2 | Plasticity builds, activity expresses | Same part, different role before and after learning | Learning: 0/20 without each of dopamine-gated plasticity, Hebbian plasticity, hippocampus. After: no hippocampus 0.49; no plasticity 0.00 change | 4 |
| 3 | What it abstracts is a state, not a rule | Context reaches new stimuli; "everything reverses" is never worked out | New stimuli 0.72 (0.66 to 0.77); untaught context 0.22 (0.16 to 0.29); third rule 12/20, 15 needed; conflict items 0.68 (0.62 to 0.74). **Always add:** untrained circuits given the same trials reached 0.68 on new stimuli and 0.59 on conflict items | 10 |
| 4 | The code is abstract, and falls on errors | The usual signature is present | PFC CCGP 0.99; errors 1.00 to 0.92; new stimuli 0.82 (0.77 to 0.87) | 5 |
| 5 | Removing it has no specific cost | Signature is not use | Planned: -0.11 (-0.17 to -0.05), flawed control. Better matched: 0.00 (-0.06 to 0.07) | - |
| 6 | Timing alone builds a code that value ignores | The clearest case of an unused code | Hippocampus 0.94; stimulus itself 0.71; partner 0.03 (-0.02 to 0.08); look-alike partners 0.32 (0.22 to 0.42), hippocampal share 0.08; real vs shuffled replay 0.04 (0.02 to 0.06) | 7, 8 |
| 7 | A more biological circuit fails, and disagrees on gating | Shortcuts can decide the verdict | 6/20; inference 0.76 (0.73 to 0.79); open gates -0.35 | 11 |
| 8 | Two theories that fared badly (short) | Report, do not dwell | Predictive map: reward changed the code more than transitions, 20/20. Relational: 0.60 (0.53 to 0.66), corrected p = 0.064 | 6, 9 |

This order differs from the draft: new stimuli move up to 3, because they show what was learned before you ask how it is coded. Figures 3, 6 and 9 can go to the supplement.

## Discussion (built around four testable predictions)
Frame: the model generates hypotheses; each prediction comes with what would count against it and what is already known. Strongest and most open first.

| # | Prediction | Already known | How open |
|---|---|---|---|
| 1 | In trained animals, blocking hippocampal plasticity spares familiar and new items; blocking all plasticity spares familiar items but not new ones; blocking dopamine signals alone harms both | Familiar items: in line in mice (Lee 2025, preprint; Hattori 2023; Mishchanchuk 2024) | **New items: open** |
| 2 | An item taught in one hidden context is answered wrongly after a switch: 0.22 correct | People can learn a related inference with many errors (Cox & Fiez 2020), or notice linked items (Liljeholm & Balleine 2010) | **Open** with hidden contexts and in patients. Behaviour only |
| 3 | A time-made group code does not predict how far value spreads | **Points against the model:** a more faithful hippocampal community code went with more property inference (Pudhiyidath 2022); value spreads by reactivation (Wimmer & Shohamy 2012) | Partly done. Open for implicit value change |
| 4 | Disturbing only the abstract code costs little inference | Regions disturbed, not codes (Pan 2026; Tang 2025, preprint) | Open, but rests on an exploratory result |

Then: a caution about models (gating), limits, conclusion. Never call these experiments "new": the search was targeted, not systematic.

# What reviewers are likely to attack

| Attack | How strong | Honest answer |
|---|---|---|
| "Your biological circuit failed, so why trust the simple one?" | **Strong** | Concede it. Building and expressing agreed in both; gating did not, and you say so |
| "The two tests of code use come from different circuits and different codes" | **Strong** | True. The value test concerns a group code in the biological circuit, the removal test a context code in the simpler one. Never merge them into one result |
| "Your test could not have found spread" | Medium | It could: look-alike partners shared 0.32. Concede that the hippocampal route alone carried 0.08 at most, below the 0.10 threshold, and that why value ignores the group code is unexplained |
| "Value is not behaviour" | **Strong** | True. Choices were not tested, because group members need different actions |
| "The hippocampus does the opposite of the monkey's" | **Strong** | State it in Results, not only in the limits. No claim about which area holds the abstraction |
| "Of course it needs plasticity to learn" | Medium | The finding is the other half: no cost afterwards, with inference intact |
| "Closed gates nearly freeze memory, so activity had to suffice" | Medium | Without that shortcut, all learning off changed inference by +0.04 (0.02 to 0.06). That circuit failed the criterion, so it is only supportive |
| "This tests meta-RL and the predictive map unfairly" | Medium | Agree: PFC recurrence was fixed, and reward changes also change policy. Claim only that *your predictions* failed |
| "Why is 0.10 the smallest relevant effect?" | Medium | A judgement fixed before the data, about one eighth of the pilot's direct effect. Show the interval and let readers choose |
| "Too much tuning" | Medium | Separate tuning seeds, new seeds for each confirmation, public log of changes |
| "Not compared with data" | Medium | Published values only; the recordings were not reanalysed |
| "This is not abstract reasoning" | Medium | Agree in the first page: hidden-context inference, an elementary form |

# Sentences to avoid

| Do not write | Because | Write instead |
|---|---|---|
| "The brain does not use abstract codes" | The model cannot show it | "An abstract code is weak evidence of use" |
| "Replay carries value along the abstract code" | A smaller effect also followed mixed training | "What was replayed mattered slightly" |
| "Gating is not needed" | The two versions disagree | "Not needed in the simpler circuit" |
| "Refutes the predictive map" | Only your prediction failed | "Counts against our prediction" |
| "Preregistered" | No public registry | "Fixed and committed before the runs" |
| "First model to..." | Novelty was not established | Leave it out |

# Before you submit

- [ ] Read in full every paper you lean on. Priority: Tang 2026 (final version, only the abstract was open to me), Hattori 2023, Lee 2025, Rigotti 2010, Wang 2018. The draft marks how far I read each one.
- [ ] Redraw the circuit figure.
- [ ] Remove the [F], [P], [Q] and [A] marks from the references.
- [ ] Public repository and a code DOI, with the plans and the log of changes.
- [ ] Recheck the journal's author guide on the day you submit (*Neural Networks* read on 28 December 2026).
- [ ] Decline open access at acceptance: the subscription route is the free one.
- [ ] State how AI was used. Rewriting the text yourself does not remove this: the code, simulations and first draft were made with it.
- [ ] Ask one person who builds such models to read claims 2 and 3.
