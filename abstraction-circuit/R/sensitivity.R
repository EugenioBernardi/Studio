# One parameter at a time around the frozen setting, trained from scratch, seeds 1-10, 24,000 trials. The frozen values come from results/confirm.
source("R/frozen.R"); dir.create("results/sensitivity", showWarnings=FALSE, recursive=TRUE)
V <- list(m0=c(.3, 3), eta_h=c(.005, .02), k_h=c(10, 40), tau_gated=c(500, 2000), lr_s=c(.05, .2), lr_g=c(.05, .2), inh=c(1.5, 3))      # metaplasticity, CA3 learning, CA3 sparseness, PFC persistence, striatal and gate learning, PFC inhibition
stopifnot(all(names(V) %in% names(PF))); g <- do.call(rbind, lapply(names(V), function(p) expand.grid(s=1:10, p=p, v=V[[p]], stringsAsFactors=FALSE))); g <- g[order(g$s), ]
r <- mcmapply(function(s, p, v) tryCatch({ f <- sprintf("results/sensitivity/%s_%g_%02d.csv", p, v, s); if (!file.exists(f)) { P <- modifyList(PF, setNames(list(v), p))
  write.csv(data.frame(param=p, value=v, frozen=PF[[p]], seed=s, t(score(run(circuit_init(P, s), P, N_TRAIN, list(), s)$trials))), f, row.names=FALSE) }; "ok" }, error=function(e) paste(p, v, s, conditionMessage(e))), g$s, g$p, g$v, mc.cores=4, mc.preschedule=FALSE)
print(r[r != "ok"]); cat("all done\n")
