test_that("the reference file has no broken characters or stray markup", {
  l <- readLines("../../references.bib", encoding = "UTF-8")
  expect_true(all(validUTF8(l)))
  expect_equal(grep("\uFFFD|</?(i|b|sup|sub|scp|em)>", l, value = TRUE), character())
})
