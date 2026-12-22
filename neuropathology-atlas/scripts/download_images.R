# Optional local copy of the images for offline study. Run from neuropathology-atlas/:
#   Rscript scripts/download_images.R "Progressive Supranuclear Palsy"      (one disease)
#   Rscript scripts/download_images.R                                       (everything, about 25 min)
# Files go to images/ (ignored by git). Keep the credit "Image courtesy of Robert Schmidt" when you use them.
source("R/render.R")
want <- commandArgs(trailingOnly = TRUE)
x <- load_catalogue()
if (length(want)) x <- x[grepl(want[1], x$disease, ignore.case = TRUE), ]
if (!nrow(x)) stop("No disease matches '", want[1], "'. Choose from:\n  ", paste(unique(load_catalogue()$disease), collapse = "\n  "))
dir.create("images", showWarnings = FALSE)
x$file <- file.path("images", paste0(x$image_id, ".jpg"))
todo <- x[!file.exists(x$file), ]
message(nrow(todo), " to download, ", nrow(x) - nrow(todo), " already here")
for (i in seq_len(nrow(todo))) {
  tmp <- tempfile()
  ok <- tryCatch(utils::download.file(todo$image_url[i], tmp, quiet = TRUE, mode = "wb") == 0, error = \(e) FALSE, warning = \(w) FALSE)
  if (ok) file.copy(tmp, todo$file[i]) else message("failed: ", todo$image_id[i])
  Sys.sleep(0.25)
}
readr::write_csv(x[file.exists(x$file), c("file", "image_id", "disease", "title", "caption", "credit", "page_url")], "images/index.csv", na = "")
