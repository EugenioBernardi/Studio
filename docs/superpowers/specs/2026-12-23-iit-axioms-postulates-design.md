# Do IIT's axioms do any work? Design

Date: 2026-12-23. Status: draft, waiting for approval. Nothing here is built yet.

## The question

Integrated information theory (IIT) starts from five "axioms" about experience and
moves to five "postulates" about its physical substrate.

> For each IIT 4.0 postulate: which extra premises are needed to reach it from its
> axiom, and once those premises are on the table, does the axiom still do any work?

A second question follows: which of those premises make consciousness depend on a
system's surroundings, and so create the hemisphere puzzle?

**Why it matters.** IIT presents itself as starting from consciousness. If the extra
premises alone already give a postulate, the phenomenology is idle in that step. If
they do not, we can say exactly what the phenomenology adds. Bayne (2018) argues in
prose that the axioms fail, some because they impose no substantive constraint. This
project turns that kind of claim into something a proof assistant can check.

## What is already known

| Source | What it does | What it leaves open |
|---|---|---|
| Albantakis et al. 2023, [IIT 4.0](https://pmc.ncbi.nlm.nih.gov/articles/PMC10581496/) | Calls the step an "inference to a good explanation", not a deduction. Names its extra assumptions: realism, operational physicalism, atomism (Box 1); principles of being, maximal existence and minimal existence (Box 2) | Which assumption carries which postulate |
| Moon 2019, [Exclusion and Underdetermined Qualia](https://pmc.ncbi.nlm.nih.gov/articles/PMC7514894/) | Splits the exclusion step in two, uniqueness and maximality, and gives a seven-line informal argument (IIT 3.0, mechanism level) | Whether the argument is valid; the system level; IIT 4.0 |
| Bayne 2018, [Axiomatic foundations of IIT](https://academic.oup.com/nc/article/2018/1/niy007/5047367) | Argues none of the axioms can play its role | No formal test |
| [Synthese paper on a "transcendental deduction" of IIT](https://link.springer.com/article/10.1007/s11229-022-03704-z) | Links axioms and postulates through philosophical categories | Read in abstract only; full text needed before we claim novelty |
| Mayeux 2026, [Lean 4 formalization](https://zenodo.org/records/22546559) | Machine-checks the mathematics of IIT 4.0. Notes that the paper's two accounts of exclusion differ | The axioms-to-postulates step does not appear in the parts we read. The later stages of the search for complexes are stated to be open |
| Mørch 2019, [Is Consciousness Intrinsic?](https://philpapers.org/archive/MRCICI.pdf) | The trilemma: intrinsic, non-overlapping, reducible | Informal |

We found no machine-checked treatment of the axioms-to-postulates step. That rests on
a handful of searches, not a systematic review. Stage 1 includes a proper one.

## What the throwaway test showed

Isabelle2025, plain HOL, no added axioms. Models come from Nitpick; "proved" means
checked by Isabelle's kernel. A control that should have failed did fail. The files were
scratch files and will be rewritten, not reused.

1. Thin reading of the exclusion axiom ("each experience has exactly one substrate")
   does not give "conscious systems do not overlap" (countermodel).
2. Adding "no overlap" still does not give "highest φ wins" (countermodel).
3. "No overlap" plus **local dominance** ("if a system is conscious, any overlapping
   system with equal or higher φ is conscious too") is equivalent to "every conscious
   system beats all its overlapping rivals" (proved both ways). The proof never uses the
   axiom. **On this reading the axiom is idle.**
4. Published IIT uses two selection rules. *One-shot* (Eq. 26): beat every overlapping
   system. *Step-by-step* (Eqs. 24-25): take the best, remove its units, repeat. The
   paper says one-shot is sufficient, not necessary. With φ free of ties we proved the
   sufficiency, and found a model where a system chosen in a later step loses to an
   overlapping system that was itself excluded. Local dominance fails there.
5. A one-shot maximum is not intrinsic, even when φ itself is (countermodel).

Results 1-2 match Moon's two halves, reached here for systems rather than mechanisms.
Local dominance is our wording. It is close in spirit to IIT's principle of maximal
existence ("what exists is what exists the most"), so it is not a newly found hidden
premise.

## Goals

- For each of the five postulates, a table: axiom reading, premises used, verdict,
  proof or countermodel.
- A verdict on whether each axiom is **working** or **idle**, under each reading.
- A check of Moon's exclusion argument, line by line.
- A list of which premises force consciousness to be extrinsic, linked to hemisphere cases.
- An R Markdown report that builds its tables from the machine results.

## Non-goals

- Testing whether IIT is true, or computing Φ for brains.
- Redoing the IIT mathematics that is already in Lean.
- New patient data. Clinical papers are used as published.
- Changing the Leibniz/Spinoza benchmark or its A0-A3 harness.

## What would make this a failure even if it runs

- **Rigged readings.** We pick a weak reading of an axiom and then announce that it is
  weak. Guard: readings are fixed, sourced and approved by you before any proof.
- **Trivial bridges.** The premise "if the axiom then the postulate" closes every gap.
  Guard: the premise rules below.
- **Overclaiming.** IIT does not claim a deduction, so "does not follow" is not a
  refutation. The report says so on page one.

## Method

### Fixed readings

One table lists, for each axiom, a thin and a rich reading, and for each postulate a
formal statement. Exclusion gets two: one-shot and step-by-step. Every row carries the
exact quote and its location. **You approve this table before proofs start.** Later
changes are allowed but are logged with a reason.

### Premise rules

Each extra premise must:

1. be tagged *published* (with quote) or *ours*;
2. be stated without the postulate's own defined term, or be one instance of a single
   schema applied to all five axioms alike;
3. have a non-trivial model together with the rest: at least one conscious system, one
   non-conscious system and two overlapping systems.

Three premise families are compared:

- **Existence principles** (IIT Box 2): being, maximal existence, minimal existence.
- **Transfer**: what is essential to an experience holds, in cause-effect terms, of its
  substrate. This is where IIT's identity claim would do its work.
- **Moon's premises** (2)-(6), for exclusion only.

### Verdicts

For axiom A, premises B and postulate P:

| Verdict | Needs |
|---|---|
| Gap | A alone: countermodel to P |
| Closed | A and B prove P |
| Minimal | dropping any single premise gives a countermodel |
| Axiom working | B alone: countermodel to P |
| Axiom idle | B alone proves P |
| Disguised postulate | P proves all of B back (reported, not banned) |
| Unknown | neither a proof nor a countermodel within the size limit |

"No countermodel found" is always *unknown*, never *closed*. Minimality is relative to
the premises we list; we do not claim no smaller set exists.

### Logic

Plain HOL first, because it keeps Nitpick fast and models readable. IIT says its axioms
hold of "every conceivable experience", which is modal. So each final verdict is re-run
with necessity added, using the existing `HOML_Base` theory. Any verdict that flips is reported.

### Are the countermodels real IIT systems?

Nitpick may assign φ values that no physical system can have. For each countermodel that
carries a main claim, we search small networks for one with the same pattern of φ
values. Result: *realized*, *not found up to N units*, or *not attempted*. The first
target is the later-stage pattern in result 4.

This needs an IIT 4.0 calculator. PyPI offers PyPhi 1.2.0, which we believe implements
IIT 3.0; 4.0 support has to be confirmed first. If it cannot be had, the
countermodels are reported as abstract only.

### Hemisphere link

For each closed premise set, ask whether "consciousness is intrinsic" survives. Then a
short table sets the needed premise against published findings:

- [Halder et al. 2020](https://consensus.app/papers/details/w:c0b61c59-0354-4ab5-bff6-1cba2d7b6bdf/?utm_source=claude_desktop): Wada EEG, 7 patients, large changes on both sides.
- [Colombo et al. 2025](https://consensus.app/papers/details/w:50e312b7-7431-4ac0-91a4-9a007e7325f7/?utm_source=claude_desktop): sleep-like slow waves in isolated cortex, 10 children.
- [Bauer et al. 2026](https://consensus.app/papers/details/w:b9f0f1e5-b98a-434f-bf93-75fc0d65b066/?utm_source=claude_desktop): default-mode activity kept in the isolated hemisphere, 26 patients.

This table is qualitative, and the clinical reading is yours.

## Approaches considered

| Approach | Gain | Cost |
|---|---|---|
| A. Abstract only: φ is any number | Fast, readable | Countermodels may be impossible in real IIT |
| B. Full IIT mathematics, on top of the Lean work | Faithful | Heavy, different tool, and the axioms still need separate encoding |
| **C. Abstract, plus a reality check on the key countermodels** | Keeps speed, answers the obvious objection | Depends on an IIT 4.0 calculator |

**Pick: C.** This is my call, not something you have agreed to yet.

## Stages

Each stage ends with passing checks. The work lives in `Computational_Metaphysics/iit/`.

0. **Tool check.** The Isabelle tools have an untested fix (a stopped proof was once
   reported as success). Run the offline and live tests and the repeat runs, and finish
   Phase 1. Nothing below relies on the tools before that.
1. **Literature and readings.** Systematic search, full read of the Synthese paper, the
   readings table. *You approve the table.*
2. **Exclusion pilot.** All readings, both selection rules, three premise families,
   Moon's argument, reality check. *Decision point:* if verdicts depend only on the
   choice of reading, we report that and stop.
3. **The other four:** intrinsicality, information, integration, composition.
4. **Modal re-run and hemisphere table.**
5. **Report** in R Markdown, plus a results file it reads.

Every proof and countermodel is a build check: the build fails if a stated outcome
changes. At least one check per stage is a control that must fail. R is not installed in this cloud
machine, so the report is either rendered on your computer or R is installed here.

## Left to the builder

File names, layout of the results file, Nitpick size limits (start at 6 systems), the
network sizes searched, and proof methods.

## My calls, for you to check

- Main question is "is the axiom idle?", not only "is there a gap?". The gap is already
  known in prose.
- Exclusion goes first, as a pilot with a stop option.
- It sits beside the Leibniz/Spinoza benchmark and does not replace it.
- The report is R Markdown, since that is what you work in.
