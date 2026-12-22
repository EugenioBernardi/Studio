# Jülich brain atlas

Interactive atlas of the human brain on **Julich-Brain v3.1** (227 cytoarchitectonic structures per hemisphere, MNI152 2009c), with its gaps filled from seven other open atlases.
Open `site/index.html` in a browser. It needs no server and no network.

- 3D cortex (folded or inflated) and nuclei, linked to MRI slices with area borders or probability maps
- MNI coordinate lookup with the probability of every area at that point
- Colour by functional system, functional connectivity, streamline counts or receptor density
- One page per area: anatomy, connections, physiology, pathology, clinical signs, stimulation and references
- Localisation from syndromes, disease stages and stimulation targets
- `Sources and limits` tab: provenance, gaps, and a CSV copy of all areas (volumes, centres, peaks) for R

## What fills the gaps

Julich-Brain labels are never overwritten: other atlases only fill empty voxels and its gap maps. Every borrowed structure is tagged, and the `Fill gaps` switch hides them all.

| Atlas | Used for | Licence |
|---|---|---|
| CIT168 | caudate, putamen, GPe, GPi, habenula | CC BY 4.0 |
| Neudorfer 2020 | hypothalamic nuclei, mammillary body, mammillothalamic tract | CC BY 4.0 |
| Harvard AAN v2 | brainstem arousal nuclei, VTA | CC0 |
| MASSP 2.0 | colliculi, claustrum, internal capsule, fornix | CC BY 4.0 |
| SUIT | cerebellar lobules and vermis | CC BY |
| Harvard-Oxford subcortical | midbrain, pons, medulla (cut by two planes defined in `pack_ext.py`) | CC BY-SA 4.0 |
| Harvard-Oxford cortical | gyral regions inside the gap maps | CC BY-SA 4.0 |

SUIT, AAN and Harvard-Oxford are warped from the FSL template with the TemplateFlow transform.
The subthalamic nucleus and red nucleus of Julich-Brain lie 2-3 mm and 3-5 mm away from their position in three MRI atlases; the pages of these nuclei list the coordinates.
Not covered: cranial nerve nuclei, inferior olive, most pontine and medullary nuclei, vermis I-V, most white matter. Added structures have no connectivity, receptor or cell density data.

## What is measured and what is written

Maps, volumes, probabilities, connectivity, receptor and cell densities come from the published datasets.
Anatomical, physiological, pathological and clinical text (`site/content.js`, `site/content_ext.js`) was drafted by an AI model and has
**not been reviewed by a clinician**. It is for study and research, not for clinical decisions.

## Rebuild

    python build/fetch.py raw fs6        # download from EBRAINS
    python build/pack.py raw fs6 site/data
    python build/fetch_ext.py ext        # download the other atlases
    python build/pack_ext.py raw ext site/data
    python build/refs.py                 # resolve cited PubMed IDs into site/refs.js

Python packages: siibra 1.0.1a28, nibabel, nilearn, numpy, pandas, scipy, scikit-image, requests, SimpleITK.

## Licence of the data

The added atlases are stored in separate files (`site/data/ext_*.js`) and keep the licences listed above.

Julich-Brain v3.1, DOI [10.25493/KNSN-XB4](https://doi.org/10.25493/KNSN-XB4), CC BY-NC-SA 4.0: non-commercial use, attribution, share alike.
The other datasets are credited in the `Sources and limits` tab. three.js is MIT (`site/vendor/LICENSE`).
