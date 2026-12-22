# Jülich brain atlas

Interactive atlas of the human brain on **Julich-Brain v3.1** (227 cytoarchitectonic structures per hemisphere, MNI152 2009c).
Open `site/index.html` in a browser. It needs no server and no network.

- 3D cortex (folded or inflated) and nuclei, linked to MRI slices with area borders or probability maps
- MNI coordinate lookup with the probability of every area at that point
- Colour by functional system, functional connectivity, streamline counts or receptor density
- One page per area: anatomy, connections, physiology, pathology, clinical signs, stimulation and references
- Localisation from syndromes, disease stages and stimulation targets
- `Sources and limits` tab: provenance, gaps, and a CSV copy of all areas (volumes, centres, peaks) for R

## What is measured and what is written

Maps, volumes, probabilities, connectivity, receptor and cell densities come from the published datasets.
Anatomical, physiological, pathological and clinical text (`site/content.js`) was drafted by an AI model and has
**not been reviewed by a clinician**. It is for study and research, not for clinical decisions.

## Rebuild

    python build/fetch.py raw fs6        # download from EBRAINS
    python build/pack.py raw fs6 site/data
    python build/refs.py                 # resolve cited PubMed IDs into site/refs.js

Python packages: siibra 1.0.1a28, nibabel, nilearn, numpy, pandas, scipy, scikit-image, requests.

## Licence of the data

Julich-Brain v3.1, DOI [10.25493/KNSN-XB4](https://doi.org/10.25493/KNSN-XB4), CC BY-NC-SA 4.0: non-commercial use, attribution, share alike.
The other datasets are credited in the `Sources and limits` tab. three.js is MIT (`site/vendor/LICENSE`).
