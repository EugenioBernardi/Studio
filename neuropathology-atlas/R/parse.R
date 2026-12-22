# Parsers for WashU atlas pages (Zenphoto markup). Pure functions: HTML text in, tibble/list out.

WUSTL_BASE <- "https://neuropathologyatlas.wustl.edu"

squish_na <- function(x) {
  x <- stringr::str_squish(x)
  ifelse(is.na(x) | x == "", NA_character_, x)
}

#' Links to images on one album page, plus the album's page count.
parse_album_page <- function(html) {
  doc <- xml2::read_html(html)
  a <- xml2::xml_find_all(doc, "//a[contains(@href,'image=') and contains(@href,'album=')]")
  links <- unique(tibble::tibble(
    title = xml2::xml_attr(a, "title"),
    page_url = paste0(WUSTL_BASE, xml2::xml_attr(a, "href"))
  ))
  pages <- xml2::xml_attr(xml2::xml_find_all(doc, "//a[contains(@href,'page=') and starts-with(@title,'Page ')]"), "title")
  n <- suppressWarnings(as.integer(sub("Page ", "", pages)))
  list(images = links, n_pages = max(c(1L, n), na.rm = TRUE))
}

#' Title, caption, display-size image URL and stain-independent metadata of one image page.
parse_image_page <- function(html) {
  doc <- xml2::read_html(html)
  img <- xml2::xml_find_first(doc, "//div[@id='image']//img")
  # The caption is everything in #narrow before the first <hr>.
  cap <- xml2::xml_text(xml2::xml_find_all(
    doc, "//div[@id='narrow']//text()[not(preceding::hr[ancestor::div[@id='narrow']]) and not(ancestor::script)]"))
  src <- xml2::xml_attr(img, "src")
  tibble::tibble(
    title = squish_na(xml2::xml_attr(img, "title")),
    caption = squish_na(paste(cap, collapse = " ")),
    image_url = if (is.na(src)) NA_character_ else paste0(WUSTL_BASE, src)
  )
}
