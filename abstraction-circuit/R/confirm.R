# Confirmation on seeds 1-20: frozen circuit, and the same circuit without metaplasticity. Each run is saved as it finishes.
source("R/frozen.R"); dir.create("results/confirm", showWarnings=FALSE, recursive=TRUE); dir.create("build/states", showWarnings=FALSE, recursive=TRUE)
g <- expand.grid(seed=1:20, cond=c("frozen","no_meta"), stringsAsFactors=FALSE)
invisible(mclapply(seq_len(nrow(g)), function(z) { s <- g$seed[z]; k <- g$cond[z]; f <- sprintf("results/confirm/%s_%02d.csv", k, s); if (file.exists(f)) return(NULL)
  o <- run(circuit_init(PF, s), PF, N_TRAIN, if (k == "no_meta") list(meta=0) else list(), s); d <- o$trials
  if (k == "frozen") saveRDS(o$state, sprintf("build/states/frozen_%02d.rds", s))
  saveRDS(d[,c("ctx","stim","action","correct","reward","rep","block","tib")], sprintf("build/states/trials_%s_%02d.rds", k, s))
  write.csv(data.frame(cond=k, seed=s, t(score(d)), t(setNames(tapply(d$correct, cut(seq_len(nrow(d)), 12, labels=FALSE), mean), paste0("t", 1:12)))), f, row.names=FALSE) }, mc.cores=4, mc.preschedule=FALSE))
