# Bundles the rendered site into _artifact/: one page, its images and the catalogue as JSON.
# Run after rmarkdown::render_site(). Needs xml2, jsonlite, httr2 and ImageMagick's `convert`.
suppressPackageStartupMessages({library(xml2); library(httr2)}); source("R/render.R"); source("R/selftest.R")
out <- "_artifact"; dir.create(file.path(out, "img"), recursive = TRUE, showWarnings = FALSE)
nav <- yaml::read_yaml("_site.yml")$navbar$left
groups <- Filter(\(g) !is.null(g$menu), nav)
slug <- \(h) sub("\\.html$", "", h)
ids <- c(unlist(lapply(groups, \(g) vapply(g$menu, \(m) slug(m$href), ""))), "selftest", "sources")
jobs <- list()
page <- function(p) {
  d <- read_html(file.path("_site", paste0(p, ".html")))
  title <- xml_text(xml_find_first(d, "//h1[contains(@class,'title')]"))
  secs <- xml_find_all(d, "//div[contains(@class,'section') and contains(@class,'level2')]")
  # Internal links first, while ids are still those of the rendered page.
  for (a in xml_find_all(d, "//a[@href]")) {
    h <- xml_attr(a, "href")
    if (startsWith(h, "#")) h <- paste0("#", p, "--", substring(h, 2))
    else if (grepl("^[a-z0-9-]+\\.html", h)) { h <- sub("\\.html", "", h); h <- paste0("#", sub("#", "--", h)); h <- sub("^#index", "#home", h) }
    xml_set_attr(a, "href", h)
  }
  for (n in xml_find_all(d, "//*[@id]")) xml_set_attr(n, "id", paste0(p, "--", xml_attr(n, "id")))
  for (i in xml_find_all(d, "//figure//img")) {
    f <- sub(paste0("^", p, "--"), "", xml_attr(xml_find_first(i, "ancestor::figure"), "id"))
    src <- xml_attr(i, "src"); own <- file.path("images/originals", paste0(f, ".jpg"))
    name <- paste0(f, if (grepl("\\.png", src)) ".png" else ".jpg")
    jobs[[name]] <<- if (file.exists(own)) own else src
    xml_set_attr(i, "src", paste0("img/", name))
    if (grepl("^(PF|AL)-", f)) { a <- xml_parent(i); xml_set_attr(a, "href", paste0("img/", name)); xml_set_attr(a, "class", "zoom"); xml_set_attr(xml_find_first(i, "ancestor::figure"), "class", "atlas-fig paper") }
  }
  toc <- vapply(secs, \(s) sprintf('<a href="#%s">%s</a>', xml_attr(s, "id"), htmltools::htmlEscape(xml_text(xml_find_first(s, "./h2")))), "")
  body <- xml_find_first(d, "//div[contains(@class,'main-container')]")
  drop <- xml_find_all(body, ".//div[contains(@class,'navbar')] | .//div[substring(@id,string-length(@id)-5)='header'] | .//div[contains(@id,'--TOC')] | .//script")
  xml_remove(drop)
  main <- xml_find_first(body, ".//div[contains(@class,'toc-content')]"); if (inherits(main, "xml_missing")) main <- body
  html <- paste(vapply(xml_children(main), as.character, ""), collapse = "\n")
  html <- gsub("Images load from the atlas;", "Images shown on the written pages are unaltered copies; the catalogue links to the rest;", html, fixed = TRUE)
  sprintf('<div id="%s" data-page="%s" class="band" hidden><article><h1>%s</h1><nav class="toc" aria-label="On this page">%s</nav>\n%s</article></div>',
          p, title, title, paste(toc, collapse = ""), html)
}
pages <- paste(vapply(ids, page, ""), collapse = "\n")
link <- \(m) sprintf('<a href="#%s">%s</a>', slug(m$href), m$text)
lists <- paste(vapply(groups, \(g) sprintf("<div><h2>%s</h2>%s</div>", g$text, paste(vapply(g$menu, link, ""), collapse = "")), ""), collapse = "")
menu <- paste0(lists, '<div><h2>Practice and reference</h2><a href="#selftest">Self-test</a><a href="#catalogue">Image catalogue</a><a href="#sources">Sources and reuse</a></div>')
six <- list(c("WU-f8fe7d18", "disease-ad", "Neuritic plaque", "Alzheimer's disease"),
  c("WU-c84f6026", "disease-psp", "Tufted astrocyte", "Progressive supranuclear palsy"),
  c("WU-6c7fb0a0", "disease-cbd", "Astrocytic plaque", "Corticobasal degeneration"),
  c("WU-c2c8d99f", "disease-pick", "Pick bodies", "Pick disease"),
  c("WU-8dc19581", "disease-agd", "Argyrophilic grains", "Argyrophilic grain disease"),
  c("WU-638e7e50", "disease-ggt", "Globular inclusion", "Globular glial tauopathy"),
  c("WU-69995828", "disease-artag", "Thorn-shaped astrocytes", "Ageing-related tau astrogliopathy"),
  c("WU-6ae6a6e2", "disease-lbd", "Lewy body", "Lewy body disease"),
  c("WU-588bdf7e", "disease-lbd", "Cortical Lewy body", "Dementia with Lewy bodies"),
  c("WU-7b47a2df", "disease-msa", "Glial cytoplasmic inclusions", "Multiple system atrophy"),
  c("WU-794abc24", "disease-als", "Skein-like inclusion", "Amyotrophic lateral sclerosis"),
  c("WU-436c5e00", "disease-als", "Bunina body", "Amyotrophic lateral sclerosis"),
  c("WU-31677c3c", "disease-als", "Axonal spheroid", "Amyotrophic lateral sclerosis"),
  c("WU-a59b16e4", "disease-late", "Dentate TDP-43 inclusions", "LATE and FTLD-TDP"),
  c("WU-4ae791c9", "disease-late", "Hippocampal sclerosis", "Edge of the lost CA1"),
  c("WU-b57aec26", "disease-fus", "FUS inclusions", "FTLD-FUS"),
  c("WU-32de0192", "disease-prion", "Florid plaque", "Variant Creutzfeldt-Jakob disease"),
  c("WU-45cab1fc", "disease-prion", "Kuru plaque", "Sporadic Creutzfeldt-Jakob disease"),
  c("WU-88b51166", "basics-tissue", "Red neurons", "Hypoxia-ischaemia"),
  c("WU-bfee0382", "basics-tissue", "Chromatolysis", "Axon injury"))
