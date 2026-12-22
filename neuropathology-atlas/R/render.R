# Figure helpers for the Rmd pages. An image without credit, licence or link is an error, not a blank.

load_catalogue <- function(path = "data/wustl_images.csv") {
  readr::read_csv(path, show_col_types = FALSE, col_types = readr::cols(.default = "c"))
}

require_fields <- function(row, fields, what) {
  miss <- fields[vapply(fields, \(f) is.null(row[[f]]) || is.na(row[[f]]) || !nzchar(row[[f]]), logical(1))]
  if (length(miss)) stop(what, ": missing ", paste(miss, collapse = ", "), call. = FALSE)
}

figure_html <- function(img, link, quote, credit_html, look_for, id) {
  tg <- htmltools::tags
  tg$figure(class = "atlas-fig", id = id,
    tg$a(href = link, target = "_blank", rel = "noopener", tg$img(src = img, alt = look_for, loading = "lazy")),
    tg$figcaption(
      tg$p(class = "look-for", tg$strong("Look for: "), look_for),
      if (!is.na(quote)) tg$blockquote(class = "source-words", quote),
      tg$p(class = "credit", credit_html)))
}

#' One WashU image. `look_for` is the atlas editor's pointer; the source caption is quoted verbatim.
atlas_figure <- function(catalogue, id, look_for) {
  row <- as.list(catalogue[catalogue$image_id == id, ])
  if (length(row$image_id) != 1) stop("image_id not found exactly once: ", id, call. = FALSE)
  require_fields(row, c("credit", "licence", "page_url", "image_url"), id)
  figure_html(row$image_url, row$page_url, row$caption,
    htmltools::tagList(row$credit, ". ", htmltools::tags$a(.noWS = "outside", href = row$page_url, "WashU atlas"), " \u00b7 ", row$title, " \u00b7 ", id),
    look_for, id)
}

#' One openly licensed figure listed in data/paper_figures.csv: from a paper (doi) or an image collection (link).
paper_figure <- function(figs, id, look_for) {
  row <- as.list(figs[figs$figure_id == id, ])
  if (length(row$figure_id) != 1) stop("figure_id not found exactly once: ", id, call. = FALSE)
  if (isTRUE(!is.na(row$doi) && nzchar(row$doi))) {
    require_fields(row, "legend", id)
    link <- paste0("https://doi.org/", row$doi); shown <- row$doi
  } else {
    require_fields(row, "link", id)
    link <- row$link; shown <- "source page"
  }
  require_fields(row, c("credit", "licence", "licence_url", "image_url"), id)
  figure_html(row$image_url, link, row$legend,
    htmltools::tagList(row$credit, ", ", row$label, ". ", htmltools::tags$a(.noWS = "outside", href = link, shown), " \u00b7 ",
                       htmltools::tags$a(.noWS = "outside", href = row$licence_url, row$licence), ", ", if (is.null(row$changes) || is.na(row$changes)) "unmodified" else row$changes),
    look_for, id)
}
