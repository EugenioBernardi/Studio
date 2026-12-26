root <- "../.."
pool <- quiz_images(root)
bank <- file.path(root, "data/selftest.csv")
ask <- function(f = bank) selftest_questions(pool, NULL, \(p, i = NULL) paste0(p, if (!is.null(i)) paste0("#", i)), f, root)
broken <- function(edit) { q <- edit(readr::read_csv(bank, show_col_types = FALSE)); f <- tempfile(fileext = ".csv"); readr::write_csv(q, f, na = ""); f }

test_that("every question is complete, and links to its figure or, for an image on no page, to a page", {
  q <- readr::read_csv(bank, show_col_types = FALSE)
  expect_equal(nrow(ask()), nrow(q))
  expect_equal(ask()$on, grepl("#", ask()$more)); expect_true(all(ask()$on[!startsWith(q$image_id, "WU-")]))
  expect_equal(on_page("disease-ad", c("WU-c77be71f", "WU-none"), root), c(TRUE, FALSE))
})
test_that("the question never contains its own answer", {
  q <- ask(); expect_equal(q$id[mapply(\(a, s) grepl(tolower(a), tolower(s), fixed = TRUE), q$a, q$q)], character())
})
test_that("a bad question stops the build", {
  expect_error(ask(broken(\(q) { q$wrong_1[1] <- q$answer[1]; q })), "repeats a choice")
  expect_error(ask(broken(\(q) { q$why[2] <- NA; q })), "empty cell")
  expect_error(ask(broken(\(q) { q$image_id[3] <- "WU-none"; q })), "image not found")
  expect_error(ask(broken(\(q) { q$image_id[2] <- q$image_id[1]; q })), "used twice")
})
test_that("question text cannot close the data element", {
  expect_no_match(sub("</script>$", "", selftest_data(data.frame(q = "a</script>b"))), "</script>", fixed = TRUE)
})
test_that("each image carries the credit of its own source", {
  q <- ask(); wu <- startsWith(q$id, "WU-")
  expect_equal(unique(q$credit[wu]), "Image courtesy of Robert Schmidt")
  expect_equal(unique(q$credit[startsWith(q$id, "AL-")]), "Image credit: Allen Institute")
  expect_false(anyNA(q[c("credit", "source", "src", "img")]))
})
