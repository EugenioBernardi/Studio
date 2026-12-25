# The shared version of the atlas is two artifacts that link to each other: an artifact holds at most
# 256 MiB, and the pictures no longer fit in one. Region pages go to "anatomy", all others to "pathology".
# The R Markdown site is not split.
site_url <- c(pathology = "https://claude.ai/artifact/HSjN6FTSPCLcgf8KexWMzv", anatomy = "https://claude.ai/artifact/7pbnxt5yssfP1AC5oqqc6Y")
site_name <- c(pathology = "Neuropathology atlas", anatomy = "Neuroanatomy atlas")
in_both <- c("home", "selftest", "catalogue", "sources")
site_of <- function(page) ifelse(startsWith(page, "region-"), "anatomy", "pathology")
# Address of `page` (and of `id` on it), written for a reader who is on `site`.
site_link <- function(page, id = NULL, site) {
  hash <- paste0("#", page, if (!is.null(id)) paste0("--", id))
  ifelse(page %in% in_both | site_of(page) == site, hash, paste0(site_url[site_of(page)], hash))
}
# A link as the rendered site writes it ("page.html#id", "#id"), rewritten for one artifact.
site_href <- function(href, page, site) {
  if (startsWith(href, "#")) return(paste0("#", page, "--", substring(href, 2)))
  if (!grepl("^[a-z0-9-]+\\.html(#|$)", href)) return(href)
  to <- sub("\\.html.*", "", href); if (to == "index") to <- "home"
  site_link(to, if (grepl("#", href)) sub(".*#", "", href), site)
}
