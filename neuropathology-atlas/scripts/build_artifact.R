# Bundles the rendered site into _artifact/: one page, its images and the catalogue as JSON.
# Run after rmarkdown::render_site(). Needs xml2, jsonlite, httr2 and ImageMagick's `convert`.
suppressPackageStartupMessages({library(xml2); library(httr2)}); source("R/render.R")
out <- "_artifact"; dir.create(file.path(out, "img"), recursive = TRUE, showWarnings = FALSE)
nav <- yaml::read_yaml("_site.yml")$navbar$left
groups <- Filter(\(g) !is.null(g$menu), nav)
slug <- \(h) sub("\\.html$", "", h)
ids <- c(unlist(lapply(groups, \(g) vapply(g$menu, \(m) slug(m$href), ""))), "sources")
jobs <- list()
page <- function(p) {
  d <- read_html(file.path("_site", paste0(p, ".html")))
  title <- xml_text(xml_find_first(d, "//h1[contains(@class,'title')]"))
  secs <- xml_find_all(d, "//div[contains(@class,'section') and contains(@class,'level2')]")
  # Internal links first, while ids are still those of the rendered page.
  for (a in xml_find_all(d, "//a[@href]")) {
    h <- xml_attr(a, "href")
    if (startsWith(h, "#")) h <- paste0("#", p, "--", substring(h, 2))
    else if (grepl("^[a-z-]+\\.html", h)) { h <- sub("\\.html", "", h); h <- paste0("#", sub("#", "--", h)); h <- sub("^#index", "#home", h) }
    xml_set_attr(a, "href", h)
  }
  for (n in xml_find_all(d, "//*[@id]")) xml_set_attr(n, "id", paste0(p, "--", xml_attr(n, "id")))
  for (i in xml_find_all(d, "//figure//img")) {
    f <- sub(paste0("^", p, "--"), "", xml_attr(xml_find_first(i, "ancestor::figure"), "id"))
    jobs[[f]] <<- xml_attr(i, "src"); xml_set_attr(i, "src", paste0("img/", f, ".jpg"))
  }
  toc <- vapply(secs, \(s) sprintf('<a href="#%s">%s</a>', xml_attr(s, "id"), htmltools::htmlEscape(xml_text(xml_find_first(s, "./h2")))), "")
  body <- xml_find_first(d, "//div[contains(@class,'main-container')]")
  drop <- xml_find_all(body, ".//div[contains(@class,'navbar')] | .//div[substring(@id,string-length(@id)-5)='header'] | .//div[contains(@id,'--TOC')] | .//script")
  xml_remove(drop)
  main <- xml_find_first(body, ".//div[contains(@class,'toc-content')]"); if (inherits(main, "xml_missing")) main <- body
  html <- paste(vapply(xml_children(main), as.character, ""), collapse = "\n")
  html <- gsub(", unmodified", ", resized only", html, fixed = TRUE)
  html <- gsub("Images load from the atlas;", "Images shown on the written pages are copies, resized only; the catalogue links to the rest;", html, fixed = TRUE)
  html <- gsub("Unmodified figures with full legends", "Figures, resized only, with full legends", html, fixed = TRUE)
  sprintf('<div id="%s" data-page="%s" class="band" hidden><article><h1>%s</h1><nav class="toc" aria-label="On this page">%s</nav>\n%s</article></div>',
          p, title, title, paste(toc, collapse = ""), html)
}
pages <- paste(vapply(ids, page, ""), collapse = "\n")
link <- \(m) sprintf('<a href="#%s">%s</a>', slug(m$href), m$text)
lists <- paste(vapply(groups, \(g) sprintf("<div><h2>%s</h2>%s</div>", g$text, paste(vapply(g$menu, link, ""), collapse = "")), ""), collapse = "")
menu <- paste0(lists, '<div><h2>Reference</h2><a href="#catalogue">Image catalogue</a><a href="#sources">Sources and reuse</a></div>')
six <- list(c("WU-c84f6026", "disease-psp", "Tufted astrocyte", "Progressive supranuclear palsy"),
  c("WU-6c7fb0a0", "disease-cbd", "Astrocytic plaque", "Corticobasal degeneration"),
  c("WU-c2c8d99f", "disease-pick", "Pick bodies", "Pick disease"),
  c("WU-8dc19581", "disease-agd", "Argyrophilic grains", "Argyrophilic grain disease"),
  c("WU-638e7e50", "disease-ggt", "Globular inclusion", "Globular glial tauopathy"),
  c("WU-69995828", "disease-artag", "Thorn-shaped astrocytes", "Ageing-related tau astrogliopathy"))
six <- paste(vapply(six, \(s) sprintf('<a href="#%s"><img src="img/%s.jpg" alt=""><b>%s</b><span>%s</span></a>', s[2], s[1], s[3], s[4]), ""), collapse = "")
x <- load_catalogue()
h <- paste(readLines("artifact/template.html", encoding = "UTF-8"), collapse = "\n")
for (k in list(c("{{MENU}}", menu), c("{{LISTS}}", lists), c("{{SIX}}", six), c("{{PAGES}}", pages), c("{{N}}", format(nrow(x), big.mark = ","))))
  h <- gsub(k[1], k[2], h, fixed = TRUE)
writeLines(h, file.path(out, "index.html"), useBytes = TRUE)
z <- function(v) ifelse(is.na(v), "", v)
d <- data.frame(id = x$image_id, title = z(x$title), disease = z(x$disease), stain = z(x$stain), region = z(x$region), lesion = z(x$lesion_mentioned), caption = z(x$caption), url = x$page_url)
rec <- vapply(split(d, seq_len(nrow(d))), \(r) as.character(jsonlite::toJSON(as.list(r), auto_unbox = TRUE)), "")
writeLines(c("[", paste0(rec, c(rep(",", nrow(d) - 1), "")), "]"), file.path(out, "catalogue.json"), useBytes = TRUE)
todo <- jobs[!file.exists(file.path(out, "img", paste0(names(jobs), ".jpg")))]
raw <- file.path(out, ".raw"); dir.create(raw, showWarnings = FALSE)
if (length(todo)) {
  f <- file.path(raw, names(todo))
  r <- req_perform_parallel(lapply(todo, \(u) request(u) |> req_timeout(30) |> req_retry(max_tries = 3)), paths = f, pool = curl::new_pool(host_con = 4), progress = FALSE)
  for (i in seq_along(todo)) stopifnot(system2("convert", shQuote(c(f[i], "-resize", "1500x>", "-quality", "86", file.path(out, "img", paste0(names(todo)[i], ".jpg"))))) == 0)
}
unlink(raw, recursive = TRUE)
stopifnot("image missing" = all(file.exists(file.path(out, "img", paste0(names(jobs), ".jpg")))), "unfilled slot" = !grepl("{{", h, fixed = TRUE))
cat(length(ids), "pages,", length(jobs), "images,", nrow(d), "catalogue records\n")
