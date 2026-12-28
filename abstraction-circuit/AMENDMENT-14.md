# Amendment 14: new stimuli and a third rule

Written 28 December 2026, before any run of these tests. Reason: the main task has two contexts and four familiar stimuli, the likeliest objection to the paper.

## Circuit
Version 1 exactly as frozen (`src/circuit.cpp`, `R/frozen.R`; neither file changes). Starts from the 20 trained circuits, seeds 1-20. Nothing is tuned; lengths below are fixed now and there is no pilot, only a check that the script runs, on an untrained circuit with a tuning seed.

## Published design followed
Collins & Frank 2013, [10.1037/a0030852](https://doi.org/10.1037/a0030852) (relevant passages read): learn two rules, then meet a third that overlaps with both; people and their gating network show negative transfer to it. Differences: their contexts are cued, ours are hidden; they use four actions, we have two. Their other condition, a new context that reuses an old rule, cannot be tested here, because a hidden context with an old rule is indistinguishable from the old one.

## Test A: two new stimuli (E, F)
Random input patterns drawn like the original four. E: action 1 in context 1, 0 in context 2; F the reverse. Correct responses to both are always rewarded, so they do not reveal the context by reward alone.
- **A1, taught in one context only:** 4,000 trials; E and F appear only in one context (context 1 for odd seeds, 2 for even), A-D in both. Then 2,000 trials with all plasticity off and all six stimuli in both contexts. Measure: accuracy on E and F in the context where they were never taught. Above 0.5 would mean the circuit applies "everything reverses" as a rule. Below 0.5 means the taught action is carried over.
- **A2, taught in both contexts:** 8,000 trials, all six stimuli in both, from the same trained circuit. Conditions: intact; Hebbian codes frozen; dopamine-gated learning frozen; all plasticity frozen; naive circuit (untrained, same 8,000 trials). *Cross-set inference:* the first E or F shown in a block after only A-D have appeared since the switch, last 40% of blocks. Then 2,000 trials with plasticity off, recorded, for the intact condition. *Cross-set geometry:* a context decoder trained on trials with A-D, tested on trials with E and F, 200-500 ms after stimulus onset, before the choice.

## Test B: a third rule
Correct actions for A-D: 1,1,0,0. It shares two answers with each old rule. Reward for a correct response: only D, so any single outcome separates rule 3 from both old rules. Blocks of 50-70 trials, the three rules in random order without immediate repetition. 24,000 trials (the original training length): intact; metaplasticity counters reset to zero at the start ("reopened"); naive circuit trained on the three rules from scratch. 12,000 trials: Hebbian codes frozen; dopamine-gated learning frozen.

**A trap, noted before running.** With two actions and two opposite rules, any third rule equals the majority answer for every stimulus. A learner with no notion of context would score 1.0 on rule 3 and 2/3 overall. Rule 3 accuracy alone is therefore not evidence of anything. The diagnostic trials are the **conflict items**: stimuli in rules 1 and 2 whose correct answer is the minority answer: C and B under rule 1, that is, whichever items the table in code marks. A learner with fixed answers scores near 0 there. One that quickly relearns each stimulus after a switch scores well late in a block but still near 0 the first time a conflict item appears after a switch, so *inference* on conflict items is the diagnostic measure.

**A seed learns three rules** if steady accuracy is at least 0.80 in each rule and the 95% interval of inference on conflict items lies above 0.5 (last 40% of blocks). The claim "the circuit handles a third rule" needs 15 of 20 seeds.

## Predictions
| Proposal | Prediction | Counts against it |
|---|---|---|
| Abstract geometry | Context decoder trained on old stimuli works on new ones; cross-set inference above 0.5 | Decoder at chance, or decoder works and behaviour does not |
| Meta-RL | With all plasticity frozen, E and F are picked up within a block by activity alone (accuracy after trial 10 above 0.5) | At chance |
| Fast plasticity | Freezing Hebbian codes impairs attaching new stimuli to known contexts, and learning rule 3 | No loss |
| Gating / task sets | Rule 3 gets its own state and the old rules survive | Old rules overwritten |
| Metaplasticity as stabiliser (ours) | Mature codes resist rule 3; reopening plasticity helps rule 3 and costs old rules | No difference |

**My expectation:** A2 succeeds, A1 falls below 0.5, and the third rule mostly fails with mature codes.

## Primary contrasts
Seeds that learned the original task (18 of 20); all 20 shown and also reported. Exact or 100,000-sample sign-flip tests, two-sided, Holm over five:
1. A2 cross-set inference minus 0.5, intact.
2. A2 cross-set context decoding in PFC minus 0.5, intact.
3. A1 accuracy in the untaught context minus 0.5.
4. B inference on conflict items minus 0.5, intact.
5. B inference on conflict items, reopened minus intact. (Changed from steady accuracy before any real run: the script check, on an untrained circuit and the reference learner only, showed that steady accuracy does not separate inference from fast relearning.)
Everything else is descriptive. A learner that treats every stimulus separately is run on the same schedules as a reference, not a circuit.

## Result (28 December 2026)
Full output: `results/newrules_summary.txt`. Primary contrasts, 18 seeds that learned the original task, Holm-corrected:
1. Cross-set inference .717 [.655, .771], p = .0002. **Held.**
2. PFC cross-set context decoding .821 [.771, .869], p < .0001. **Held.**
3. Untaught context .223 [.159, .293], p < .0001. **Held** (taught action carried over).
4. Third rule, conflict inference .682 [.615, .740], p = .0004. **Above 0.5, against my expectation of failure.**
5. Reopened minus intact .021 [-.031, .072], p = .45. **Prediction of a benefit failed.**

**Criterion for a third rule: MISSED**, 12 of 20 seeds (15 needed); naive 4, reopened 9. Freezing Hebbian codes improved cross-set inference by .125, against the fast-plasticity prediction; at 12,000 trials it cost rule 3 .035 and helped conflict items .108. Runs at 12,000 trials are not compared with the criterion reached at 24,000.
