fx <- function(f) paste(readLines(testthat::test_path("fixtures", f), warn = FALSE), collapse = "\n")

test_that("album page yields every image and the page count", {
  r <- parse_album_page(fx("album.html"))
  expect_equal(nrow(r$images), 20)
  expect_equal(r$n_pages, 20L)
  expect_true(all(startsWith(r$images$page_url, "https://neuropathologyatlas.wustl.edu/index.php?album=")))
  expect_true(any(grepl("H%26E", r$images$page_url)))
})

test_that("image page yields the caption only, not camera metadata", {
  r <- parse_image_page(fx("image.html"))
  expect_match(r$caption, "^1C1,2 Hyperphosphorylated ptau")
  expect_match(r$caption, "\\(PHF1 IHC\\)$")
  expect_match(r$image_url, "/cache/.*_595\\.jpg")
})

test_that("an uncaptioned image keeps NA rather than borrowed text", {
  h <- sub("1C1,2 Hyperphosphorylated.*?\\(PHF1 IHC\\)", "", fx("image.html"), perl = TRUE)
  expect_true(is.na(parse_image_page(h)$caption))
})
