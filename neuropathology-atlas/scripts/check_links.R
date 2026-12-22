# Checks that every image shown on a page still resolves, plus a random sample of the catalogue.
suppressPackageStartupMessages(library(httr2)); source("R/render.R")
x <- load_catalogue(); p <- readr::read_csv("data/paper_figures.csv", show_col_types = FALSE)
txt <- unlist(lapply(list.files(pattern = "\\.Rmd$"), readLines))
used <- unique(unlist(regmatches(txt, gregexpr("WU-[0-9a-f]{8}", txt))))
stopifnot("page uses an id missing from the catalogue" = all(used %in% x$image_id))
local <- p$image_url[!grepl("^https", p$image_url)]
stopifnot("local plate missing" = all(file.exists(local)))
urls <- c(x$image_url[x$image_id %in% used], setdiff(p$image_url, local), sample(x$image_url, min(30, nrow(x))))
res <- req_perform_parallel(lapply(urls, \(u) request(u) |> req_method("HEAD") |> req_timeout(30) |> req_error(is_error = \(r) FALSE)),
                            on_error = "continue", pool = curl::new_pool(host_con = 4))
ok <- vapply(res, \(r) inherits(r, "httr2_response") && resp_status(r) == 200 && (grepl("^image/", resp_content_type(r)) || (resp_content_type(r) == "binary/octet-stream" && grepl("\\.jpg$", r$url))), logical(1))
cat(length(used), "page images,", sum(ok), "of", length(ok), "links fine\n")
if (any(!ok)) { cat(urls[!ok], sep = "\n"); quit(status = 1) }
