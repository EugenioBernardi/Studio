# Turns _artifact/ into _publish/, the folder that is uploaded. An artifact holds at most 512 files,
# so WashU photos that appear on one written page are packed into one file for that page, byte for byte.
# Photos on the home page or in the self-test stay separate, so that those load at once.
src <- "_artifact"; out <- "_publish"; unlink(out, recursive = TRUE); dir.create(file.path(out, "img"), recursive = TRUE)
h <- paste(readLines(file.path(src, "index.html"), encoding = "UTF-8"), collapse = "\n")
files <- list.files(file.path(src, "img")); wu <- grep("^WU-", files, value = TRUE)
cut_at <- regexpr('<div id="[a-z0-9-]+" data-page="[^"]*" class="band" hidden>', h)
starts <- gregexpr('<div id="[a-z0-9-]+" data-page="[^"]*" class="band" hidden>', h)[[1]]
part <- substring(h, starts, c(starts[-1] - 1, nchar(h)))
names(part) <- sub('^<div id="([^"]+)".*', "\\1", substr(part, 1, 200))
quiz <- sub('.*id="selftest-data">(.*)', "\\1", h)
loose <- wu[vapply(wu, \(f) grepl(f, substr(h, 1, cut_at), fixed = TRUE) || grepl(paste0("img/", f), quiz, fixed = TRUE), NA)]
home <- c()
for (p in names(part)) {
  use <- setdiff(wu[vapply(wu, \(f) grepl(paste0('src="img/', f, '"'), part[[p]], fixed = TRUE), NA)], c(loose, home))
  if (length(use) < 2) next
  home <- c(home, use); names(home)[length(home) - seq_along(use) + 1] <- p
  uri <- vapply(use, \(f) { b <- file.path(src, "img", f); paste0("data:image/", if (identical(readBin(b, "raw", 4)[2:4], charToRaw("PNG"))) "png" else "jpeg", ";base64,", gsub("\\s", "", jsonlite::base64_enc(readBin(b, "raw", file.size(b))))) }, "")
  writeLines(as.character(jsonlite::toJSON(as.list(uri), auto_unbox = TRUE)), file.path(out, "img", paste0("pack-", p, ".json")))
}
size <- system2("identify", c("-format", shQuote("%f %w %h\n"), file.path(src, "img", home)), stdout = TRUE)
size <- do.call(rbind, strsplit(size, " "))
for (i in seq_along(home)) {
  s <- size[size[, 1] == home[[i]], ]
  h <- gsub(sprintf('src="img/%s"', home[[i]]), sprintf('data-pack="%s" data-file="%s" width="%s" height="%s"', names(home)[i], home[[i]], s[2], s[3]), h, fixed = TRUE)
}
stopifnot("packed image still linked" = !any(vapply(home, \(f) grepl(paste0("img/", f), h, fixed = TRUE), NA)))
writeLines(h, file.path(out, "index.html"), useBytes = TRUE)
keep <- setdiff(files, home); file.copy(file.path(src, "img", keep), file.path(out, "img", keep)); file.copy(file.path(src, "catalogue.json"), out)
n <- length(list.files(out, recursive = TRUE)); cat(length(home), "photos packed,", n, "files to upload\n"); stopifnot("over the 512-file limit" = n <= 512)
