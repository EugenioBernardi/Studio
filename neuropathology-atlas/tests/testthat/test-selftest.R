root <- "../.."
pool <- quiz_images(root)
bank <- file.path(root, "data/selftest.csv")
ask <- function(f = bank) selftest_questions(pool, NULL, \(p, i) paste0(p, "#", i), f)
broken <- function(edit) { q <- edit(readr::read_csv(bank, show_col_types = FALSE)); f <- tempfile(fileext = ".csv"); readr::write_csv(q, f, na = ""); f }

test_that("every question is complete and its image is on the page it links to", {
  q <- readr::read_csv(bank, show_col_types = FALSE)
  expect_equal(nrow(ask()), nrow(q))
  on_page <- mapply(\(p, i) any(grepl(paste0(if (startsWith(i, "WU-")) 'W("' else 'P("', i, '"'), readLines(file.path(root, paste0(p, ".Rmd")), warn = FALSE), fixed = TRUE)), q$page, q$image_id)
  expect_equal(q$image_id[!on_page], character())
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
