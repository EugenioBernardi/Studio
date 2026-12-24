# Lists open-access papers that are new since the last run, in data/paper_log.csv.
# Usage: Rscript scripts/find_papers.R [from-date]. Default: 60 days back, because PubMed often lists papers late.
source("R/papers.R")
a <- commandArgs(TRUE); from <- if (length(a)) a[1] else as.character(Sys.Date() - 60)
f <- "data/paper_log.csv"
cols <- c("pmcid", "pmid", "doi", "date", "title", "journal", "licence", "topic", "type", "found_on", "status", "used_on_page", "reason")
log <- if (file.exists(f)) readr::read_csv(f, col_types = readr::cols(.default = "c")) else as.data.frame(matrix(character(), 0, length(cols), dimnames = list(NULL, cols)))
out <- add_new(log, search_papers(from, as.character(Sys.Date())))
readr::write_csv(out, f, na = "")
n <- out[out$status == "new", ]
cat(nrow(n), "papers waiting for a decision\n"); if (nrow(n)) cat(paste(n$pmcid, n$date, n$topic, substr(n$title, 1, 130), sep = " | "), sep = "\n")
