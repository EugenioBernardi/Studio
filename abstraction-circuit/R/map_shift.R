# Predictive map: does the hippocampal code move more when transitions change than when only reward changes?
# 6,000 further trials with all learning on, then one common probe with learning off (same trials, original rule), so only stored changes count.
source("R/frozen.R"); source("R/axes.R"); args <- commandArgs(TRUE); SEEDS <- if (length(args)) eval(parse(text=args[1])) else 1:20; N <- if (length(args) > 1) as.integer(args[2]) else 6000
DIR <- if (length(args) > 2) args[3] else "results/map_shift"; dir.create(DIR, showWarnings=FALSE, recursive=TRUE); OFF <- list(slow=0, hebb=0, dg_plastic=0, sst_plastic=0, rec=1)
cyc <- function(n, seed) { q <- make_schedule(n, seed); set.seed(seed+1); u <- runif(n) < .8; for (t in 2:n) if (u[t]) q$stim[t] <- (q$stim[t-1]+1) %% 4; q }        # A-B-C-D-A on 80% of trials
one <- function(s) { f <- sprintf("%s/%02d.csv", DIR, s); if (file.exists(f)) return(); st <- readRDS(sprintf("build/states/frozen_%02d.rds", s)); a <- s+9000
  go <- function(seed, val=VAL_PAPER, sched=make_schedule(N, a)) { x <- run(st, PF, N, list(), seed, val, sched); o <- run(x$state, PF, 2000, OFF, s+9500); d <- o$trials
    pat <- function(X) { m <- sapply(1:8, function(k) colMeans(X[d$stim+4*(d$ctx-1) == k, , drop=FALSE])); c(m - rowMeans(m)) }; list(H=pat(o$postH), P=pat(o$postP[, 1:160]), steady=mean(x$trials$correct[x$trials$tib > 10 & seq_len(N) > N/2])) }
  R <- list(base=go(a), noise=go(a+100), transitions=go(a, sched=cyc(N, a)), reward=go(a, val=VAL_PAPER[, 2:1]))      # noise: same trials, new noise = floor
  z <- do.call(rbind, lapply(c("noise","transitions","reward"), function(k) data.frame(seed=s, change=k, area=c("H","P"), shift=c(1-cor(R$base$H, R[[k]]$H), 1-cor(R$base$P, R[[k]]$P)), steady=R[[k]]$steady))); write.csv(z, f, row.names=FALSE) }
r <- mcmapply(function(s) tryCatch({ one(s); "ok" }, error=function(e) paste(s, conditionMessage(e))), SEEDS, mc.cores=4, mc.preschedule=FALSE); print(r[r != "ok"]); cat("all done\n")
