# Amendment 6: emotional tagging and diffuse neuromodulation

Suggested by the user, 27 December 2026. Written before any run. Added to version 2 with all fixes on (ABC).

## Biology
- The amygdala strengthens consolidation of arousing experiences elsewhere, including hippocampus (McGaugh 2004, 10.1146/annurev.neuro.27.070203.144157).
- Amygdala activity follows surprise regardless of sign, beside dopamine's signed error (Roesch 2012, 10.1111/j.1460-9568.2011.07986.x).
- Noradrenaline may signal unexpected change (Yu & Dayan 2005, 10.1016/j.neuron.2005.04.026) and reset networks (Bouret & Sara 2005, 10.1016/j.tins.2005.09.002).
None of these was read in full for this amendment.

## Mechanism
One diffuse scalar, arousal: the size of the outcome prediction error relative to its own recent average. It jumps at the outcome and decays with a 1 s time constant.
It knows nothing about context, stimulus or correct action. Its average is near 1, so it redistributes learning in time and does not simply add more of it.

| Switch | Arousal acts on |
|---|---|
| `amy_h` | Hippocampal plasticity: tags surprising moments |
| `amy_s` | Striatal, gate and critic plasticity |
| `ne_reset` | PFC: surprise weakens the NMDA memory current for about a second, so an outdated context can be dropped |

## Predictions
- **Hippocampal tagging** sharpens the context code and raises inference.
- **PFC reset** helps most on the first new stimulus after a switch.
- **Striatal tagging may do harm.** The largest surprises follow a context switch, when the stored mappings are still right and only the context is wrong. Learning strongly at that moment overwrites good mappings. If so, "emotion sharpens learning" depends on where the signal lands.

## Control
Yoked arousal: the same values, drawn at random from recent trials. If the yoked version does as well, timing is irrelevant and the emotional-tagging account fails.
A mechanism is kept as a finding only if it beats both the circuit without it and its yoked control. Configurations 10-13: each switch alone, then all three.

## Addition: valence (27 December 2026)
Raised by the user: amygdala tagging is usually linked to negative value. **Written before any result of the first set was looked at.**

- For: the classic evidence is aversive learning (LeDoux 2000, 10.1146/annurev.neuro.23.1.155).
- Against a purely negative account: monkey amygdala has separate cells for positive and negative value (Paton 2006, 10.1038/nature04490); review in Janak & Tye 2015 (10.1038/nature14188). Not read in full for this addition.

New versions: arousal driven only by outcomes **worse** than expected (`_neg`: hippocampus, PFC reset, all targets) and, for contrast, only **better** (`amyAll_pos`). Configurations 14-17. Each is scaled by its own recent average, and each has a yoked control.

Predictions:
- Negative beats unsigned and positive for the **PFC reset**, because after training a worse-than-expected outcome is the evidence of a switch. The gain should be largest on the first new stimulus.
- Early in training most negative outcomes are plain mistakes, so a negative-only signal may slow learning at first.
- If positive does as well as negative, valence does not matter here; surprise does.

This arousal has no unit for pain or threat: "negative" means a missed reward or a time-out, a mild form.

Scaling check (one seed, trials 1,000-3,000): mean arousal 0.99-1.00 negative, 0.99-1.02 unsigned, 0.90 positive (rare large values capped at 4). The positive version therefore gets about 10% less total modulation; its yoked control shares this. All versions start low for the first 500 trials.

## Correction: arousal must not gate the critic (27 December 2026, after seeing results)
In every version with a striatal target (`amyS`, `amyAll`, `amyAll_neg`, `amyAll_pos` and their controls) arousal also scaled learning of the critic, which estimates value. With one-sided arousal the critic learns from only one sign of error and runs away. Checked in seed 101: with the negative-only version the mean dopamine signal after errors reached +2.8, and with the positive-only version it fell to -29 after rewarded trials. Dopamine then teaches the wrong action. **These runs say nothing about emotion or valence**, and the unsigned striatal result (including "surprise-timed is worse than random") is not interpretable either, since it carries the same confound.

Rerun: arousal scales striatal action learning and gate learning, but not the critic (`amy_critic=0`). Configurations 18-19: `amyA` (unsigned), `amyA_neg` (negative only), each with a yoked control.
Predictions, written before these runs: the original one stands, that surprise-timed action learning harms stored mappings (timed below yoked and below ABC). If timed is at least equal to yoked, the overwriting account is wrong and the earlier harm came from the critic.

### Result of the rerun
Unsigned: surprise-timed 0.588 / 0.507 (steady / inference), random timing 0.661 / 0.621, no tagging 0.742 / 0.708. Timed is below random timing in 4 of 4 seeds, so the overwriting prediction holds without the critic confound, on tuning seeds. Negative only: 0.551 / 0.502 against 0.545 / 0.467 for random timing: both poor, no clear effect of timing.
