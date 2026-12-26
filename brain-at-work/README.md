# The brain at work

Eight tasks, one brain. Pick a task and watch each structure do its part of the computation:
the structures glow with the model's live activity and signals travel along the connections
between them. Click a structure to lesion it, or move dopamine, and the behaviour changes —
because the equations changed, not because a different animation was selected.

| Task | Circuit | What the model is |
|---|---|---|
| Release a sequence | basal ganglia, supplementary motor area, motor thalamus | the repository's basal ganglia simulator, plus a sequencing layer |
| Correct a reach, and adapt | cerebellum, pons, olive, motor thalamus, parietal cortex | a Smith predictor with Marr–Albus learning |
| Relay a touch, and feel it | ventral posterior and reticular nuclei, S1, S2, parietal and prefrontal cortex | a bistable global workspace |
| Map a place, then replay it | entorhinal cortex, dentate gyrus, CA3, CA1 | grid code, pattern separation, compressed replay |
| Learn a threat, then learn safety | amygdalar nuclei, prefrontal cortex, hippocampus, periaqueductal grey | the repository's amygdala simulator |
| Hold a rule, and decide | prefrontal cortex, mediodorsal thalamus, cingulate cortex, MT, V4 | Wong & Wang (2006) with its published constants |
| Recognise a moving object | retina, LGN, V1, V2, V4, lateral occipital complex, MT | the repository's visual pipeline |
| Know what it means | anterior temporal hub and its four spokes | hub-and-spokes, trained by backpropagation |

Nothing on the page is scripted. Each task is a simulation that runs when you open it, and a run is
a pure function of the task and the state of the brain — which is also why any moment can be drawn
again exactly, and why the page could be filmed.

## What it is made of

- `src/` — the page: `brain3d.js` draws the brain, `app.js` runs it, `plot.js` draws the figures,
  `content.js` holds every word of the task texts and the references.
- `models/` — the eight circuit models, and the three simulators from elsewhere in this repository,
  copied in unchanged.
- `data/brain.json` — 314 structure meshes and 17 tracts, packed from the interactive atlas.
- `companions/` — one R Markdown per task; see `companions/README.md`.
- `build.mjs` — assembles `site/` from all of the above. `site/` is not committed.

```bash
node build.mjs        # build site/
npm test              # 16 model and content tests
node test/browser.mjs # three widths, eight tasks, lesions, repeatability
node test/crosscheck.mjs   # the R companions against the models (needs Rscript)
```

## Films

```bash
node build/film.mjs                  # the sequence film, to out/
node build/film.mjs --task reach     # or reach, or threat
```

The page itself is the renderer: the script hides the interface, steps time frame by frame, and photographs the
result, so a film can only show what the page shows. Each film runs a task on a healthy brain, takes one structure
away, and runs it again, with the structure activity bars and the same captions the page uses. 1920x1080, 30 frames a
second, h264. Needs `site/` built and ffmpeg. A new film is a new entry in the `FILMS` table at the top of the script.

## Honesty

The geometry is real; the activity on it is simulated and has not been measured in anyone. The page
says so on its face. Each model is tested against a published result, every clinical claim is
graded established, plausible or speculative, each task names at least three things its model
cannot do, and all 35 references were looked up in PubMed — 32 carry the PMID of the record found,
and the three PubMed does not index are marked as such.

## Credits and licences

Shapes come from the **Jülich-Brain** cytoarchitectonic maps (v3.1), **CC BY-NC-SA 4.0,
non-commercial use only**, with gaps filled from the Harvard–Oxford, AAL3, Brainnetome, CIT168 and
FreeSurfer brainstem atlases, and streamlines from the **HCP-1065** tract atlas. `vendor/` holds
three.js and its OrbitControls under the MIT licence; see `vendor/LICENSE`.
