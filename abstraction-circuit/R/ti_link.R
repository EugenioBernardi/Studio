# AMENDMENT-13: link to criterion with trial-matched sham. Usage: Rscript R/ti_link.R 101:104 12000
source("R/ti.R"); a <- commandArgs(TRUE); S <- eval(parse(text=a[1])); N <- a[2]; dir.create("results/ti_link", FALSE)
r <- mclapply(S, function(s) { st0 <- readRDS(sprintf("build/states5/ti_%d_%s.rds", s, N)); set.seed(s); w <- sample(2, 3000, TRUE); st <- st0; n <- 0; cv <- NULL
  repeat { o <- ti_run(st, ids("EF")[w[n+1:100]], list(), s*100+n/100); st <- o$state; n <- n+100; cv <- c(cv, mean(o$trials$correct)); if (tail(cv,1) >= .8 || n >= 3000) break }
  sh <- ti_run(st0, ids("BC")[w[1:n]], list(), s*100+50)$state; saveRDS(st, sprintf("build/states5/link_%d.rds", s), compress=FALSE); saveRDS(sh, sprintf("build/states5/sham_%d.rds", s), compress=FALSE)
  f <- function(st, q) { d <- ti_probe(st, s)$d; write.csv(d, sprintf("results/ti_link/%d_%s.csv", s, q), row.names=FALSE); data.frame(seed=s, phase=q, n=n, t(ti_score(d))) }
  list(x=rbind(f(st0,"trained"), f(st,"link"), f(sh,"sham")), cv=cv) }, mc.cores=4)
if (any(e <- sapply(r, inherits, "try-error"))) stop(r[e][[1]]); options(width=150); x <- do.call(rbind, lapply(r, `[[`, "x")); print(x[order(x$phase),], digits=2, row.names=FALSE); print(aggregate(.~phase, x[,-1], mean), digits=3)
for (z in r) cat("E>F by 100 trials:", round(z$cv,2), "\n"); d <- x$cross[x$phase=="link"]-x$cross[x$phase=="sham"]; cat("cross, link minus sham:", round(d,2), "mean", round(mean(d),3), "95% CI", round(t.test(d)$conf.int,3), "\n")
for (q in c("trained","link","sham")) { cat(q, "\n"); d <- do.call(rbind, lapply(S, function(s) read.csv(sprintf("results/ti_link/%d_%s.csv",s,q)))); m <- tapply(d$p, d$pair, mean); M <- matrix(NA,10,10,dimnames=list(IT,IT)); M[cbind(substr(names(m),1,1),substr(names(m),2,2))] <- m; print(round(M,2), na.print="") }
