# Jülich brain atlas

Interactive atlas of the human brain on **Julich-Brain v3.1** (227 cytoarchitectonic structures per hemisphere, MNI152 2009c), with its gaps filled from nine other open atlases and an atlas of 87 white matter tracts.
Open `site/index.html` in a browser. It needs no server and no network.

- 3D cortex and nuclei, linked to MRI slices with area borders; subdivisions show their probability map
- Drag the 3D brain to turn it, or to move it with `Move`, right-drag or two fingers; a view button centres it again
- Hide any number of structures, per side: click them in 3D with `Hide` on, or use the L and R switches in `Structures`; `Show only`, `Undo` and `Show all`
- Structures sit in a category tree (`site/ontology.js`), by anatomy and by clinical system; double-click a category to see only its structures
- Any slice (axial, coronal, sagittal) over the whole screen: button or double-click, then arrows, wheel, slider and zoom; drag to move the picture, click to place the crosshair
- MNI coordinate lookup with the probability of every area and tract at that point, and its name in six other whole atlases
- `Slice atlas`: replace the combined map on the slices with one complete atlas for comparison
- Tracts: streamlines in 3D, probability on slices, areas where they end, and clinical text
- Colour by functional system, functional connectivity, streamline counts or receptor density
- One page per area: anatomy, connections, physiology, pathology, clinical signs, stimulation and references
- Localisation from syndromes, disease stages and stimulation targets
- `Sources and limits` tab: provenance, gaps, and CSV copies of all areas (volumes, centres, peaks) and tracts (end areas) for R

## What fills the gaps

Julich-Brain labels are never overwritten: other atlases only fill empty voxels and its gap maps. Every borrowed structure is tagged.

| Atlas | Used for | Licence |
|---|---|---|
| CIT168 | caudate, putamen, GPe, GPi, habenula | CC BY 4.0 |
| Neudorfer 2020 | hypothalamic nuclei, mammillary body, mammillothalamic tract | CC BY 4.0 |
| Harvard AAN v2 | brainstem arousal nuclei, VTA | CC0 |
| MASSP 2.0 | colliculi, claustrum, internal capsule, fornix | CC BY 4.0 |
| SUIT | cerebellar lobules and vermis | CC BY |
| NextBrain (Casamitjana 2025) | cranial nerve and sensory nuclei, olive, reticular formation, brainstem tracts, commissures, optic pathway | CC0 |
| Allen Human Reference Atlas v2 | vermis I-V, reticulotegmental and lateral reticular nuclei | CC BY 4.0 |
| FreeSurfer brainstem (Iglesias 2015) | remaining midbrain, pons and medulla | FreeSurfer licence |
| Harvard-Oxford cortical | gyral regions inside the gap maps | CC BY-SA 4.0 |

SUIT, AAN, Allen, Buckner, Nettekoven and Harvard-Oxford are warped from the FSL template with the TemplateFlow transform.
NextBrain has one side only and is mirrored; small nuclei are drawn at their mean volume where their probability is highest.
The subthalamic nucleus of Julich-Brain lies 1-2 mm from two other histology atlases and 2-4 mm from four others; the red nucleus 3-5 mm from all of them. The pages of these nuclei list the coordinates.

Not drawn because too small or uncertain: oculomotor, trochlear and Edinger-Westphal nuclei, nucleus ambiguus, mesencephalic trigeminal nucleus, area postrema, respiratory nuclei. Added structures have no connectivity, receptor or cell density data.

## Whole atlases for comparison (`site/data/ly_*.js`)

FreeSurfer hippocampal subfields and amygdala nuclei; Buckner 2011 cerebellar networks (the cerebellar atlas on the FreeSurfer site); Nettekoven 2024 cerebellar functions; Allen basal ganglia (HMBA 2025); Allen reference atlas v2, subcortical; NextBrain.

## Tracts (`site/data/tr*.js`)

HCP-1065 population tract atlas (Yeh 2022, CC BY-SA 4.0): 87 bundles, 61 with a population probability. A sample of streamlines is stored, resampled to 20 points. End areas are the areas within 4 mm of the streamline ends.

## What is measured and what is written

Maps, volumes, probabilities, connectivity, receptor and cell densities come from the published datasets.
Anatomical, physiological, pathological and clinical text (`site/content.js`, `site/content_ext.js`, `site/content_tracts.js`) was drafted by an AI model and has
**not been reviewed by a clinician**. It is for study and research, not for clinical decisions.

## Rebuild

    python build/fetch.py raw fs6        # download from EBRAINS
    python build/pack.py raw fs6 site/data
    python build/fetch_ext.py ext        # download the other atlases
    python build/pack_ext.py raw ext site/data   # about 8 GB of memory, 3 minutes; run one script at a time
    python build/pack_tracts.py ext site/data
    python build/pack_layers.py ext site/data
    python build/refs.py                 # resolve cited PubMed IDs into site/refs.js

Python packages: siibra 1.0.1a28, nibabel, nilearn, numpy, pandas, scipy, scikit-image, requests, SimpleITK.

## Licence of the data

The added atlases are stored in separate files and keep the licences listed above. Files derived from FreeSurfer are modified versions; the licence is in `site/vendor/FREESURFER_LICENSE.txt`.
Tract data were provided in part by the Human Connectome Project, WU-Minn Consortium (1U54MH091657).

Julich-Brain v3.1, DOI [10.25493/KNSN-XB4](https://doi.org/10.25493/KNSN-XB4), CC BY-NC-SA 4.0: non-commercial use, attribution, share alike.
The other datasets are credited in the `Sources and limits` tab. three.js is MIT (`site/vendor/LICENSE`).
