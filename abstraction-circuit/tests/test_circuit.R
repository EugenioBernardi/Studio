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
test_that("thalamus: switchable, graded, plastic, and replaceable by a replay", {
  a <- run(s0, P0, 60, list(), 4); P1 <- modifyList(P0, list(thal=1)); b <- run(s0, P1, 60, list(), 4)
  expect_identical(a$state$xT, s0$xT); expect_true(all(b$gate >= 0 & b$gate <= 1 + 1e-9)); expect_true(mean(b$gate > .01 & b$gate < .99) > .3)
  expect_false(identical(b$state$gate, s0$gate)); expect_identical(run(s0, P1, 60, list(slow=0), 4)$state$gate, s0$gate)
  expect_true(all(run(s0, P1, 60, list(maskT=rep(0,40)), 4)$gate == 0))
  cl <- matrix(.3, 60, 20); expect_equal(run(s0, P1, 60, list(thal_replay=cl), 4)$gate, cl) })
test_that("no context leak through the thalamus", {
  P1 <- modifyList(P0, list(thal=1)); sc <- make_schedule(40, 9); s2 <- sc; s2$ctx[20:40] <- 3 - s2$ctx[20:40]
  for (P1 in list(P1, modifyList(P1, list(cb=1)))) {
  a <- run(s0, P1, 40, list(rec=1), 4, sched=sc); b <- run(s0, P1, 40, list(rec=1), 4, sched=s2)
  expect_identical(a$postP[1:20,], b$postP[1:20,]); expect_identical(a$gate[1:19,], b$gate[1:19,]); expect_identical(a$gate[20,1:12], b$gate[20,1:12]) } })
test_that("cerebellum: off by default, learns to predict its input, lesionable", {
  P1 <- modifyList(P0, list(thal=1)); P2 <- modifyList(P1, list(cb=1)); a <- run(s0, P1, 60, list(), 4); b <- run(s0, P2, 300, list(), 4)
  expect_identical(a$state$Pk, s0$Pk); expect_false(identical(b$state$Pk, s0$Pk)); expect_true(all(b$state$Cn >= 0))
  fr <- run(s0, P2, 300, list(cb_plastic=0), 4); expect_identical(fr$state$Pk, s0$Pk)
  expect_lt(mean(b$trials$cberr[200:300]), mean(fr$trials$cberr[200:300]))
  z <- run(s0, P2, 60, list(cb=0), 4); expect_identical(z$gate, a$gate) })
test_that("striatum and gates can be frozen separately", {
  a <- run(s0, P0, 60, list(str_plastic=0), 4)$state; b <- run(s0, P0, 60, list(gate_plastic=0), 4)$state
  expect_identical(a$sF, s0$sF); expect_false(identical(a$gate, s0$gate)); expect_identical(b$gate, s0$gate); expect_false(identical(b$sF, s0$sF)) })
test_that("metaplasticity: off by default, slows code change with use, lesionable", {
  P1 <- modifyList(P0, list(m0=1)); a <- run(s0, P0, 100, list(), 4); b <- run(s0, P1, 100, list(), 4)
  expect_identical(run(s0, P1, 100, list(meta=0), 4)$state$Wh, a$state$Wh)
  old <- b$state; for (k in c("mD","mC","mI")) { expect_true(all(b$state[[k]] >= 0) && any(b$state[[k]] > 0)); old[[k]] <- old[[k]] + 1000 }
  move <- function(s, w) sum(abs(run(s, P1, 60, list(), 5)$state[[w]] - s[[w]]))
  for (w in c("Fu","Wh","Wd")) expect_lt(move(old, w), .1*move(b$state, w)) })
test_that("sleep changes only CA3 weights, keeps their strength, and needs no trial information", {
  s1 <- run(s0, P0, 150, list(), 4)$state; z <- sleep_replay(s1, P0, 3); ch <- names(s1)[!mapply(identical, s1, z)]
  expect_setequal(ch, c("Wh","mC")); expect_true(all(z$Wh >= 0)); a <- matrix(s1$Wh, 400); b <- matrix(z$Wh, 400)
  expect_true(all(diag(b)[diag(a)==0] == 0)); r <- sqrt(colSums(b^2))/sqrt(colSums(a^2)); expect_true(all(r <= 1+1e-9)); expect_gt(median(r), .8)
  o <- run(s0, modifyList(P0, list(sleep_every=50)), 120, list(), 4); expect_equal(nrow(o$trials), 120); expect_equal(o$trials$ctx, make_schedule(120, 4)$ctx) })
