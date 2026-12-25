source(test_path("../../R/links.R"))
test_that("rendered links become links inside the one artifact", {
  expect_equal(page_href("#staging", "disease-ad"), "#disease-ad--staging")
  expect_equal(page_href("disease-psp.html", "disease-ad"), "#disease-psp")
  expect_equal(page_href("region-midbrain.html#AL-nigra", "disease-psp"), "#region-midbrain--AL-nigra")
  expect_equal(page_href("index.html", "sources"), "#home")
  expect_equal(page_href("https://doi.org/10.1/x.html", "disease-ad"), "https://doi.org/10.1/x.html")
})
test_that("self-test links work for several questions at once", {
  expect_equal(page_link(c("region-cortex", "basics-tissue"), c("a", "b")), c("#region-cortex--a", "#basics-tissue--b"))
})
test_that("anatomy and pathology are told apart by page name", {
  expect_equal(section_of(c("region-limbic", "disease-ad", "basics-stains")), c("anatomy", "pathology", "pathology"))
})
