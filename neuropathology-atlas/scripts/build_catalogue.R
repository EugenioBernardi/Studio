# Turns the harvested albums (data/cache/) into data/wustl_images.csv. Run from neuropathology-atlas/.
# Patient histories are left at the source by default, because this repository is public.
# To keep them in a private copy:  KEEP_HISTORIES=yes Rscript scripts/build_catalogue.R
suppressPackageStartupMessages(library(dplyr))
source("R/classify.R")
x <- bind_rows(lapply(list.files("data/cache", full.names = TRUE), readRDS))
stopifnot(!anyNA(x$image_url), !anyDuplicated(x$page_url))

history <- "\\bhistory ?-{2,}|the patient (was|is) an? |\\bthis patient (\\(case [0-9]+\\) )?(developed|suffered|had) |year[- ]old|\\b(his|her) (huntington|\\w+ )?alleles?|[0-9]+ CAG repeats|molecular genetic analysis|(patient|he|she)'?s? (motor problems|symptoms)|clinically diagnosed|ashkenazi|patient was homozygous|this patient is [0-9]+ years|24 hour urine|\\b(young|old|elderly) (man|woman|boy|girl)\\b|\\bthis child|years? of age|[0-9]+ years after|\\b[0-9]+ ?(yo|y/o)\\b|patient is alive|the (patient|decedent) (was|is|has|had)|\\b(she|he) (was|is|has|had|presented|died)\\b|\\bthis (man|woman) (was|is|had)|general autopsy showed|this patient has severe|\\bat age [0-9]+|\\b(his|her) (sister|brother|mother|father|sibling|son|daughter)|\\bafter (his|her) (bleed|stroke)|since (his|her) biopsy|(months|years) later the patient|onset of the patient|course of (his|her) illness|(his|her) wife|after [0-9]+ years,|patient's original presentation|\\b[0-9]+ (days|weeks|months) (before|after) (the )?(surgery|biopsy)|(January|February|March|April|May|June|July|August|September|October|November|December) [0-9]{1,2}\\b"
short_album <- \(a) sub("^[0-9]+ ", "", basename(a))
disease <- \(a) case_when(
  startsWith(a, "NORMAL") ~ "Normal", startsWith(a, "PRION") ~ "Prion disease",
  grepl("/Binswangers|Subcortical Arteriosclerotic", a) ~ "Binswanger disease", grepl("^VASCULAR/(Small Vessel|Infarct - Lacunar)", a) ~ "Small vessel disease",
  grepl("^VASCULAR/Hemorrhage, hyper", a) ~ "Hypertensive haemorrhage",
  startsWith(a, "BASIC") ~ "Basic processes", startsWith(a, "VASCULAR/Hypoxia") ~ "Hypoxia-ischaemia (adult)",
  grepl("Adrenoleukodystrophy", a) ~ "Adrenoleukodystrophy", grepl("^MYELIN.*/Alexander", a) ~ "Alexander disease", grepl("Canavan", a) ~ "Canavan disease",
  grepl("Krabbe", a) ~ "Krabbe disease", grepl("^MYELIN.*/Metachromatic", a) ~ "Metachromatic leukodystrophy", grepl("Neuroaxonal Leukodystrophy", a) ~ "Leukoencephalopathy with spheroids (ALSP)",
  grepl("Pelizaeus", a) ~ "Pelizaeus-Merzbacher disease", grepl("^MYELIN.*/Vanishing", a) ~ "Vanishing white matter disease",
  grepl("Alzheimer Disease/", a) ~ "Alzheimer disease", grepl("Lewy Body", a) ~ "Lewy body disease",
  grepl("Glial Globular", a) ~ "Globular glial tauopathy (GGT)", grepl("NMDA", a) ~ "Anti-NMDA receptor encephalitis",
  grepl("Viruses/HIV", a) ~ "HIV", grepl("Viruses/PML", a) ~ "PML (JC virus)", grepl("Viruses/CMV", a) ~ "Cytomegalovirus", grepl("Herpes Simplex", a) ~ "Herpes simplex encephalitis",
  grepl("^MYELIN.*(NMO|Neuromyelitis)", a) ~ "Neuromyelitis optica", grepl("^MYELIN.*(MOG)", a) ~ "MOG antibody disease",
  grepl("^MYELIN.*Multiple Sclerosis|^MYELIN.*/MS", a) ~ "Multiple sclerosis", .default = short_album(a))

out <- x |>
  mutate(
    image_id = paste0("WU-", substr(vapply(page_url, rlang::hash, ""), 1, 8)),
    disease = disease(album),
    stain = classify_stain(title, caption), region = classify_region(title, caption),
    lesion_mentioned = classify_lesion(caption),
    caption = if (identical(Sys.getenv("KEEP_HISTORIES"), "yes")) caption else
      if_else(!is.na(caption) & grepl(history, caption, ignore.case = TRUE), "[Contains a clinical history: read it at the source.]", caption),
    title = gsub(" ?(in )?\\b[0-9]+ ?yo\\b", "", title),
    source = "WashU atlas", credit = "Image courtesy of Robert Schmidt",
    licence = "All rights reserved; reuse invited with acknowledgement") |>
  select(image_id, disease, album, title, caption, stain, region, lesion_mentioned, page_url, image_url, source, credit, licence) |>
  arrange(album, title)
stopifnot(!anyDuplicated(out$image_id))
readr::write_csv(out, "data/wustl_images.csv", na = "")
cat(nrow(out), "images;", sum(is.na(out$caption)), "uncaptioned;", sum(grepl("^\\[Contains", out$caption)), "histories left at source\n")
cat(sprintf("labelled: stain %.0f%%, region %.0f%%, lesion %.0f%%\n", 100*mean(!is.na(out$stain)), 100*mean(!is.na(out$region)), 100*mean(!is.na(out$lesion_mentioned))))
