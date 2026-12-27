# AMENDMENT-11, step 2. Every setting is reported.
suppressMessages(library(data.table)); source("R/task.R"); Rcpp::sourceCpp("src/striatum_replay.cpp"); options(width=170)
P <- rbindlist(lapply(list.files("results/confirm2","_4.csv",full.names=TRUE),fread))[,.(seed,passed=learned)]
G <- data.table(rule=c("none","a","a","a","b","b","c","c","c","d","d","a_sharp"), passes=c(0,rep(8,11)), lr=c(0,.03,.1,.3,.1,.1,.1,.3,.3,.1,.3,.1), hebb=c(0,0,0,0,1,2,0,0,0,1,1,0), m0=c(0,0,0,0,0,0,.3,.3,1,.3,.3,0), beta=c(rep(12,11),36))
one <- function(s) { o <- readRDS(sprintf("build/rec/%02d.rds",s)); st <- readRDS(sprintf("build/states3/frozen_%02d_4.rds",s)); d <- o$d; y <- ACT[cbind(d$stim,d$ctx)]; r <- VAL_PAPER[cbind(d$stim,d$ctx)]; h <- ((d$block-1)%/%2)%%2; i0 <- NULL
  rbindlist(lapply(seq_len(nrow(G)), function(j) { z <- sapply(0:1, function(k) unlist(str_replay(o$X, y, r, d$vstim, which(h!=k)-1L, which(d$tib>10&h==k)-1L, st$sF, st$thS, G$passes[j], G$lr[j], G$hebb[j], G$m0[j], G$beta[j], s))); data.table(seed=s, G[j], expected=mean(z[1,]), greedy=mean(z[2,]), circuit=mean(d$correct[d$tib>10])) })) }
r <- parallel::mclapply(21:40, one, mc.cores=4); if (any(e <- sapply(r, inherits, "try-error"))) stop(r[e][[1]]); x <- merge(rbindlist(r), P, by="seed"); fwrite(x, "results/striatum_replay.csv")
ref <- x[rule=="a"&lr==.1, .(seed, ref=expected)]; x <- merge(x, ref, by="seed")
print(x[, .(failed=mean(expected[passed==0]), passed=mean(expected[passed==1]), greedy_failed=mean(greedy[passed==0]), circuit_failed=mean(circuit[passed==0]), vs_a=mean((expected-ref)[passed==0]), better=sum((expected>ref)[passed==0]), ge80=sum(expected>=.8)), by=.(rule,lr,hebb,m0,beta)], digits=3)
