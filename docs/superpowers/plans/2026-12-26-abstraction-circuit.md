# Abstraction circuit: task plan
Spec: `abstraction-circuit/PREREGISTRATION.md`. Executed inline.

- [ ] 1. `src/circuit.cpp`: `circuit_init(P, seed)`, `circuit_run(state, P, flags, n, seed)`. Tests: Dale signs, sparsity,
      determinism, frozen weights stay frozen, and **activity is identical with and without a switch until the
      first outcome after it** (no context leak).
- [ ] 2. `R/task_measures.R`: behaviour, CCGP, decoding, shattering, nulls. Tests on synthetic geometries and agents.
- [ ] 3. `R/references.R`: per-stimulus learner, ideal observer, backprop RNN (labelled).
- [ ] 4. Tuning on seeds 101+, max 30 configurations, log each; freeze.
- [ ] 5. Seeds 1-20: main run, learning-time and test-time lesions, controls, noise, sensitivity, full reversal.
- [ ] 6. Stage 2 only if the criterion is met.
- [ ] 7. Verify all citations; `.Rmd`, HTML, diagram, plain statement of results.
