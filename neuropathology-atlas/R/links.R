# Links inside the shared artifact, which holds every page of the atlas in one document.
# Address of `page` (and of `id` on it).
page_link <- function(page, id = NULL) paste0("#", page, if (!is.null(id)) paste0("--", id))
# A link as the rendered site writes it ("page.html#id", "#id"), rewritten for the artifact.
page_href <- function(href, page) {
  if (startsWith(href, "#")) return(page_link(page, substring(href, 2)))
  if (!grepl("^[a-z0-9-]+\\.html(#|$)", href)) return(href)
  to <- sub("\\.html.*", "", href); if (to == "index") to <- "home"
  page_link(to, if (grepl("#", href)) sub(".*#", "", href))
}
# Region pages form the normal anatomy section; every other page is pathology.
section_of <- function(page) ifelse(startsWith(page, "region-"), "anatomy", "pathology")
