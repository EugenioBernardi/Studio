# AMENDMENT-13, 20 seeds. Usage: Rscript R/ti_confirm.R 201:220   (resumes: one file per seed and step)
source("R/ti.R"); S <- eval(parse(text=commandArgs(TRUE)[1])); N <- 12000; D <- "results/ti_confirm"; dir.create(D, FALSE); dir.create("build/states6", FALSE)
TR <- list(intact=list(), hpc_silenced=list(maskH=rep(0,400)), hebb_blocked=list(hebb=0), intermixed=list())
sf <- function(k, s) sprintf("build/states6/%s_%d.rds", k, s); cf <- function(k, s) sprintf("%s/%s_%d.csv", D, k, s)
save1 <- function(k, s, st, extra=list(), flags=list(), rec=FALSE) { p <- ti_probe(st, s, flags, rec); write.csv(p$d, sprintf("%s/probe_%s_%d.csv", D, k, s), row.names=FALSE)
  if (rec) extra <- c(extra, alphaP=ti_alpha(p$C,"P"), alphaH=ti_alpha(p$C,"H")); write.csv(do.call(data.frame, c(list(cond=k, seed=s, t(ti_score(p$d))), extra)), cf(k, s), row.names=FALSE) }
train <- function(s, k) if (!file.exists(cf(k,s))) { o <- ti_run(ti_init(s), ti_train_sched(N, s, k!="intermixed"), TR[[k]], s); saveRDS(o$state, sf(k,s), compress=FALSE); save1(k, s, o$state, list(last2000=mean(tail(o$trials$correct,2000))), TR[[k]], rec=k=="intact") }
testles <- function(s, k) if (!file.exists(cf(k,s))) { st <- readRDS(sf("intact",s)); set.seed(s); m <- rep(1,200); m[sample(160, 80)] <- 0; save1(k, s, st, list(), switch(k, test_hpc=list(maskH=rep(0,400)), test_random=list(maskP=m), test_open=list(gate_mode=1))) }
link <- function(s, k) { b <- if (k=="link_intermixed") "intermixed" else "intact"; fl <- if (k=="link_nohebb") list(hebb=0) else list(); if (file.exists(cf(paste0(k,"_sham"),s))) return()
  st0 <- readRDS(sf(b,s)); set.seed(s); w <- sample(2, 3000, TRUE); st <- st0; n <- 0; c1 <- 0
  repeat { o <- ti_run(st, ids("EF")[w[n+1:100]], fl, s*100+n/100); st <- o$state; n <- n+100; c1 <- mean(o$trials$correct); if (c1 >= .8 || n >= 3000) break; if (n %in% c(100,500) && k=="link") save1(paste0("link_at",n), s, st) }
  save1(k, s, st, list(n=n, reached=c1)); sh <- ti_run(st0, ids("BC")[w[1:n]], fl, s*100+50)$state; save1(paste0(k,"_sham"), s, sh, list(n=n)) }
go <- function(f, ks) { g <- expand.grid(k=ks, s=S, stringsAsFactors=FALSE); r <- mcmapply(function(k, s) tryCatch({ f(s, k); "ok" }, error=function(e) paste(k, s, conditionMessage(e))), g$k, g$s, mc.cores=4, mc.preschedule=FALSE); if (any(r!="ok")) { print(r[r!="ok"]); stop("steps failed") } }
go(train, "intact"); go(testles, c("test_hpc","test_random","test_open")); go(link, "link"); go(train, c("hpc_silenced","hebb_blocked","intermixed")); go(link, c("link_intermixed","link_nohebb")); cat("all done\n")
