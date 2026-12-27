# Matched-variance controls, the mixed-selectivity test and the seed-1 repair (CHANGELOG 31). Same trials and seeds as lesions_test.R.
source("R/frozen.R"); source("R/geometry.R"); source("R/axes.R"); args <- commandArgs(TRUE); SEEDS <- if (length(args)) eval(parse(text=args[1])) else 1:20; N <- if (length(args) > 1) as.integer(args[2]) else 3000
DIR <- if (length(args) > 2) args[3] else "results/lesion_test2"; dir.create(DIR, showWarnings=FALSE, recursive=TRUE); W <- c(0,1,1,0,0)
one <- function(s) { st <- readRDS(sprintf("build/states/frozen_%02d.rds", s)); o <- run(st, PF, 1500, list(rec=1), s+8000); d <- o$trials; n <- 2:1500; p <- n-1
  i <- n[d$correct[p] == 1 & d$tib[p] >= 5 & d$tib[n] > 1]; P <- o$preP[i, ]; H <- o$preH[i, ]; a <- context_axis(P, d$stim[i-1], d$ctx[i-1]); b <- context_axis(H, d$stim[i-1], d$ctx[i-1])
  j <- which(d$correct == 1 & d$tib > 5); P2 <- o$postP[j, ]; H2 <- o$postH[j, ]; a2 <- mixed_axes(P2, d$stim[j], d$ctx[j]); b2 <- mixed_axes(H2, d$stim[j], d$ctx[j])
  C1 <- c(colMeans(P), colMeans(H)); C2 <- c(colMeans(P2), colMeans(H2)); ma <- matched_axes(P, a, s); mb <- matched_axes(H, b, s); ma2 <- matched_axes(P2, a2, s); mb2 <- matched_axes(H2, b2, s)
  K <- list(axis_context=list(both(a, b), C1, rep(1,5), c(var_along(P, a), var_along(H, b))), axis_matched=list(both(ma, mb), C1, rep(1,5), c(var_along(P, ma), var_along(H, mb))),
    mixed_component=list(both(a2, b2), C2, W, c(sum(var_along(P2, a2)), sum(var_along(H2, b2)))), mixed_matched=list(both(ma2, mb2), C2, W, c(sum(var_along(P2, ma2)), sum(var_along(H2, mb2)))))
  for (k in names(K)) { f <- sprintf("%s/%s_%02d.csv", DIR, k, s); if (file.exists(f)) next; q <- K[[k]]
    o <- run(st, PF, N, list(rec=1, axis=q[[1]], axis_centre=q[[2]], axis_epochs=q[[3]]), s+5000); d <- o$trials; n <- 2:N; p <- n-1; ok <- d$correct[p] == 1 & d$tib[p] >= 5 & d$ctx[p] == d$ctx[n]
    pr <- prep(o$preP[n, 1:160][ok, ], (d$stim[p]+4*(d$ctx[p]-1))[ok], d$block[p][ok]); G <- if (is.null(pr)) c(NA, NA) else c(decode(pr, NAMED[["context"]]), ccgp(pr, NAMED[["context"]]))
    x <- c(behaviour(d)[c("steady","inference","order2","order3","order4","first")], preP.dec_context=G[1], preP.ccgp_context=G[2], var_pfc=q[[4]][1], var_hpc=q[[4]][2])
    write.csv(data.frame(seed=s, lesion=k, measure=names(x), value=unname(x)), f, row.names=FALSE) } }
r <- mcmapply(function(s) tryCatch({ one(s); "ok" }, error=function(e) paste(s, conditionMessage(e))), SEEDS, mc.cores=4, mc.preschedule=FALSE); print(r[r != "ok"]); cat("all done\n")
