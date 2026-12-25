# Turns _artifact/ into _publish/pathology/ and _publish/anatomy/, the folders that are uploaded. An artifact holds at most 512 files,
# and 256 MiB. WashU photos that appear on one written page are therefore joined end to end in one file
# for that page, and every image is recompressed without loss (jpegtran, cwebp -lossless): no pixel changes.
# Photos on the home page or in the self-test stay separate, so that those load at once.
stopifnot("needs jpegtran and cwebp: apt-get install libjpeg-turbo-progs webp" = all(nzchar(Sys.which(c("jpegtran", "cwebp")))))
source("R/sites.R"); src <- "_artifact"; unlink("_publish", recursive = TRUE)
tight <- file.path(tempdir(), "tight"); dir.create(tight)
raw_file <- \(f) readBin(f, "raw", file.size(f))
is_png <- \(f) identical(readBin(f, "raw", 4)[2:4], charToRaw("PNG"))
# Smallest lossless version of each image; the original stays if nothing smaller comes out.
shrink <- function(f) {
  a <- file.path(src, "img", f); b <- file.path(tight, f); png <- is_png(a)
  bad <- if (png) grepl("\\.png$", f) && system2("cwebp", c("-quiet", "-lossless", "-z", "7", a, "-o", b), stderr = FALSE)
         else system2("jpegtran", c("-optimize", "-progressive", "-copy", "icc", "-outfile", b, a), stderr = FALSE)
  if (bad || !file.exists(b) || file.size(b) >= file.size(a)) file.copy(a, b, overwrite = TRUE)
  invisible()
}
pool <- list.files(file.path(src, "img")); invisible(parallel::mclapply(pool, shrink, mc.cores = 4)); stopifnot(file.exists(file.path(tight, pool)))
is_webp <- \(f) identical(readBin(f, "raw", 4), charToRaw("RIFF"))
pack <- function(site) {
out <- file.path("_publish", site); dir.create(file.path(out, "img"), recursive = TRUE)
h <- paste(readLines(file.path(src, paste0(site, ".html")), encoding = "UTF-8"), collapse = "\n")
files <- pool[vapply(pool, \(f) grepl(paste0("img/", f), h, fixed = TRUE), NA)]
wu <- grep("^WU-", files, value = TRUE)
cut_at <- regexpr('<div id="[a-z0-9-]+" data-page="[^"]*" class="band" hidden>', h)
starts <- gregexpr('<div id="[a-z0-9-]+" data-page="[^"]*" class="band" hidden>', h)[[1]]
part <- substring(h, starts, c(starts[-1] - 1, nchar(h)))
names(part) <- sub('^<div id="([^"]+)".*', "\\1", substr(part, 1, 200))
quiz <- sub('.*id="selftest-data">(.*)', "\\1", h)
loose <- wu[vapply(wu, \(f) grepl(f, substr(h, 1, cut_at), fixed = TRUE) || grepl(paste0("img/", f), quiz, fixed = TRUE), NA)]
home <- at <- c()
for (p in names(part)) {
  use <- setdiff(wu[vapply(wu, \(f) grepl(paste0('src="img/', f, '"'), part[[p]], fixed = TRUE), NA)], c(loose, home))
  if (length(use) < 2) next
  home <- c(home, use); names(home)[length(home) - seq_along(use) + 1] <- p
  use <- use[order(vapply(file.path(tight, use), is_png, NA))]; home[names(home) == p] <- use  # a JPEG first, to match the file name
  bytes <- lapply(file.path(tight, use), raw_file); end <- cumsum(lengths(bytes))
  at[use] <- sprintf("%d-%d", c(0L, end[-length(end)]), end)
  writeBin(do.call(c, bytes), file.path(out, "img", paste0("pack-", p, ".jpg")))
}
size <- system2("identify", c("-format", shQuote("%f %w %h\n"), file.path(src, "img", home)), stdout = TRUE)
size <- do.call(rbind, strsplit(size, " "))
for (i in seq_along(home)) {
  s <- size[size[, 1] == home[[i]], ]
  h <- gsub(sprintf('src="img/%s"', home[[i]]), sprintf('data-pack="%s" data-at="%s" data-type="image/%s" width="%s" height="%s"', names(home)[i], at[[home[[i]]]], if (is_png(file.path(tight, home[[i]]))) "png" else "jpeg", s[2], s[3]), h, fixed = TRUE)
}
stopifnot("packed image still linked" = !any(vapply(home, \(f) grepl(paste0("img/", f), h, fixed = TRUE), NA)))
keep <- setdiff(files, home); final <- keep
for (k in which(grepl("\\.png$", keep))) if (is_webp(file.path(tight, keep[k]))) {
  final[k] <- sub("png$", "webp", keep[k]); h <- gsub(paste0("img/", keep[k]), paste0("img/", final[k]), h, fixed = TRUE)
}
writeLines(h, file.path(out, "index.html"), useBytes = TRUE)
stopifnot(file.copy(file.path(tight, keep), file.path(out, "img", final)), file.copy(file.path(src, paste0("catalogue-", site, ".json")), file.path(out, "catalogue.json")))
all_files <- list.files(out, recursive = TRUE, full.names = TRUE); n <- length(all_files); mib <- sum(file.size(all_files)) / 2^20
cat(site, ":", length(home), "photos packed,", n, "files to upload,", round(mib), "of 256 MiB\n")
stopifnot("over the 512-file limit" = n <= 512, "over the 256 MiB limit" = mib < 256)
}
for (site in names(site_url)) pack(site)