six <- paste(vapply(six, \(s) sprintf('<a href="#%s"><img src="img/%s.jpg" alt=""><b>%s</b><span>%s</span></a>', s[2], s[1], s[3], s[4]), ""), collapse = "")
x <- load_catalogue()
quiz <- selftest_questions(quiz_images(), img = \(id) paste0("img/", id, ".jpg"), link = \(page, id) paste0("#", page, "--", id))
txt <- \(f) paste(readLines(f, encoding = "UTF-8"), collapse = "\n")
h <- paste(readLines("artifact/template.html", encoding = "UTF-8"), collapse = "\n")
for (k in list(c("{{MENU}}", menu), c("{{LISTS}}", lists), c("{{SIX}}", six), c("{{PAGES}}", pages), c("{{N}}", format(nrow(x), big.mark = ",")),
               c("{{NQ}}", nrow(quiz)), c("{{TESTCSS}}", txt("selftest/selftest.css")), c("{{TESTJS}}", txt("selftest/selftest.js")), c("{{TESTDATA}}", selftest_data(quiz))))
  h <- gsub(k[1], k[2], h, fixed = TRUE)
writeLines(h, file.path(out, "index.html"), useBytes = TRUE)
z <- function(v) ifelse(is.na(v), "", v)
d <- data.frame(id = x$image_id, title = z(x$title), disease = z(x$disease), stain = z(x$stain), region = z(x$region), lesion = z(x$lesion_mentioned), caption = z(x$caption), url = x$page_url)
rec <- vapply(split(d, seq_len(nrow(d))), \(r) as.character(jsonlite::toJSON(as.list(r), auto_unbox = TRUE)), "")
writeLines(c("[", paste0(rec, c(rep(",", nrow(d) - 1), "")), "]"), file.path(out, "catalogue.json"), useBytes = TRUE)
stopifnot("self-test image not on a page" = all(sub("img/", "", quiz$img) %in% names(jobs)))
# Images keep every pixel; most are stored byte for byte (exceptions below).
p <- file.path(out, "img", names(jobs)); own <- !grepl("^https", unlist(jobs))
done <- sub("\\.png$", ".jpg", p)  # large PNGs that an earlier build already stored as JPEG
unlink(setdiff(list.files(file.path(out, "img"), full.names = TRUE), c(p, done)))
file.copy(unlist(jobs)[own], p[own], overwrite = TRUE)
# A cut-off download still opens in a browser, so check that each file ends the way its format should.
whole <- function(f) {
  if (!file.exists(f) || file.size(f) < 5000) return(FALSE)
  b <- readBin(f, "raw", file.size(f)); end <- tail(b, 64)
  if (identical(b[1:4], charToRaw("RIFF"))) return(length(b) >= 8 + sum(as.integer(b[5:8]) * 256^(0:3)))
  if (identical(b[2:4], charToRaw("PNG"))) return(grepl("49454e44", paste(end, collapse = ""), fixed = TRUE))
  grepl("ffd9", paste(end, collapse = ""), fixed = TRUE)
}
for (i in which(grepl("\\.png$", p) & file.exists(done))) if (whole(done[i])) {
  h <- gsub(paste0("img/", basename(p[i])), paste0("img/", basename(done[i])), h, fixed = TRUE); unlink(p[i]); p[i] <- done[i]
}
get <- which(!own & !vapply(p, whole, NA))
if (length(get)) {
  r <- req_perform_parallel(lapply(unlist(jobs)[get], \(u) request(u) |> req_timeout(240) |> req_headers(Accept = "image/png,image/jpeg,*/*;q=0.1") |>
                                     req_retry(max_tries = 5, is_transient = \(r) resp_status(r) %in% c(429, 500, 502, 503))),
                            paths = p[get], pool = curl::new_pool(host_con = 4), progress = FALSE)
}
# Some publishers send WebP under a .jpg name; store those as real JPEG.
for (q in p) if (identical(readBin(q, "raw", 4), charToRaw("RIFF"))) stopifnot(system2("convert", c(paste0("webp:", q), "-quality", "95", paste0("jpg:", q))) == 0)
# Very large PNGs would stall a page on a phone: same pixels, stored as high-quality JPEG without colour subsampling.
for (i in which(grepl("\\.png$", p) & file.size(p) > 3e6)) {
  stopifnot(whole(p[i])); j <- sub("\\.png$", ".jpg", p[i])
  stopifnot(system2("convert", c(p[i], "-background", "white", "-flatten", "-sampling-factor", "4:4:4", "-quality", "95", j)) == 0)
  unlink(p[i]); h <- gsub(paste0("img/", basename(p[i])), paste0("img/", basename(j)), h, fixed = TRUE); p[i] <- j
}
writeLines(h, file.path(out, "index.html"), useBytes = TRUE)
# The home picture is panel B of PF-pentad-3, cropped.
stopifnot(system2("convert", c(file.path(out, "img/PF-pentad-3.jpg"), "-crop", "1395x1090+1452+12", "+repage", "-quality", "93", file.path(out, "img/home.jpg"))) == 0)
stopifnot("image missing or cut off" = all(vapply(p, whole, NA)), "unfilled slot" = !grepl("{{", h, fixed = TRUE))
cat("fetched", length(get), "\n"); cat(length(ids), "pages,", length(jobs), "images,", nrow(d), "catalogue records\n")
