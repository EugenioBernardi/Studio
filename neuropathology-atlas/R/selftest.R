# The self-test: questions live in data/selftest.csv, one row each.
# Every image a question may use, with its own credit: the WashU catalogue and the paper and Allen figures.
quiz_images <- function(root = ".") {
  read <- \(f) readr::read_csv(file.path(root, "data", f), show_col_types = FALSE)
  w <- read("wustl_images.csv"); p <- read("paper_figures.csv")
  rbind(data.frame(image_id = w$image_id, image_url = w$image_url, page_url = w$page_url,
                   credit = "Image courtesy of Robert Schmidt", source = "WashU atlas"),
        data.frame(image_id = p$figure_id, image_url = p$image_url,
                   page_url = ifelse(is.na(p$link), paste0("https://doi.org/", p$doi), p$link), credit = p$credit, source = p$label))
}
# Returns one row per question with the image, source link and atlas link filled in.
# `img` and `link` say how the current build addresses an image and a figure on a page.
selftest_questions <- function(catalogue, img, link, file = "data/selftest.csv") {
  q <- readr::read_csv(file, show_col_types = FALSE)
  need <- c("set", "image_id", "page", "question", "answer", "wrong_1", "wrong_2", "wrong_3", "why")
  if (!all(need %in% names(q))) stop("missing column in the question file")
  if (anyNA(q[need])) stop("empty cell in the question file")
  choices <- as.matrix(q[c("answer", "wrong_1", "wrong_2", "wrong_3")])
  if (any(apply(choices, 1, anyDuplicated) > 0)) stop("a question repeats a choice")
  if (anyDuplicated(q$image_id)) stop("an image is used twice")
  i <- match(q$image_id, catalogue$image_id)
  if (anyNA(i)) stop("image not found: ", paste(q$image_id[is.na(i)], collapse = ", "))
  data.frame(id = q$image_id, set = q$set, q = q$question, a = q$answer,
             w1 = q$wrong_1, w2 = q$wrong_2, w3 = q$wrong_3, why = q$why,
             img = if (is.null(img)) catalogue$image_url[i] else img(q$image_id),
             src = catalogue$page_url[i], credit = catalogue$credit[i], source = catalogue$source[i], more = link(q$page, q$image_id))
}
# The questions as a JSON script element; "</" is escaped so that no text can close it early.
selftest_data <- function(q) {
  j <- gsub("</", "<\\/", as.character(jsonlite::toJSON(q, dataframe = "rows")), fixed = TRUE)
  paste0('<script type="application/json" id="selftest-data">', j, "</script>")
}
