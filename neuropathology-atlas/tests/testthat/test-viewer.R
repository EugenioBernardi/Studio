root <- "../.."
pic <- quiz_images(root); notes <- page_notes(root); csv <- file.path(root, "data/pairs.csv")
ask <- function(f = csv) viewer_pairs(pic, notes, \(id, url) url, \(p, i) paste0(p, "#", i), \(p) p, f)
broken <- function(edit) { p <- edit(readr::read_csv(csv, show_col_types = FALSE)); f <- tempfile(fileext = ".csv"); readr::write_csv(p, f, na = ""); f }

test_that("every pair is complete, on its page and has a healthy and a diseased side", {
  p <- ask(); raw <- readr::read_csv(csv, show_col_types = FALSE)
  expect_equal(nrow(p), nrow(raw))
  expect_false(anyNA(p$a$note) || anyNA(p$b$note) || anyNA(p$a$src) || anyNA(p$b$src))
  expect_equal(raw$normal_id[raw$normal_id %in% raw$disease_id], character())
  expect_true(all(grepl("^WU-|^AL-|^PF-", raw$normal_id)))
})
test_that("a bad pair stops the build", {
  expect_error(ask(broken(\(p) { p$disease_id[1] <- "WU-none"; p })), "image not found")
  expect_error(ask(broken(\(p) { p$disease_page[1] <- "disease-hd"; p })), "not on the page")
  expect_error(ask(broken(\(p) { p$compare[2] <- NA; p })), "empty cell")
  expect_error(ask(broken(\(p) rbind(p, p[1, ]))), "paired twice")
})
test_that("a note with quotation marks is read whole", {
  d <- tempfile(); dir.create(d); writeLines('W("WU-1a", "It says \\"no\\", twice.")', file.path(d, "disease-x.Rmd"))
  expect_equal(page_notes(d), data.frame(page = "disease-x", id = "WU-1a", note = 'It says "no", twice.'))
})
