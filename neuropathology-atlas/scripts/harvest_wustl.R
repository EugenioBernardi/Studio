# Harvests captions and image links from the WashU atlas. Run from neuropathology-atlas/.
# Polite by design: at most 3 connections and ~5 requests/s; only pages robots.txt allows.
# Resumable: each finished album is cached in data/cache/ and skipped next time.
suppressPackageStartupMessages({library(httr2); library(dplyr)})
source("R/parse.R")
dir.create("data/cache", showWarnings = FALSE, recursive = TRUE)

fetch <- function(urls) {
  reqs <- lapply(urls, \(u) request(u) |> req_user_agent("neuropathology-study-catalogue (R httr2)") |>
                   req_timeout(40) |> req_error(is_error = \(r) FALSE))
  out <- rep(NA_character_, length(urls))
  for (try in 1:4) {
    todo <- which(is.na(out))
    for (b in split(todo, ceiling(seq_along(todo) / 15))) {
      t0 <- Sys.time()
      res <- req_perform_parallel(reqs[b], on_error = "continue", progress = FALSE, pool = curl::new_pool(host_con = 3))
      ok <- vapply(res, \(r) inherits(r, "httr2_response") && resp_status(r) == 200, logical(1))
      out[b[ok]] <- vapply(res[ok], resp_body_string, character(1), encoding = "UTF-8")
      Sys.sleep(max(0, length(b) / 5 - as.numeric(difftime(Sys.time(), t0, units = "secs"))))
    }
    if (!anyNA(out)) break
    Sys.sleep(5 * try)
  }
  out
}

contents <- fetch(paste0(WUSTL_BASE, "/index.php?p=contents"))
href <- xml2::xml_attr(xml2::xml_find_all(xml2::read_html(contents), "//a[contains(@href,'album=')]"), "href")
albums <- unique(sub(".*album=", "", href))
albums <- albums[grepl("^((NEURODEGENERATION|NORMAL|PRION%20DISEASES|BASIC%20PROCESSES)/|VASCULAR/Hypoxia-Ischemia(,|%2C)(%20|\\+)adult)|^VASCULAR/(Small(%20|\\+)Vessel(%20|\\+)Disease|Subcortical(%20|\\+)Arteriosclerotic|Infarct(%20|\\+)-(%20|\\+)Lacunar|Hemorrhage(,|%2C)(%20|\\+)hypertensive)|^MYELIN(%20|\\+)(\\(|%28)NON-IMMUNE(%20|\\+)MEDIATED(\\)|%29)/(Binswangers|CADASIL|Adrenoleuk|Alexander|Canavan|Krabbe|Metachromatic|Neuroaxonal|Pelizaeus|Vanishing)|^PERIPHERAL(%20|\\+)NEUROPATHY/18-HEREDITARY-DISORDERS/Krabbe|INFECTION/Viruses/|MYELIN%20\\(IMMUNE-MEDIATED\\)/|MYELIN%20%28IMMUNE-MEDIATED%29/", albums) & !grepl("Canine", albums)]
stopifnot(length(albums) > 50)

for (al in albums) {
  cache <- file.path("data/cache", paste0(rlang::hash(al), ".rds"))
  if (file.exists(cache)) next
  base <- paste0(WUSTL_BASE, "/index.php?album=", al)
  first <- fetch(base)
  if (is.na(first)) { message("FAILED album ", al); next }
  p1 <- parse_album_page(first)
  rest <- if (p1$n_pages > 1) fetch(paste0(base, "&page=", 2:p1$n_pages)) else character()
  if (anyNA(rest)) { message("FAILED pages in ", al); next }
  links <- bind_rows(p1$images, bind_rows(lapply(rest, \(h) parse_album_page(h)$images))) |>
    distinct(page_url, .keep_all = TRUE)
  if (nrow(links) == 0) { saveRDS(NULL, cache); next }
  html <- fetch(links$page_url)
  if (anyNA(html)) { message("FAILED ", sum(is.na(html)), " images in ", al); next }
  parsed <- bind_rows(lapply(html, parse_image_page))
  saveRDS(tibble(album = utils::URLdecode(al), title = links$title, caption = parsed$caption,
                 image_url = parsed$image_url, page_url = links$page_url), cache)
  message(format(Sys.time(), "%H:%M:%S "), nrow(links), "  ", utils::URLdecode(al))
}

done <- file.path("data/cache", paste0(vapply(albums, rlang::hash, ""), ".rds"))
if (!all(file.exists(done))) stop(sum(!file.exists(done)), " albums incomplete; run again to resume")
message("All ", length(albums), " albums cached. Next: Rscript scripts/build_catalogue.R")
