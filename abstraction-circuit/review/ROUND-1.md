# Internal review, round 1 (28 December 2026)

**Recommendation: major revision.** The numbers are right. Two claims were stronger than the data, and the main null result lacked a positive control (since added, issue 3).

## Gate 1. Numbers: passed

Learning, lesions, value spread, grouping and new rules were recalculated in Python from the per-seed files (`recompute.txt`). Means agree with the paper; interval ends differ by at most about 0.005, from resampling. The geometry decoders were not rerun: their stored per-seed scores were used.

## Gates 2 and 3. Issues

| # | Role | Severity | Issue | Evidence | Outcome |
|---|---|---|---|---|---|
| 1 | Statistician | **Major** | The paper called always-open gates "harmless" in the simpler circuit. Entry 32 of the log said steady accuracy would be reported beside inference; it was not | Steady accuracy -0.090 (-0.118 to -0.066), lower in 20 of 20 seeds. Random gates -0.125 | **Fixed.** Reported; the claim that a shortcut "reversed" the gating verdict is withdrawn |
| 2 | Modeller | **Major** | "Applies the context to stimuli learned later" suggests that the earlier abstraction helped. The untrained control was mentioned, but beside steady accuracy and without the comparison | First new stimulus: trained 0.717, untrained 0.678, difference 0.038 (-0.038 to 0.114). Early accuracy +0.134 (0.092 to 0.174) | **Fixed** in abstract, Results and Discussion |
| 3 | Modeller | **Major** | The value-spread test has no positive control. Without one, a null could mean that the test cannot detect spread | No condition in which spread is expected | **Closed 28 December (amendment 16).** Look-alike partners shared value: 0.317 (0.217 to 0.421). The hippocampal route alone carried 0.076 (0.041 to 0.109), so the null for a hippocampal code is less strong than the overall result; now stated |
| 4 | Clinician | **Major** | Silencing the hippocampus impairs all performance, not inference alone, and may only remove drive to PFC | Steady accuracy -0.361. Silencing half of PFC, not matched for drive, costs inference 0.129 | **Fixed** in text. A drive-matched lesion is open |
| 5 | Statistician | Minor | "18 of 20 learned and were right on 83%" reads as the 18; the 83% is over all 20 | 0.831 for all 20, 0.846 for the 18 | **Fixed** |
| 6 | Statistician | Minor | "No measurable cost" of freezing plasticity hides a small one | Steady accuracy, dopamine-gated learning off -0.041 (-0.081 to -0.011); all off -0.014 | **Fixed** |
| 7 | Modeller | Minor | Third rule: untrained circuits on the same trials were left out of the paper for conflict items | 0.682 against 0.587, difference 0.095 (0.001 to 0.186), p = 0.069 | **Fixed** |
| 8 | Modeller | Minor | Methods said only PFC recurrence is fixed, and gave the CA3 trace as 10 s | Hippocampal input to PFC is fixed too; the trace is about 20 s of task time | **Fixed** |
| 9 | Experimentalist | Minor | The monkey values for the first, second and third stimulus were read by eye | - | Stated in the text. **Open:** keep it as a rough comparison, or drop it |
| 10 | Statistician | Minor | Removing the context axes: the planned control failed to match, and the matched one is exploratory | Variance removed 40% against 14% | Already stated. The null on *use* in the simpler circuit stays exploratory |

## Gate 4. Sources: open

Sources the argument leans on that were not read in full: Hattori 2023 and Miconi & Kay 2025 (passages), Lee 2025 (queried through a tool), Rigotti 2013, Stachenfeld 2017, Wang 2018, O'Reilly & Frank 2006 and Wimmer & Shohamy 2012 (abstract or summary only). The last five define theories or designs that we test, so they come first.

## Gate 5. Outside eyes: open

## What the paper can still claim

1. **Holds.** In this circuit, plasticity is needed to learn hidden-context inference and is not needed to express it afterwards.
2. **Holds, with a condition.** An abstract group code formed without value spreading along it to a relevant degree. The test detects spread between look-alike partners (issue 3, closed). Conditions: value, not choices; and the hippocampal route carries little value between stimuli even then.
3. **Weakened.** The two versions differ on gating in degree, not in kind.

## Before round 2

1. Done: positive control for issue 3.
2. The author reads the five sources above.
3. The author rewrites the text; then all five gates again.
