# Rule-based labels. They index what a title or caption SAYS; they are not diagnoses.

STAINS <- c(
  "H&E" = "H\\s?&\\s?E\\b|\\bHE\\b", "LFB-PAS" = "LFB", "Bielschowsky" = "Biels",
  "Gallyas" = "Gallyas", "Bodian" = "Bodian", "Thioflavin S" = "thioflavin|\\bThio-?S\\b", "Congo red" = "congo",
  "Tau (PHF-1)" = "PHF-?\\s?1|\\bPHF\\b", "Tau (AT8)" = "\\bAT-?8\\b", "Tau 3R" = "\\bRD3\\b|\\b3R\\b", "Tau 4R" = "\\bRD4\\b|\\b4R\\b",
  "Tau (antibody unspecified)" = "\\bp?-?tau\\b",
  "Amyloid-beta" = "10D5|\\bA-?beta\\b|\\bA\u03b2|beta[- ]amyloid|amyloid[- ]beta|\\bBAP\\b|\\bBAmyloid",
  "Alpha-synuclein" = "synuclein|\\bpSYN|(?<![\\w-])a[- ]?syn(uclein)?\\b|LB509", "TDP-43" = "TDP-?\\s?43", "FUS" = "\\bFUS\\b",
  "Ubiquitin" = "ubiq", "p62" = "\\bp62\\b", "Prion protein" = "\\bPrP|\\b3F4 (IHC|antibody|immuno)|prion protein",
  "Huntingtin / polyQ" = "huntingtin|polyglutamine|\\b1C2 (IHC|antibody|immuno)", "Alpha-internexin" = "internexin",
  "Neurofilament" = "neurofilament|\\bNF\\b|SMI-?31", "GFAP" = "GFAP", "Synaptophysin" = "synaptophysin|(?<![-\\w])SYN IHC",
  "Microglia/macrophage" = "\\bIba-?1\\b|CD68|HLA-?DR|\\bCD163\\b", "NeuN" = "NeuN", "Iron" = "prussian|\\biron stain|perls",
  "PAS" = "(?<!LFB-)(?<!LFB/)\\bPAS\\b", "Calbindin" = "calbindin", "Tyrosine hydroxylase" = "tyrosine hydroxylase",
  "Aquaporin-4" = "\\bAQP-?4\\b|aquaporin", "Viral antigen" = "\\b(HSV|CMV|SV-?40|JCV?|VZV|p24|adenovirus|WNV)[- ]?(1|2|I{1,2}|virus)? (IHC|immuno|ISH|antigen)",
  "Lymphocytes" = "\\bCD(3|4|8|20|45)\\b", "Trichrome" = "trichrome", "Toluidine blue" = "toluidine|plastic section",
  "Electron microscopy" = "\\bEM\\b|electron micro|ultrastruct", "MRI/CT" = "\\bMRI\\b|\\bCT scan\\b|\\bFLAIR\\b",
  "Nissl" = "nissl stain|cresyl", "Golgi / Cajal metal" = "golgi (stain|prep|impreg|silver)|gold sublimate|\\bAuCl\\b", "Gross" = "\\bgross\\b"
)

REGIONS <- c(
  "Substantia nigra" = "substantia nigra|\\bSNc?\\b|\\bnigra", "Locus coeruleus" = "locus c(o)?eruleus|\\bLC\\b",
  "Red nucleus" = "red nucle", "Tectum" = "tectum|tectal|colliculus|colliculi", "Periaqueductal gray" = "\\bPAG\\b|periaqueductal",
  "Oculomotor nucleus" = "oculomotor|\\bCN ?III\\b", "Midbrain" = "midbrain|mesenceph|cerebral peduncle",
  "Subthalamic nucleus" = "subthal|\\bSTN\\b", "Globus pallidus" = "globus pallid|pallidum|\\bGPi?e?\\b",
  "Striatum" = "striatum|striatal|caudate|putamen", "Nucleus basalis" = "nucleus basalis|\\bNBM\\b|meynert",
  "Thalamus" = "(?<!sub)(?<!hypo)thalam", "Hypothalamus" = "hypothalam|mamm?ill?ary bod",
  "Hippocampus" = "hippocamp|dentate gyrus|dentate fascia|\\bCA[1-4]\\b|subiculum", "Entorhinal cortex" = "entorhinal|transentorhinal",
  "Amygdala" = "amygdal", "Motor cortex" = "precentral|motor cortex|betz", "Frontal cortex" = "frontal (?!white)|\\bSFG\\b|\\bMFG\\b",
  "Temporal cortex" = "temporal (?!horn)|\\bSTG\\b", "Parietal cortex" = "parietal", "Occipital cortex" = "occipital|calcarine|striate cortex|gennari",
  "Cingulate" = "cingul", "Insula" = "insula", "White matter" = "white matter|corpus callosum",
  "Dentate nucleus" = "dentate nucle", "Cerebellum" = "cerebell|purkinje|vermis",
  "Pons" = "\\bpons\\b|pontine", "Inferior olive" = "inferior oliv|\\bION\\b|olivary", "Medulla" = "medulla|medullary pyramid|hypoglossal|\\bDMV\\b",
  "Spinal cord" = "spinal cord|anterior horn|corticospinal|\\bclarke|\\bIML\\b"
)

