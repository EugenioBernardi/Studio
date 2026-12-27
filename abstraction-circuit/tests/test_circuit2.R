library(testthat); setwd(rprojroot::find_root("PREREGISTRATION.md", testthat::test_path())); source("R/build2.R")
P <- function(...) modifyList(P0, list(...)); go <- function(p, n=300, fl=list(rec=1), s=5) run(circuit_init(p, s), p, n, fl, s)
test_that("with every fix off, version 2 reproduces version 1 exactly", {
  a <- go(P0); e <- new.env(); f <- tempfile(fileext=".R")
  writeLines(c('source("R/build.R");source("R/task.R");a<-commandArgs(TRUE);p<-modifyList(P0,list(pert_rate=0,lr_p=0,lr_g=.1,m0=1));o<-run(circuit_init(p,5),p,300,list(rec=1),5);saveRDS(o,a[1])'), f)
  g <- tempfile(); system2("Rscript", c(f, g), stdout=FALSE, stderr=FALSE); b <- readRDS(g)
  expect_equal(a$preP, b$preP); expect_equal(a$trials$action, b$trials$action); expect_equal(a$state$sF, b$state$sF) })
test_that("homeostasis: striatal input weight is conserved and thresholds move", {
  p <- P(homeo=1); s0 <- circuit_init(p, 5); o <- run(s0, p, 300, list(), 5); f <- function(s) colSums(matrix(s$sF, 160))
  expect_equal(f(o$state), f(s0), tolerance=1e-6); expect_gt(sd(o$state$thS), 0); expect_false(isTRUE(all.equal(o$state$sF, s0$sF))) })
test_that("NMDA memory: a closed gate holds an active state, and loses it without the current", {
  p <- P(nmda=1, sig_p=.03); s <- circuit_init(p, 5); on <- rep(c(1,0), 40); s$xP[1:80] <- on; s$sN <- on
  a <- run(s, p, 5, list(rec=1, gate_mode=2), 5)$preP[5, 1:80]; b <- run(s, p, 5, list(rec=1, gate_mode=2, nmda=1e-9), 5)$preP[5, 1:80]
  expect_gt(min(a[on == 1]), .5); expect_lt(max(a[on == 0]), .2); expect_lt(max(b), .2) })
test_that("PFC learning keeps Dale's law and total excitatory input", {
  p <- P(lr_p=1e-3); s0 <- circuit_init(p, 5); o <- run(s0, p, 300, list(), 5); W0 <- matrix(s0$W, 200); W <- matrix(o$state$W, 200)
  expect_false(isTRUE(all.equal(W, W0))); expect_true(all(W[,1:160] >= 0)); expect_true(all(W[,161:200] <= 0))
  expect_equal(rowSums(W[,1:160]), rowSums(W0[,1:160]), tolerance=1e-3); expect_true(all(is.finite(W))) })
test_that("arousal averages near 1, follows surprise, and the yoked control breaks the link", {
  p <- P(homeo=1, nmda=1, amy_h=1); a <- go(p, 1500, list())$trials[-(1:300),]; y <- go(p, 1500, list(amy_yoke=1))$trials[-(1:300),]
  expect_equal(mean(a$arousal), 1, tolerance=.2); expect_gt(cor(a$arousal, abs(a$rpe)), .8); expect_lt(abs(cor(y$arousal, abs(y$rpe))), .15); expect_equal(mean(y$arousal), mean(a$arousal), tolerance=.2) })
test_that("each arousal switch changes the circuit", {
  r <- go(P(homeo=1, nmda=1))$preP; for (k in c("amy_h","amy_s","ne_reset")) expect_false(isTRUE(all.equal(go(do.call(P, c(list(homeo=1, nmda=1), setNames(list(1), k))))$preP, r))) })
test_that("negative arousal follows only worse-than-expected outcomes, positive only better", {
  for (v in c(-1, 1)) { a <- go(P(homeo=1, nmda=1, amy_h=1, amy_val=v), 2000, list())$trials[-(1:1000),]; expect_true(all(a$arousal[a$rpe*v < 0] == 0)); expect_gt(min(a$arousal[a$rpe*v > .2]), 0); expect_equal(mean(a$arousal), 1, tolerance=.25) } })
test_that("replay changes only the critic (and its stored value estimates), and only its hippocampal synapses, when later prediction errors cannot see the change (gamma = 0)", {
  P <- modifyList(P0, list(homeo=1,nmda=1,gamma=0)); s <- circuit_init(P,1); sc <- list(ctx=rep(1L,1), stim=0L)
  a <- run(s,P,1,list(),1,sched=sc)$state; b <- run(s,P,1,list(swr=1),1,sched=sc)$state
  same <- setdiff(names(a), c("critic","last","thV")); expect_equal(a[same], b[same]); expect_equal(a$critic$G[1:160], b$critic$G[1:160]); expect_gt(sum(abs(a$critic$G-b$critic$G)), 0) })
test_that("shuffled replay keeps activity values but moves them to other cells", {
  P <- modifyList(P0, list(homeo=1,nmda=1)); s <- circuit_init(P,1); sc <- list(ctx=rep(1L,1), stim=0L)
  a <- run(s,P,1,list(swr=1,rec=1),1,sched=sc)$swr; b <- run(s,P,1,list(swr=1,swr_shuffle=1,rec=1),1,sched=sc)$swr
  expect_equal(sort(a), sort(b)); expect_false(isTRUE(all.equal(a, b))); expect_gt(sum(a>0), 10) })
