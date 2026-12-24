# Prints one open-access paper as text, with its figure legends and image names.
# Usage: Rscript scripts/read_paper.R PMC1234567
suppressPackageStartupMessages({library(httr2); library(xml2)}); source("R/papers.R")
for (id in commandArgs(TRUE)) {
  r <- request(paste0(epmc, id, "/fullTextXML")) |> req_retry(max_tries = 4) |> req_timeout(60) |> req_error(is_error = \(x) FALSE) |> req_perform()
  if (resp_status(r) != 200) { cat("== ", id, ": no full text (", resp_status(r), ")\n", sep = ""); next }
  x <- read_xml(resp_body_raw(r)); one <- \(p, n = x) trimws(gsub("\\s+", " ", xml_text(xml_find_first(n, p))))
  cat("== ", id, "\nTITLE ", one("//article-title"), "\nLICENCE ", one("//permissions/license"), "\nABSTRACT ", one("//abstract"), "\n", sep = "")
  figs <- xml_find_all(x, "//fig")
  for (g in figs) cat("FIG ", one(".//label", g), " [", xml_attr(xml_find_first(g, ".//graphic"), "href"), "] ", one(".//caption", g), "\n", sep = "")
  xml_remove(figs)
  for (n in xml_find_all(x, "//body//sec/title | //body//p")) cat(if (xml_name(n) == "title") "\n# " else "", trimws(gsub("\\s+", " ", xml_text(n))), "\n", sep = "")
}
