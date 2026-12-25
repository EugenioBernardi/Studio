# The side-by-side viewer: pairs live in data/pairs.csv, one row each. Both images must already be on an atlas page,
# and each pane reuses the "look for" note written there (disease_note replaces it where that note needs its page around it).
page_notes <- function(root = ".") {
  f <- list.files(root, "\\.Rmd$", full.names = TRUE)
  do.call(rbind, lapply(f, \(x) {
    m <- regmatches(s <- paste(readLines(x, encoding = "UTF-8"), collapse = "\n"), gregexpr('[WP]\\("([A-Za-z]+-[0-9A-Za-z-]+)",\\s*"((?:[^"\\\\]|\\\\.)*)"', s, perl = TRUE))[[1]]
    if (length(m)) data.frame(page = sub("\\.Rmd$", "", basename(x)), id = sub('^..."?([A-Za-z]+-[0-9A-Za-z-]+).*', "\\1", sub("^[WP]\\(", "...", m)),
                              note = gsub('\\\\"', '"', sub('(?s)^[WP]\\("[^"]+",\\s*"(.*)"$', "\\1", m, perl = TRUE)))
  }))
}
# `img(id, url)` and `link(page, id)` say how the current build addresses an image and a figure.
viewer_pairs <- function(images, notes, img, link, title, file = "data/pairs.csv") {
  p <- readr::read_csv(file, show_col_types = FALSE)
  need <- c("region", "disease", "normal_id", "normal_page", "disease_id", "disease_page", "compare", "disease_note")
  if (!identical(names(p), need)) stop("wrong columns in the pair file")
  if (anyNA(p[need != "disease_note"])) stop("empty cell in the pair file")
  if (anyDuplicated(p[c("region", "disease")])) stop("a region and disease are paired twice")
  side <- function(id, page) {
    i <- match(id, images$image_id); n <- match(paste(page, id), paste(notes$page, notes$id))
    if (anyNA(i)) stop("image not found: ", paste(id[is.na(i)], collapse = ", "))
    if (anyNA(n)) stop("image is not on the page named: ", paste(id[is.na(n)], page[is.na(n)], collapse = ", "))
    data.frame(img = img(id, images$image_url[i]), note = notes$note[n], more = link(page, id), page = title(page),
               credit = images$credit[i], source = images$source[i], src = images$page_url[i])
  }
  a <- side(p$normal_id, p$normal_page); b <- side(p$disease_id, p$disease_page)
  own <- !is.na(p$disease_note); b$note[own] <- p$disease_note[own]
  data.frame(region = p$region, disease = p$disease, compare = p$compare, a = I(a), b = I(b))
}
json_block <- function(x, id) paste0('<script type="application/json" id="', id, '">', gsub("</", "<\\/", as.character(jsonlite::toJSON(x, dataframe = "rows", na = "null", auto_unbox = TRUE)), fixed = TRUE), "</script>")
