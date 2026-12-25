# Finds and reads open-access papers. Europe PMC serves the PubMed records together with their licence.
epmc <- "https://www.ebi.ac.uk/europepmc/webservices/rest/"
topics <- c(
  alzheimer = '"Alzheimer" OR "amyloid angiopathy" OR "primary age-related tauopathy"',
  tauopathy = '"progressive supranuclear palsy" OR "corticobasal" OR "Pick disease" OR "Pick\'s disease" OR "globular glial" OR "argyrophilic grain" OR "chronic traumatic encephalopathy" OR tauopathy OR tauopathies OR "tau astrogliopathy"',
  synuclein = '"Lewy" OR "multiple system atrophy" OR "Parkinson" OR synucleinopathy OR synucleinopathies',
  tdp43 = '"TDP-43" OR "amyotrophic lateral sclerosis" OR "frontotemporal lobar" OR "limbic-predominant" OR "hippocampal sclerosis"',
  fus_hd_prion = '"Huntington" OR "Huntington\'s" OR prion OR "Creutzfeldt" OR "FTLD-FUS"',
  cerebellum = '"spinocerebellar ataxia" OR "Friedreich" OR "CANVAS" OR "RFC1" OR "cerebellar degeneration" OR ataxia',
  vessels = '"small vessel disease" OR arteriolosclerosis OR CADASIL OR CARASIL OR "vascular dementia" OR "vascular cognitive impairment" OR microinfarcts OR "cerebral microbleeds"',
  rare = '"intranuclear inclusion disease" OR "brain iron accumulation" OR polyglucosan OR "Wilson disease"',
  autoimmune = '"autoimmune encephalitis" OR "limbic encephalitis" OR "NMDA receptor encephalitis" OR "NMDAR encephalitis" OR LGI1 OR CASPR2 OR IgLON5 OR "Rasmussen encephalitis" OR paraneoplastic OR "GFAP astrocytopathy"',
  infection_myelin = '"viral encephalitis" OR "herpes simplex encephalitis" OR "progressive multifocal leukoencephalopathy" OR "HIV encephalitis" OR "neuromyelitis optica" OR NMOSD OR MOGAD OR "myelin oligodendrocyte glycoprotein" OR "multiple sclerosis" OR "acute disseminated encephalomyelitis"',
  leukodystrophy = 'leukodystrophy OR leukodystrophies OR "CSF1R" OR ALSP OR "Alexander disease" OR "vanishing white matter" OR "Krabbe disease"',
  anatomy = 'cytoarchitecture OR cytoarchitectonic OR "human cortex" OR "human hippocampus" OR "human brainstem" OR "human cerebellum"')

paper_query <- function(topic, from, to) sprintf(paste(
  'TITLE_ABS:(%s) AND TITLE_ABS:(neuropathology OR neuropathological OR neuropathologic OR autopsy OR postmortem OR "post-mortem" OR "cryo-EM" OR histology OR histopathology OR immunohistochemistry OR "brain bank" OR "Lewy pathology" OR "tau pathology" OR "TDP-43 pathology")',
  'AND TITLE_ABS:(human OR patient OR patients OR cases OR brains OR donors)',
  'AND SRC:MED AND OPEN_ACCESS:Y AND LICENSE:("cc by" OR "cc0") AND FIRST_PDATE:[%s TO %s]'), topic, from, to)

# One row per paper. "cc by-nc" also matches the licence query, so the licence is checked again here.
parse_papers <- function(json, topic) {
  r <- json$resultList$result
  s <- function(x) if (is.null(x)) NA_character_ else as.character(x)
  d <- do.call(rbind, lapply(r, \(p) data.frame(pmcid = s(p$pmcid), pmid = s(p$pmid), doi = s(p$doi),
    date = s(p$firstPublicationDate), title = gsub("<[^>]+>|&lt;.*?&gt;", "", s(p$title)),
    journal = s(p$journalInfo$journal$title), licence = tolower(s(p$license)), topic = topic,
    type = paste(unlist(p$pubTypeList$pubType), collapse = "; "))))
  if (is.null(d)) return(NULL)
  d[!is.na(d$pmcid) & d$licence %in% c("cc by", "cc0") & !grepl("retract|erratum|correction", d$type, ignore.case = TRUE), ]
}
search_papers <- function(from, to) {
  all <- parallel::mclapply(names(topics), mc.cores = 4, FUN = function(k) {
    page <- "*"; out <- NULL
    repeat {
      j <- httr2::request(paste0(epmc, "search")) |>
        httr2::req_url_query(query = paper_query(topics[[k]], from, to), format = "json", resultType = "core", pageSize = 100, cursorMark = page) |>
        httr2::req_retry(max_tries = 4) |> httr2::req_timeout(60) |> httr2::req_perform() |> httr2::resp_body_json()
      out <- rbind(out, parse_papers(j, k))
      if (is.null(j$nextCursorMark) || identical(j$nextCursorMark, page) || !length(j$resultList$result)) break
      page <- j$nextCursorMark
    }
    out
  })
  merge_topics(do.call(rbind, all))
}
merge_topics <- function(d) {
  if (is.null(d) || !nrow(d)) return(d)
  tp <- tapply(d$topic, d$pmcid, \(x) paste(unique(x), collapse = "; "))
  d <- d[!duplicated(d$pmcid), ]; d$topic <- as.vector(tp[d$pmcid]); d[order(d$date, decreasing = TRUE), ]
}
# Keeps every decision already made; only unseen papers are added, as "new".
add_new <- function(log, found) {
  found <- found[!found$pmcid %in% log$pmcid, ]
  if (!nrow(found)) return(log)
  found$found_on <- as.character(Sys.Date()); found$status <- "new"; found$used_on_page <- NA_character_; found$reason <- NA_character_
  rbind(as.data.frame(log), found[names(log)])
}
