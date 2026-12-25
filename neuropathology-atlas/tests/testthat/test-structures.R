dir <- "../../data/structures"
copy <- function() { d <- tempfile(); dir.create(d); file.copy(list.files(dir, full.names = TRUE), d); d }
test_that("every structure has a fact, and every parent is in the list", {
  x <- structure_index(dir)
  expect_equal(nrow(x), nrow(readr::read_csv(file.path(dir, "structures.csv"), show_col_types = FALSE)))
  expect_false(anyNA(x$f)); expect_true(all(nchar(x$f) > 15)); expect_true(all(x$t %in% names(fact_types)))
  expect_equal(sum(is.na(x$u)), 1); expect_true(all(x$u[-1] < seq_len(nrow(x))[-1] - 1))
  expect_true(all(file.exists(file.path("../..", paste0(unique(na.omit(x$p)), ".Rmd")))))
})
test_that("a structure is linked to the page that covers it", {
  x <- structure_index(dir); p <- setNames(x$p, x$a)
  expect_equal(unname(p[c("EC", "SNC", "CL", "CIC", "DGUsg", "mtt")]), c("region-hippocampus", "region-midbrain", "region-thalamus", "region-midbrain", "region-hippocampus", "region-limbic"))
})
test_that("a missing or unknown structure stops the build", {
  d <- copy(); f <- file.path(d, "facts-1-cortex.txt"); l <- readLines(f)
  writeLines(l[-1], f); expect_error(structure_index(d), "no fact for: NP")
  writeLines(c(l, "ZZZ|P|Something about nothing."), f); expect_error(structure_index(d), "unknown structure: ZZZ")
  writeLines(c(l, "NP|X|Something about nothing."), f); expect_error(structure_index(d), "bad fact line")
})
test_that("each source has a DOI and a stated fit, and is the only one for its fact", {
  d <- copy(); f <- file.path(d, "sources.csv"); l <- readLines(f)
  writeLines(c(l[1], sub(",(full|part),", ",maybe,", l[2])), f); expect_error(structure_index(d), "fit must be")
  writeLines(c(l[1], "EC,not-a-doi,1,full,abstract"), f); expect_error(structure_index(d), "bad DOI for: EC")
  writeLines(c(l[1], sub(",(paper|abstract)$", ",skimmed", l[2])), f); expect_error(structure_index(d), "read must be")
  writeLines(c(l, l[2]), f); expect_error(structure_index(d), "two sources")
  x <- structure_index(dir); q <- setNames(x$q, x$a); expect_equal(unname(q[c("EC", "GPe")]), c(NA, 1L))
  r <- setNames(x$r, x$a); expect_equal(unname(r[c("SC", "HTHma")]), c(1L, NA))
})
