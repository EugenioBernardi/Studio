# The structure index: the outlined structures of the Allen adult atlas (data/structures/structures.csv)
# and at least one fact for each (data/structures/facts-*.txt: acronyms|type|fact).
fact_types <- c(P = "Function", C = "Clinical", A = "Pathology")
read_facts <- function(dir = "data/structures") {
  l <- unlist(lapply(sort(list.files(dir, "^facts-.*\\.txt$", full.names = TRUE)), readLines, encoding = "UTF-8")); l <- l[nzchar(l)]
  p <- regmatches(l, regexec("^([^|]+)\\|([PCA])\\|([^|]+)$", l)); if (any(lengths(p) != 4)) stop("bad fact line: ", l[lengths(p) != 4][1])
  a <- strsplit(vapply(p, `[`, "", 2), " ")
  data.frame(acronym = unlist(a), line = rep(seq_along(p), lengths(a)), type = rep(vapply(p, `[`, "", 3), lengths(a)), fact = rep(vapply(p, `[`, "", 4), lengths(a)))
}
# Atlas page that covers a structure, looked up from the structure itself outwards through its parents.
page_rules <- c("hippocamp|entorhinal|subicul|dentate gyrus|CA[1-4]" = "region-hippocampus", "amygdal|sept(al|um)|habenul|mammill|claustrum|accumbens|diagonal band|basal nucleus|bed nucleus" = "region-limbic",
  "nuclei of (the )?cranial nerves" = "region-cranial", "pyramidal|^spinal cord$|corticospinal" = "region-motor", "ventricle|choroid" = "region-barriers",
  "^thalamus$" = "region-thalamus", "^(cerebral nuclei|hypothalamus|subthalamus)$" = "region-forebrain", "^cerebellum$|cerebell(um|ar)" = "region-cerebellum",
  "fiber tracts$|corpus callosum" = "region-whitematter", "^cerebral cortex$" = "region-cortex", "^cerebral (gyri|sulci)" = "region-areas",
  "^(brachium|commissure) of (the )?(inferior|superior)|crus cerebri|posterior commissure|midbrain portion|white matter of midbrain" = "region-midbrain", "fasciculus of spinal cord|gracile fasc|cuneate fasc" = "region-motor", "retroflexus" = "region-limbic",
  "white matter of forebrain" = "region-whitematter", "^midbrain" = "region-midbrain", "^(hindbrain|pons|myelencephalon)|white matter of (the )?hindbrain" = "region-brainstem")
# What the main structures do (data/structures/functions.csv). `same_as` points a gyrus to the cortex that it mostly carries.
read_functions <- function(dir = "data/structures") {
  w <- readr::read_csv(file.path(dir, "functions.csv"), show_col_types = FALSE, col_types = "cccccc")
  if (anyDuplicated(w$acronym)) stop("two function rows name the same structure")
  if (length(b <- w$acronym[is.na(w$`function`) == is.na(w$same_as)])) stop("needs either a function or same_as: ", b[1])
  if (length(b <- setdiff(na.omit(w$same_as), w$acronym[!is.na(w$`function`)]))) stop("same_as names no function: ", b[1])
  if (length(b <- w$acronym[!is.na(w$doi) & (!grepl("^10[.][0-9]{4,9}/[^ ]+$", w$doi) | !w$fit %in% c("full", "part"))])) stop("bad source for the function of: ", b[1])
  w
}
# A table of what the structures covered by an atlas page do. The cortical areas are listed on their own page.
function_table <- function(page, dir = "data/structures") {
  x <- structure_index(dir); w <- read_functions(dir); w <- w[!is.na(w$`function`), ]; i <- match(w$acronym, x$a)
  on <- x$p[i]; on[on == "region-cortex" & w$acronym != "Cx"] <- "region-areas"; w <- w[order(i), ]; on <- on[order(i)]; w <- w[on %in% page, ]
  if (!nrow(w)) stop("no functions for: ", page)
  n <- gsub("^laminar ", "lamina ", gsub(" +", " ", sub(" \\(area [^)]*\\)$", "", x$n[match(w$acronym, x$a)]))); substr(n, 1, 1) <- toupper(substr(n, 1, 1))
  src <- ifelse(is.na(w$doi), "", sprintf("[%s](https://doi.org/%s)", ifelse(w$fit == "part", "Related paper", "Source"), w$doi))
  knitr::kable(data.frame(Structure = paste0("**", n, "**"), `What it does` = w$`function`, Paper = src, check.names = FALSE), format = "pipe")
}
structure_index <- function(dir = "data/structures") {
  s <- readr::read_csv(file.path(dir, "structures.csv"), show_col_types = FALSE); f <- read_facts(dir)
  if (length(b <- setdiff(f$acronym, s$acronym))) stop("fact for an unknown structure: ", b[1])
  if (length(b <- setdiff(s$acronym, f$acronym))) stop("no fact for: ", b[1])
  if (anyDuplicated(f$acronym)) stop("two facts lines name the same structure")
  src <- readr::read_csv(file.path(dir, "sources.csv"), show_col_types = FALSE)
  if (length(b <- setdiff(src$acronym, f$acronym))) stop("source for an unknown structure: ", b[1])
  if (length(b <- src$acronym[!grepl("^10[.][0-9]{4,9}/[^ ]+$", src$doi)])) stop("bad DOI for: ", b[1])
  if (length(b <- src$acronym[!src$fit %in% c("full", "part")])) stop("fit must be full or part for: ", b[1])
  if (length(b <- src$acronym[!src$read %in% c("paper", "abstract")])) stop("read must be paper or abstract for: ", b[1])
  if (anyDuplicated(f$line[match(src$acronym, f$acronym)])) stop("two sources for one fact")
  up <- match(s$parent_id, s$id)
  chain <- lapply(seq_len(nrow(s)), \(i) { o <- i; while (!is.na(up[o[1]])) o <- c(up[o[1]], o); o })
  page <- vapply(chain, \(o) { for (i in rev(o)) for (r in names(page_rules)) if (grepl(r, s$name[i])) return(page_rules[[r]]); NA_character_ }, "")
  w <- read_functions(dir); if (length(b <- setdiff(w$acronym, s$acronym))) stop("function for an unknown structure: ", b[1])
  # The nearest structure outwards whose function is described; a gyrus points to its cortex.
  near <- vapply(chain, \(o) { k <- rev(s$acronym[o]); k <- k[k %in% w$acronym][1]; g <- w$same_as[match(k, w$acronym)]; if (is.na(g)) k else g }, "")
  i <- match(s$acronym, f$acronym); by_line <- match(f$line, f$line[match(src$acronym, f$acronym)])
  data.frame(a = s$acronym, n = s$name, u = up - 1L, t = f$type[i], f = f$fact[i], d = src$doi[by_line[i]], q = ifelse(src$fit[by_line[i]] == "part", 1L, NA), r = ifelse(src$read[by_line[i]] == "paper", 1L, NA), p = page, k = s$plates, w = near)
}

# What each structure does, as the index page's script reads it (viewer/structures.js). Used by the page and by the artifact build.
functions_data <- function(dir = "data/structures") {
  f <- read_functions(dir); f <- f[!is.na(f$`function`), ]
  setNames(lapply(seq_len(nrow(f)), \(i) list(f = f$`function`[i], d = f$doi[i], q = f$fit[i])), f$acronym)
}
