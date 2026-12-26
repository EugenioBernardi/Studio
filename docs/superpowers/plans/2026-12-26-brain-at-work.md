# The brain at work: implementation plan

> Executed natively in the session that wrote it (superpowers:executing-plans).

**Goal:** a page where eight circuit models run on one lesionable 3D brain.
**Architecture:** pure model modules return a recording; a worker runs them; the page draws a recording at time t.
**Tech stack:** Node 22 (built-in tests), three.js r147 (from the Jülich atlas), esbuild-free Node build, R with ggplot2.
**Spec:** `docs/superpowers/specs/2026-12-26-brain-at-work-design.md`

## Global constraints
- Runs from `dist/index.html` with no server and no network. All randomness seeded.
- Copied models stay byte-identical to their source branch.
- `Recording = { dur, fps, n, act: {node: Float32Array}, phases: [{t, title, text}], view: {...}, plot: {series, unit}, metrics: {...}, outcome: string }`; `act` in 0..1.
- `run(brain, options) -> Recording`, with `brain = { lesions: {node: 0..1}, dopamine: 0..1.5 }`, 1 = healthy.

## Review focus
1. Every structure lesioned in every task: no NaN, no hang, activity stays in 0..1.
2. Changing the brain while a run is being computed: only the newest result is shown.
3. A structure with no part in the running task: says so, still lesionable for others.
4. No WebGL, or a slow phone: panel and scene still work.
5. Scrubbing backwards and drawing the same moment twice gives the same picture.

## Tasks
- [ ] 1. `src/nodes.js` (structures and their atlas areas), `build/pack-brain.mjs` (meshes, tract sample). Test: every node resolves to at least one mesh or surface area.
- [ ] 2. `models/`: sequence, reach, relay, place, threat, rule, vision, meaning. `test/models.test.js`: a known result intact and lesioned for each, plus review focus 1.
- [ ] 3. `src/brain3d.js`, `src/scenes.js`, `src/plot.js`, `src/app.js`, `src/page.html`, `build.mjs`. Test: `test/browser.mjs` at 400, 720, 1280 px and review focus 2 to 5.
- [ ] 4. `src/tasks.js`: Marr's levels, structures, limits, clinical claims, references. PubMed check. Test: `test/content.test.js`.
- [ ] 5. `companions/*.Rmd`, `test/crosscheck.mjs`.
- [ ] 6. README, whole-branch review, commit, push, publish privately.
