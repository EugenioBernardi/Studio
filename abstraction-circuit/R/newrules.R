# AMENDMENT-14: new stimuli (A1, A2) and a third rule (B) in the trained, frozen version 1 circuits. Usage: Rscript R/newrules.R seeds outdir [scale=1] [untrained]
source("R/frozen.R"); a <- commandArgs(TRUE); S <- eval(parse(text=a[1])); D <- a[2]; SC <- if (length(a) > 2) as.numeric(a[3]) else 1; UNTR <- length(a) > 3; dir.create(D, FALSE, TRUE); dir.create("build/states7", FALSE, TRUE)
FZ <- list(slow=0, hebb=0, dg_plastic=0, sst_plastic=0); CODES <- list(hebb=0, dg_plastic=0, sst_plastic=0)
A6 <- rbind(ACT, c(1,0), c(0,1)); V6 <- rbind(VAL_PAPER, c(1,1), c(1,1)); A3 <- cbind(ACT, c(1,1,0,0)); V3 <- cbind(VAL_PAPER, c(0,0,0,1))
MAJ <- as.numeric(rowMeans(A3) > .5); CONF <- A3 != MAJ                         # conflict items: the right answer is not the majority answer
go <- function(st, sched, A, V, fl, seed) { o <- circuit_run(st, PF, as.integer(sched$ctx), as.integer(sched$stim), A, V, fl, seed); o$trials <- annotate_trials(o$trials); o }
add_stim <- function(st, s) { set.seed(90000+s); st$S <- c(st$S, as.numeric(runif(80) < .3)); st }
blocks <- function(n, seed, k) { set.seed(seed); len <- sample(50:70, ceiling(n/50)+1, TRUE); b <- integer(length(len)); b[1] <- sample(k, 1); for (i in 2:length(b)) b[i] <- if (k == 2) 3-b[i-1] else sample(setdiff(1:k, b[i-1]), 1); rep(b, len)[1:n] }
sched6 <- function(n, seed, only=0) { cx <- blocks(n, seed, 2); s <- sample(0:5, n, TRUE); if (only) { w <- cx != only; s[w] <- sample(0:3, sum(w), TRUE) }; list(ctx=cx, stim=s) }
sched3 <- function(n, seed) { cx <- blocks(n, seed, 3); list(ctx=cx, stim=sample(0:3, n, TRUE)) }
lateb <- function(d) d[d$block > max(d$block)*.6, ]
cross <- function(d, new=TRUE) { r <- lapply(split(d, d$block), function(b) { if (b$stim[1] > 4 || b$block[1] == 1) return(NULL)      # first new stimulus after only old ones since the switch; comparison: first other old stimulus
  i <- if (new) which(b$stim > 4)[1] else which(b$stim <= 4 & b$stim != b$stim[1] & b$rep == 0)[1]; if (is.na(i)) NULL else c(b$correct[i], b$tib[i]) }); m <- do.call(rbind, r); if (is.null(m)) c(NA, NA, 0) else c(colMeans(m), nrow(m)) }
dec2 <- function(X, y, Xt, yt) { m1 <- colMeans(X[y==1,]); m2 <- colMeans(X[y==2,]); v <- (apply(X[y==1,],2,var)+apply(X[y==2,],2,var))/2+1e-3; w <- (m1-m2)/v; h <- sum((m1+m2)/2*w); p <- drop(Xt %*% w) > h; (mean(p[yt==1])+mean(!p[yt==2]))/2 }
scoreA <- function(d) { z <- lateb(d); q <- z[z$tib > 10, ]; n <- nrow(d); e <- d[seq_len(min(n, 2000)), ]; x <- cross(z); y <- cross(z, FALSE)
  c(new_steady=mean(q$correct[q$stim > 4]), old_steady=mean(q$correct[q$stim <= 4]), cross=x[1], cross_tib=x[2], cross_n=x[3], cross_old=y[1], new_early=mean(e$correct[e$stim > 4]), old_early=mean(e$correct[e$stim <= 4])) }
scoreB <- function(d) { z <- lateb(d); q <- z[z$tib > 10, ]; cf <- CONF[cbind(q$stim, q$ctx)]; i <- inference(z); ci <- CONF[cbind(i$stim, i$ctx)]; set.seed(1); b <- boot_mean(tapply(i$correct[ci], i$block[ci], mean)); r <- sapply(1:3, function(k) mean(q$correct[q$ctx == k]))
  f <- d[seq_len(min(nrow(d), 12000)), ]; w <- cut(seq_len(nrow(d)), 6, labels=FALSE); cd <- CONF[cbind(d$stim, d$ctx)] & d$tib > 10; r3 <- d$ctx == 3 & d$tib > 10; f12 <- lateb(f); f12 <- f12[f12$tib > 10, ]
  c(rule1=r[1], rule2=r[2], rule3=r[3], conf_steady=mean(q$correct[cf]), inference=mean(i$correct), conf_inf=mean(i$correct[ci]), conf_lo=b[1], conf_hi=b[2], inf3=mean(i$correct[i$ctx == 3]), learned3=as.numeric(min(r) >= .8 && b[1] > .5),
    at12_conf=mean(f12$correct[CONF[cbind(f12$stim, f12$ctx)]]), at12_rule3=mean(f12$correct[f12$ctx == 3]), setNames(sapply(1:6, function(k) mean(d$correct[w == k & cd])), paste0("conf_t", 1:6)), setNames(sapply(1:6, function(k) mean(d$correct[w == k & r3])), paste0("rule3_t", 1:6))) }
