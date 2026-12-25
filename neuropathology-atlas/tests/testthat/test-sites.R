source(test_path("../../R/sites.R"))
test_that("links stay inside an artifact when they can and cross over when they must", {
  other <- site_url[["anatomy"]]; main <- site_url[["pathology"]]
  expect_equal(site_href("#staging", "disease-ad", "pathology"), "#disease-ad--staging")
  expect_equal(site_href("disease-psp.html", "disease-ad", "pathology"), "#disease-psp")
  expect_equal(site_href("region-midbrain.html#AL-nigra", "disease-psp", "pathology"), paste0(other, "#region-midbrain--AL-nigra"))
  expect_equal(site_href("region-midbrain.html#AL-nigra", "region-cortex", "anatomy"), "#region-midbrain--AL-nigra")
  expect_equal(site_href("disease-psp.html", "region-midbrain", "anatomy"), paste0(main, "#disease-psp"))
  expect_equal(site_href("basics-tissue.html", "region-cortex", "anatomy"), paste0(main, "#basics-tissue"))
  expect_equal(site_href("index.html", "sources", "anatomy"), "#home")
  expect_equal(site_href("catalogue.html", "region-cortex", "anatomy"), "#catalogue")
  expect_equal(site_href("https://doi.org/10.1/x.html", "disease-ad", "anatomy"), "https://doi.org/10.1/x.html")
})
test_that("self-test links work for several questions at once", {
  expect_equal(unname(site_link(c("region-cortex", "basics-tissue"), c("a", "b"), "anatomy")),
               c("#region-cortex--a", paste0(site_url[["pathology"]], "#basics-tissue--b")))
})
