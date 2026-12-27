library(testthat); if (basename(getwd()) == "tests") setwd(".."); source("R/build.R"); source("R/task.R"); source("R/geometry.R"); set.seed(4)
cond <- rep(1:8, each=60); st <- (cond-1) %% 4 + 1; cx <- (cond-1) %/% 4 + 1; N <- 60; r <- function(k) matrix(rnorm(k*N), k)
bl <- (cx-1) + 2*((seq_along(cond)-1) %% 60 %/% 5) ; noise <- matrix(rnorm(480*N), 480)
add <- r(4)[st, ]*.8 + r(2)[cx, ]*.8 + noise; rnd <- r(8)[cond, ]*.8 + noise; ctx <- r(2)[cx, ]*.8 + noise
test_that("35 dichotomies; the named ones are context, action, value", { expect_equal(nrow(DICH), 35); expect_equal(length(unique(NAMED)), 3); expect_setequal(DICH[NAMED["context"], ], 1:4) })
test_that("additive code: context decodable and abstract, action not linearly available", { g <- geometry(add, cond, bl); expect_gt(g["ccgp_context"], .95); expect_lt(g["dec_action"], .65) })
test_that("random high-dimensional code: everything decodable, nothing abstract", { g <- geometry(rnd, cond, bl); expect_gt(g["shattering"], .95); expect_gt(g["min_dich"], .9); expect_lt(abs(g["ccgp_context"]-g["null_context"]), .25) })
test_that("context-only code: context abstract, low shattering", { g <- geometry(ctx, cond, bl); expect_gt(g["ccgp_context"], .95); expect_lt(g["shattering"], .65) })
test_that("noise and shuffled labels sit at chance", { g <- geometry(noise, cond, bl); expect_lt(abs(g["dec_context"]-.5), .1); expect_lt(abs(geometry(rnd, cond, bl)["shuffled_dec"]-.5), .1) })
test_that("slow block-wise drift alone does not look like context", {
  g <- geometry(matrix(rnorm(40*N), 40)[bl+1, ]*1.5 + noise, cond, bl); expect_lt(abs(g["dec_context"]-.5), .2); expect_lt(abs(g["ccgp_context"]-.5), .2) })
test_that("error test: same code gives same score; code lost on errors is detected", {
  ok <- rep(c(TRUE,TRUE,TRUE,FALSE), 120); e <- error_test(ctx, cond, bl, ok); expect_gt(e["ccgp_error"], .95); X <- ctx; X[!ok, ] <- noise[!ok, ]
  e <- error_test(X, cond, bl, ok); expect_gt(e["ccgp_correct"], .95); expect_lt(e["ccgp_error"], .7) })