per_stim <- function(sched, A, V, seed, lr=.5, beta=6) { set.seed(seed); Q <- matrix(0, nrow(A), 2); n <- length(sched$ctx); st <- k <- rp <- ac <- integer(n); r <- -1     # reference learner, not a circuit
  for (t in 1:n) { s <- if (r >= 0) r else sched$stim[t]; rp[t] <- r >= 0; c <- sched$ctx[t]; x <- as.integer(runif(1) < 1/(1+exp(-beta*(Q[s+1,2]-Q[s+1,1])))); ok <- x == A[s+1,c]; rw <- ok && V[s+1,c] > 0; Q[s+1,x+1] <- Q[s+1,x+1]+lr*((if (rw) 1 else if (ok) 0 else -.5)-Q[s+1,x+1]); r <- if (!ok && V[s+1,c] == 0) s else -1; st[t] <- s+1L; k[t] <- ok; ac[t] <- x }
  annotate_trials(data.frame(ctx=sched$ctx, stim=st, action=ac, correct=k, rep=rp)) }
trained <- function(s) if (UNTR) circuit_init(PF, s) else readRDS(sprintf("build/states/frozen_%02d.rds", s))
reopen <- function(st) { for (k in c("mD","mC","mI")) st[[k]] <- 0*st[[k]]; st }
N <- function(n) as.integer(n*SC)
JOB <- list(
  A1=function(s) { h <- if (s %% 2) 1 else 2; o <- go(add_stim(trained(s), s), sched6(N(4000), s+11000, h), A6, V6, list(), s+11000); p <- go(o$state, sched6(N(2000), s+12000), A6, V6, FZ, s+12000)$trials; p <- p[p$block > 1 & p$tib > 10, ]; nw <- p$stim > 4
    c(taught=mean(p$correct[nw & p$ctx == h]), untaught=mean(p$correct[nw & p$ctx != h]), old=mean(p$correct[!nw])) },
  A2_intact=function(s) { o <- go(add_stim(trained(s), s), sched6(N(8000), s+13000), A6, V6, list(), s+13000); saveRDS(o$state, sprintf("build/states7/A2_%s%02d.rds", if (UNTR) "smoke" else "", s))
    p <- go(o$state, sched6(N(2000), s+14000), A6, V6, c(FZ, rec=1), s+14000); d <- p$trials; k <- d$tib > 5; nw <- d$stim > 4; g <- function(X) dec2(X[k & !nw, ], d$ctx[k & !nw], X[k & nw, ], d$ctx[k & nw]); half <- d$block %% 4 < 2; w <- function(X) dec2(X[k & !nw & half, ], d$ctx[k & !nw & half], X[k & !nw & !half, ], d$ctx[k & !nw & !half])
    c(scoreA(o$trials), pfc_cross=g(p$postP[, 1:160]), hpc_cross=g(p$postH), pfc_within=w(p$postP[, 1:160]), hpc_within=w(p$postH)) },
  A2_codes=function(s) scoreA(go(add_stim(trained(s), s), sched6(N(8000), s+13000), A6, V6, CODES, s+13000)$trials),
  A2_slow=function(s) scoreA(go(add_stim(trained(s), s), sched6(N(8000), s+13000), A6, V6, list(slow=0), s+13000)$trials),
  A2_all=function(s) scoreA(go(add_stim(trained(s), s), sched6(N(8000), s+13000), A6, V6, FZ, s+13000)$trials),
  A2_naive=function(s) scoreA(go(add_stim(circuit_init(PF, s), s), sched6(N(8000), s+13000), A6, V6, list(), s+13000)$trials),
  A2_perstim=function(s) scoreA(per_stim(sched6(N(8000), s+13000), A6, V6, s)),
  B_intact=function(s) { o <- go(trained(s), sched3(N(24000), s+15000), A3, V3, list(), s+15000); saveRDS(o$state, sprintf("build/states7/B_%s%02d.rds", if (UNTR) "smoke" else "", s)); scoreB(o$trials) },
  B_reopen=function(s) scoreB(go(reopen(trained(s)), sched3(N(24000), s+15000), A3, V3, list(), s+15000)$trials),
  B_naive=function(s) scoreB(go(circuit_init(PF, s), sched3(N(24000), s+15000), A3, V3, list(), s+15000)$trials),
  B_codes=function(s) scoreB(go(trained(s), sched3(N(12000), s+15000), A3, V3, CODES, s+15000)$trials),
  B_slow=function(s) scoreB(go(trained(s), sched3(N(12000), s+15000), A3, V3, list(slow=0), s+15000)$trials),
  B_perstim=function(s) scoreB(per_stim(sched3(N(24000), s+15000), A3, V3, s)))
g <- expand.grid(s=S, k=names(JOB), stringsAsFactors=FALSE)
r <- mcmapply(function(s, k) tryCatch({ f <- sprintf("%s/%s_%02d.csv", D, k, s); if (!file.exists(f)) { x <- JOB[[k]](s); write.csv(data.frame(cond=k, seed=s, measure=names(x), value=unname(x)), f, row.names=FALSE) }; "ok" }, error=function(e) paste(s, k, conditionMessage(e))), g$s, g$k, mc.cores=4, mc.preschedule=FALSE)
bad <- r[r != "ok"]; if (length(bad)) print(bad) else cat("all done\n")