LESIONS <- c(
  "Neurofibrillary tangle" = "tangle|\\bNFTs?\\b", "Globose tangle" = "globose", "Pretangle" = "pre-?tangle",
  "Neuropil threads" = "threads?\\b", "Tufted astrocyte" = "tufted|tuft-shaped", "Astrocytic plaque" = "astrocytic plaque",
  "Thorn-shaped astrocyte" = "thorn", "Coiled body" = "coiled bod", "Globular glial inclusion" = "globular (glial|astro|oligo)|\\bGGIs?\\b|\\bGOIs?\\b|\\bGAIs?\\b",
  "Argyrophilic grain" = "(?<!pi )\\bgrains\\b|argyrophilic grain", "Pick body" = "pick bod", "Pick cell / ballooned neuron" = "balloon|pick cell|achromatic neuron|swollen neuron",
  "Neuritic plaque" = "neuritic plaque", "Diffuse plaque" = "diffuse (amyloid )?plaque", "Amyloid plaque" = "(senile|amyloid|cored|cotton[- ]wool) plaque",
  "Amyloid angiopathy" = "amyloid angiopathy|\\bCAA\\b|congophilic", "Granulovacuolar degeneration" = "granulovacuol|\\bGVD\\b", "Hirano body" = "hirano",
  "Lewy body" = "lewy bod(y|ies)(?!-? ?like)", "Lewy neurite" = "lewy neurit", "Glial cytoplasmic inclusion" = "\\bGCIs?\\b|glial cytoplasmic inclusion|papp-lantos",
  "Bunina body" = "bunina", "Skein-like inclusion" = "skein", "Axonal spheroid" = "spheroid|axonal swelling", "Grumose degeneration" = "grumose",
  "Marinesco body" = "marinesco", "Spongiform change" = "spongiform|spongiosis", "Kuru plaque" = "kuru",
  "Demyelination" = "demyelinat", "Remyelination" = "remyelinat|shadow plaque", "Viral inclusion" = "(viral|intranuclear|cowdry|owl).{0,20}inclusion|negri", "Multinucleated giant cell" = "multinucleate|giant cells?\\b", "Perivascular cuffing" = "perivascular (cuff|lymph|inflam|infiltr)", "Corpora amylacea" = "corpora amylacea|polyglucosan",
  "Neuronal loss" = "neuron(al)? (loss|depletion|dropout)|loss of (pigmented )?neurons", "Gliosis" = "gliosis|astrocytosis",
  "Central chromatolysis" = "(?<!no )chromatoly(?!sis was not)", "Hypoxic-ischaemic neuron" = "red neuron|hypoxic neuron|eosinophilic neuron|ischemic neuron|hypoxic[- ]ischemic (change|neuron)",
  "Neuronophagia" = "neuronophag", "Rosenthal fibre" = "rosenthal", "Alzheimer type II astrocyte" = "type (II|2) (astro|glio)", "Gemistocyte" = "gemistocyt",
  "Dark neuron (artefact)" = "dark (cell|neuron)", "Microglial reaction" = "microgli(a|al) (nodule|activation|prolif|reaction)|rod cell", "Lipofuscin" = "lipofuscin|lipopigment", "Mineralisation" = "mineraliz|calcifi|ferrugin",
  "Pigment incontinence" = "pigment(ary)? incontinence|extracellular (neuro)?melanin|free pigment", "Neuromelanin" = "neuromelanin"
)

match_labels <- function(x, dict) {
  hits <- vapply(dict, \(p) grepl(p, x, ignore.case = TRUE, perl = TRUE) & !is.na(x), logical(length(x)))
  hits <- matrix(hits, nrow = length(x), dimnames = list(NULL, names(dict)))
  apply(hits, 1, \(h) if (any(h)) paste(colnames(hits)[h], collapse = "; ") else NA_character_)
}

# A figure's own title or its closing "(... IHC)" says how THAT image was stained. The body of a
# caption may name stains used elsewhere, so it is never used for the stain label.
classify_stain <- function(title, caption) {
  last_paren <- stringr::str_match(caption, "\\(([^()]*)\\)\\W*$")[, 2]
  out <- dplyr::coalesce(match_labels(last_paren, STAINS), match_labels(title, STAINS))
  # Drop the generic tau label when the antibody is named.
  ifelse(grepl("Tau \\((PHF|AT8)|Tau [34]R", out), sub("(; )?Tau \\(antibody unspecified\\)", "", out), out)
}

# Captions often end "---- Not shown: ..." about other sections. That text must not label this image.
shown_part <- function(caption) sub("(-{2,}\\s*)?Not shown:.*$", "", caption)

classify_region <- function(title, caption) dplyr::coalesce(match_labels(title, REGIONS), match_labels(shown_part(caption), REGIONS))

# Mentions, including "no Lewy bodies": a search aid, not a finding.
classify_lesion <- function(caption) match_labels(shown_part(caption), LESIONS)
