source("../../R/papers.R")
paper <- function(id, lic = "cc by", type = "research-article") list(pmcid = id, pmid = "1", doi = "10.1/x", firstPublicationDate = "2026-10-01",
  title = "A <i>GRN</i> study", journalInfo = list(journal = list(title = "J")), license = lic, pubTypeList = list(pubType = list(type)))
test_that("only reusable, unretracted papers are kept", {
  j <- list(resultList = list(result = list(paper("P1"), paper("P2", "cc by-nc"), paper("P3", type = "Retracted Publication"), paper("P4", "cc0"), paper(NULL))))
  d <- parse_papers(j, "tdp43")
  expect_equal(d$pmcid, c("P1", "P4")); expect_equal(d$title[1], "A GRN study")
  expect_null(parse_papers(list(resultList = list(result = list())), "tdp43"))
})
test_that("a paper found under two topics is listed once, with both", {
  d <- parse_papers(list(resultList = list(result = list(paper("P1")))), "a")
  m <- merge_topics(rbind(d, transform(d, topic = "b")))
  expect_equal(nrow(m), 1); expect_equal(m$topic, "a; b"); expect_true(is.vector(m$topic))
})
test_that("a new search keeps decisions already made", {
  d <- parse_papers(list(resultList = list(result = list(paper("P1"), paper("P4")))), "a")
  log <- cbind(d[1, ], found_on = "x", status = "skipped", used_on_page = NA, reason = "review")
  out <- add_new(log, d)
  expect_equal(out$status, c("skipped", "new")); expect_equal(out$reason[1], "review")
})
test_that("the log has a reason for every decision and names pages that exist", {
  l <- readr::read_csv("../../data/paper_log.csv", col_types = readr::cols(.default = "c"))
  expect_false(anyDuplicated(l$pmcid) > 0); expect_true(all(l$status %in% c("new", "used", "skipped")))
  expect_true(all(!is.na(l$reason[l$status != "new"])))
  pages <- unique(unlist(strsplit(l$used_on_page[l$status == "used"], "; ")))
  expect_true(all(file.exists(file.path("../..", paste0(pages, ".Rmd")))))
})
