cat1 <- tibble::tibble(image_id = "WU-1", title = "T <b>", caption = "Source words & more", credit = "Image courtesy of Robert Schmidt",
  licence = "x", page_url = "https://e.org/?a=1&image=H%26E.jpg", image_url = "https://e.org/i.jpg")
test_that("a figure carries caption, credit and link, escaped", {
  h <- as.character(atlas_figure(cat1, "WU-1", "tufts"))
  expect_match(h, "Source words &amp; more", fixed = TRUE)
  expect_match(h, "Image courtesy of Robert Schmidt", fixed = TRUE)
  expect_match(h, "a=1&amp;image=H%26E.jpg", fixed = TRUE)
  expect_match(h, "T &lt;b&gt;", fixed = TRUE)
})
test_that("no credit or unknown id stops the build", {
  bad <- cat1; bad$credit <- NA
  expect_error(atlas_figure(bad, "WU-1", "x"), "missing credit")
  expect_error(atlas_figure(cat1, "WU-2", "x"), "not found")
})
test_that("an uncaptioned image is shown without a quotation", {
  n <- cat1; n$caption <- NA_character_
  expect_no_match(as.character(atlas_figure(n, "WU-1", "x")), "blockquote")
})

fig1 <- tibble::tibble(figure_id = "PF-x", credit = "A. Author, Commons", label = "copy", doi = NA_character_, licence = "CC BY-SA 3.0",
  licence_url = "https://l.org", image_url = "https://e.org/i.jpg", legend = NA_character_, link = "https://e.org/page")
test_that("a figure from an image collection links to its page and keeps its licence", {
  h <- as.character(paper_figure(fig1, "PF-x", "see"))
  expect_match(h, 'href="https://e.org/page"', fixed = TRUE)
  expect_match(h, "CC BY-SA 3.0", fixed = TRUE)
  expect_match(h, "unmodified", fixed = TRUE)
  expect_no_match(h, "doi.org|blockquote")
})
test_that("a changed image says what was changed", {
  a <- fig1; a$changes <- "cropped, scale bar added"
  h <- as.character(paper_figure(a, "PF-x", "see"))
  expect_match(h, "cropped, scale bar added", fixed = TRUE)
  expect_no_match(h, "unmodified")
})
test_that("a figure with neither doi nor link, or a paper figure without a legend, stops the build", {
  n <- fig1; n$link <- NA; expect_error(paper_figure(n, "PF-x", "see"), "missing link")
  p <- fig1; p$doi <- "10.1/x"; expect_error(paper_figure(p, "PF-x", "see"), "missing legend")
})
