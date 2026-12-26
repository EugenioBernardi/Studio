library(testthat); if (basename(getwd()) == "tests") setwd(".."); source("R/build.R"); source("R/task.R")
s0 <- circuit_init(P0, 101); W0 <- matrix(s0$W, 200); o <- run(s0, P0, 300, list(rec=1), 101); W1 <- matrix(o$state$W, 200)
test_that("Dale's law, sparsity and finiteness hold before and after learning", {
  for (W in list(W0, W1)) { expect_true(all(W[,1:160] >= 0)); expect_true(all(W[,161:200] <= 0)); expect_true(all(is.finite(W))) }
  expect_identical(W0 != 0, W1 != 0); expect_equal(mean(W0 != 0), .2, tolerance=.05); expect_false(identical(W0, W1)) })
test_that("runs are deterministic", expect_identical(run(s0, P0, 60, list(), 5)$trials, run(s0, P0, 60, list(), 5)$trials))
test_that("freezing works", {
  a <- run(s0, P0, 100, list(slow=0, hebb=0), 3)$state
  for (k in c("W","Whp","Wh","aG","aN","gate","critic","Win")) expect_identical(a[[k]], s0[[k]])
  b <- run(s0, P0, 100, list(slow=0), 3)$state; expect_identical(b$aG, s0$aG); expect_false(identical(b$Wh, s0$Wh)) })
test_that("a hidden switch changes nothing until the first outcome after it", {
  sc <- make_schedule(80, 7); A <- B <- sc; A$ctx <- rep(1L, 80); B$ctx <- rep(1:2, c(50, 30))
  a <- run(s0, P0, 80, list(rec=1), 9, sched=A); b <- run(s0, P0, 80, list(rec=1), 9, sched=B)
  for (m in c("preP","postP","preH","postH")) expect_identical(a[[m]][1:51,], b[[m]][1:51,])
  expect_identical(a$trials$p[1:51], b$trials$p[1:51]); expect_false(identical(a$preP[52,], b$preP[52,])) })
test_that("task is crossed and balanced", for (v in list(VAL_PAPER, VAL_FULL))
  expect_equal(nrow(unique(cbind(rep(1:2, each=4), c(ACT), c(v)))), 8))
test_that("inference metric: relearner < .5, perfect inference = 1", {
  sc <- make_schedule(5000, 1); n <- 5000; q <- ACT[,1]; d1 <- d2 <- data.frame(ctx=sc$ctx, stim=sc$stim+1, rep=0, correct=0)
  bel <- 1
  for (t in 1:n) { s <- sc$stim[t]+1; ok <- q[s] == ACT[s, sc$ctx[t]]; d1$correct[t] <- ok; if (!ok) q[s] <- 1-q[s]
    ok2 <- bel == sc$ctx[t]; d2$correct[t] <- ok2; bel <- sc$ctx[t] }
  expect_equal(behaviour(annotate_trials(d1))[["inference"]], 0); expect_equal(behaviour(annotate_trials(d2))[["inference"]], 1) })
test_that("each hippocampal mechanism has a working lesion switch", {
  x <- run(s0, P0, 60, list(slow=0), 4)
  expect_identical(run(s0, P0, 60, list(slow=0, dg_plastic=0), 4)$state$Fu, s0$Fu); expect_false(identical(x$state$Fu, s0$Fu))
  for (f in list(list(theta=0), list(k_dg=400), list(sig_dg=0), list(maskH=rep(0,400))))
    expect_false(identical(run(s0, P0, 60, modifyList(list(slow=0), f), 4)$state$xP, x$state$xP)) })
test_that("hippocampal output is excitatory only", expect_true(all(o$state$Whp >= 0) && all(o$state$Wh >= 0)))
