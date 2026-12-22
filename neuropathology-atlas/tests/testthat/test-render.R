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
