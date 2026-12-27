# Why do 14 of 20 seeds stall below 0.80?

Exploratory, on the used seeds 21-40. Nothing here can confirm anything; it can only choose what to fix. Written before running.

## Already visible in the confirmation data (so not predictions)
- Turning the NMDA-like current off at test raised accuracy in several weak seeds (22, 24, 27, 31) and lowered it in others (23).
- Turning all plasticity off did not rescue weak seeds, which speaks against ongoing learning as the main cause.

## Every settled error (trial > 10 in its block) gets one cause
| Cause | Definition | If this dominates |
|---|---|---|
| Lapse | The circuit favoured the right action but the random choice went the other way | Choice noise sets the ceiling: not a memory problem |
| Hippocampus wrong | Favoured the wrong action; context decoded wrongly from hippocampus before the stimulus | The hippocampal context code is the weak link |
| PFC wrong | Favoured the wrong action; hippocampus right, PFC wrong | Transfer to, or holding in, PFC is the weak link |
| Readout | Favoured the wrong action; both right | The striatum does not use a context that is there |

Decoders are trained on half the blocks and tested on the other half. The leading cause is the one whose rate differs most between seeds that failed and passed.
**Sticking:** if PFC gets stuck, wrong-context trials come in runs, and the NMDA-like current off shortens them.
