# Language in the brain

An interactive, literature-checked teaching model of the language network. Open `dist/index.html` in a browser; it is one self-contained file and only requests two fonts from Google Fonts.

| Path | Content |
|---|---|
| `src/model.js` | Pure functions: anatomy, task timelines, gain propagation, lesion profile, classifier, two simulators |
| `src/ui.js`, `src/page.html` | Rendering, markup, CSS |
| `src/anatomy.json` | Plate outlines, generated once from fsaverage by `scripts/make_anatomy.py` |
| `refs/refs.json` | Every reference, the exact claims taken from it, and how deeply it was checked |
| `tests/` | Calibration against published values, and model tests |
| `scripts/` | Build, Crossref check, screenshots |

```
npm test            # TABLE=1 npm test prints the calibration table
npm run build       # writes dist/index.html
npm run refs        # checks every DOI against Crossref (needs api.crossref.org)
npm run shot        # needs Playwright
```

To change a sentence of evidence, edit `refs/refs.json`; the page has no second copy. `npm test` fails if a card cites a claim that does not exist or if a reference is never used.

## What the model is and is not

- Stage latencies are inputs taken from papers. The calibration rows for them check the implementation, not a prediction.
- Lesion weights, route efficiencies, bump shapes and the cut-offs for apraxia of speech and alexia are hand-set for teaching. They are not fitted to patients.
- In the adaptation lab, the control and cerebellar presets are fitted to three values with three parameters. The six Kearney 2020 datasets test the implementation with published parameters.
- In the rhythm lab, the time constant is 47 ms instead of the printed 60 ms, because the paper does not state its sigmoid and 60 ms with a logistic function peaks at 3.5 Hz.
