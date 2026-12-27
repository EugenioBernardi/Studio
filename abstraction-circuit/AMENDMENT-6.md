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
