# Bundles the rendered site into _artifact/: one page and one catalogue (JSON) for each artifact in
# R/sites.R, and the images of both.
# Run after rmarkdown::render_site(). Needs xml2, jsonlite, httr2 and ImageMagick's `convert`.
suppressPackageStartupMessages({library(xml2); library(httr2)}); source("R/render.R"); source("R/selftest.R"); source("R/sites.R")
out <- "_artifact"; dir.create(file.path(out, "img"), recursive = TRUE, showWarnings = FALSE)
nav <- yaml::read_yaml("_site.yml")$navbar$left
groups <- Filter(\(g) !is.null(g$menu), nav)
slug <- \(h) sub("\\.html$", "", h)
ids <- unlist(lapply(groups, \(g) vapply(g$menu, \(m) slug(m$href), "")))
jobs <- list()
page <- function(p, site) {
  d <- read_html(file.path("_site", paste0(p, ".html")))
  title <- xml_text(xml_find_first(d, "//h1[contains(@class,'title')]"))
  secs <- xml_find_all(d, "//div[contains(@class,'section') and contains(@class,'level2')]")
  # Internal links first, while ids are still those of the rendered page.
  for (a in xml_find_all(d, "//a[@href]")) {
    h <- site_href(xml_attr(a, "href"), p, site)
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
know <- list(pathology = list(c("WU-f8fe7d18", "disease-ad", "Neuritic plaque", "Alzheimer's disease"),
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
  c("WU-bfee0382", "basics-tissue", "Chromatolysis", "Axon injury")),
  anatomy = list(c("AL-v1", "region-areas", "Primary visual cortex", "The densely layered area"),
  c("AL-cells-betz", "region-motor", "Betz cells", "Primary motor cortex"),
  c("WU-80c44274", "region-cerebellum", "Purkinje cells", "Cerebellar cortex"),
  c("WU-d73513b6", "region-motor", "Motor neuron", "Anterior horn, with its axon hillock"),
  c("WU-3b6dc994", "region-forebrain", "Pencil fibres", "Striatum"),
  c("AL-cells-nigra", "region-midbrain", "Dopamine neurons", "Substantia nigra"),
  c("AL-cells-coeruleus", "region-brainstem", "Locus coeruleus", "Pons"),
  c("AL-cells-supraoptic", "region-forebrain", "Supraoptic nucleus", "Hypothalamus"),
  c("WU-ed004770", "region-forebrain", "Lateral geniculate", "Its six layers"),
  c("WU-23063b0b", "region-barriers", "Choroid plexus", "Ventricle")))
covers <- list(  # source image, crop, size
  anatomy = c("PF-pentad-3", "1395x1090+1452+12"),   # panel B
  pathology = c("PF-moors-8", "1770x738+0+0"))       # panel a
x <- load_catalogue(); all_quiz <- readr::read_csv("data/selftest.csv", show_col_types = FALSE)
txt <- \(f) paste(readLines(f, encoding = "UTF-8"), collapse = "\n")
words <- yaml::read_yaml("artifact/sites.yml")
quiz_file <- tempfile(fileext = ".csv")
build <- function(site) {
  other <- setdiff(names(site_url), site); w <- words[[site]]
  link <- \(m) sprintf('<a href="%s">%s</a>', site_link(slug(m$href), site = site), m$text)
  mine <- Filter(\(g) site_of(slug(g$menu[[1]]$href)) == site, groups); theirs <- setdiff(groups, mine)
  block <- \(title, links) sprintf("<div><h2>%s</h2>%s</div>", title, paste(links, collapse = ""))
  lists <- paste(vapply(mine, \(g) block(g$text, vapply(g$menu, link, "")), ""), collapse = "")
  home <- sprintf('<a href="%s">%s</a>', site_url[[other]], site_name[[other]])
  # A single group of the other atlas is listed page by page; several are represented by its home page and first group.
  lists <- paste0(lists, if (length(theirs) == 1) block(paste(theirs[[1]]$text, "(in the companion atlas)"), vapply(theirs[[1]]$menu, link, ""))
                         else block("Companion atlas", c(home, vapply(theirs[[1]]$menu, link, ""))))
  menu <- paste0(lists, block("Practice and reference", '<a href="#selftest">Self-test</a><a href="#catalogue">Image catalogue</a><a href="#sources">Sources and reuse</a>'))
  pages <- paste(vapply(c(ids[site_of(ids) == site], "selftest", "sources"), page, "", site = site), collapse = "\n")
  # The self-test page speaks of one test; here it is two.
  topic <- "<strong>Normal anatomy is its own topic.</strong>"; stopifnot(grepl(topic, pages, fixed = TRUE))
  pages <- if (site == "anatomy") sub(topic, "<strong>The images have two main sources.</strong>", pages, fixed = TRUE)
           else sub("(?s)<strong>Normal anatomy is its own topic\\.</strong>.*?</li>", sprintf('<strong>Normal anatomy has its own test</strong> in the <a href="%s#selftest">%s</a>.</li>', site_url[[other]], tolower(site_name[[other]])), pages, perl = TRUE)
  readr::write_csv(all_quiz[(all_quiz$set == "Normal anatomy") == (site == "anatomy"), ], quiz_file, na = "")
  quiz <- selftest_questions(quiz_images(), img = \(id) paste0("img/", id, ".jpg"), link = \(page, id) site_link(page, id, site), file = quiz_file)
  for (q in setdiff(sub("img/", "", quiz$img), names(jobs))) {  # shown on a page of the other atlas only
    i <- quiz_images(); jobs[[q]] <<- i$image_url[i$image_id == sub("\\.jpg$", "", q)]
  }
  six <- paste(vapply(know[[site]], \(s) sprintf('<a href="#%s--%s"><img src="img/%s.jpg" alt=""><b>%s</b><span>%s</span></a>', s[2], s[1], if (startsWith(s[1], "AL-")) paste0("thumb-", s[1]) else s[1], s[3], s[4]), ""), collapse = "")
  d <- if (site == "anatomy") x[startsWith(x$album, "NORMAL"), ] else x
  h <- txt("artifact/template.html"); n <- format(nrow(d), big.mark = ",")
  fill <- c(w, list(MENU = menu, LISTS = lists, SIX = six, PAGES = pages, NQ = nrow(quiz), TITLE = site_name[[site]], COVER = paste0("cover-", site),
    OTHER = home, OTHERURL = site_url[[other]], OTHERNAME = site_name[[other]], OTHERIDS = as.character(jsonlite::toJSON(ids[site_of(ids) == other])),
    TESTCSS = txt("selftest/selftest.css"), TESTJS = txt("selftest/selftest.js"), TESTDATA = selftest_data(quiz), N = n))
  for (k in names(fill)) h <- gsub(paste0("{{", k, "}}"), fill[[k]], h, fixed = TRUE)
  d <- data.frame(id = d$image_id, title = z(d$title), disease = z(d$disease), stain = z(d$stain), region = z(d$region), lesion = z(d$lesion_mentioned), caption = z(d$caption), url = d$page_url)
  rec <- vapply(split(d, seq_len(nrow(d))), \(r) as.character(jsonlite::toJSON(as.list(r), auto_unbox = TRUE)), "")
  writeLines(c("[", paste0(rec, c(rep(",", nrow(d) - 1), "")), "]"), file.path(out, paste0("catalogue-", site, ".json")), useBytes = TRUE)
  stopifnot("self-test image not on a page" = all(sub("img/", "", quiz$img) %in% names(jobs)))
  cat(site, ":", sum(site_of(ids) == site), "pages,", nrow(quiz), "questions,", nrow(d), "catalogue records\n")
  h
}
z <- function(v) ifelse(is.na(v), "", v)
h <- vapply(names(site_url), build, "")
# Images keep every pixel; most are stored byte for byte (exceptions below).
p <- file.path(out, "img", names(jobs)); own <- !grepl("^https", unlist(jobs))
done <- sub("\\.png$", ".jpg", p)  # large PNGs that an earlier build already stored as JPEG
unlink(setdiff(list.files(file.path(out, "img"), full.names = TRUE), c(p, done)))
invisible(file.copy(unlist(jobs)[own], p[own], overwrite = TRUE))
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
for (s in names(h)) writeLines(h[[s]], file.path(out, paste0(s, ".html")), useBytes = TRUE)
# Covers are crops; the small pictures on the anatomy home page are cut from the middle of the large plates.
at <- \(id) { f <- file.path(out, "img", paste0(id, c(".jpg", ".png"))); f[file.exists(f)][1] }
for (s in names(covers)) stopifnot(system2("convert", c(at(covers[[s]][1]), "-crop", covers[[s]][2], "+repage", "-quality", "95", file.path(out, "img", paste0("cover-", s, ".jpg")))) == 0)
for (s in Filter(\(i) startsWith(i, "AL-"), vapply(know$anatomy, `[`, "", 1)))
  stopifnot(system2("convert", c(at(s), if (s == "AL-cells-betz") "" else "-gravity center", "-crop", switch(s, "AL-v1" = "1800x1800+0+0", "AL-cells-betz" = "560x560+960+390", "900x900+0+0"), "+repage", "-resize", "700x700", "-quality", "95", file.path(out, "img", paste0("thumb-", s, ".jpg")))) == 0)
stopifnot("image missing or cut off" = all(vapply(p, whole, NA)), "unfilled slot" = !any(grepl("{{", h, fixed = TRUE)))
cat("fetched", length(get), "of", length(jobs), "images\n")
