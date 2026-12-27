# Version 2, fixes added one at a time (AMENDMENT-5). One file per run; finished runs are skipped. Usage: Rscript R/ladder.R set
source("R/build2.R"); n <- 24000; dir.create("results/v2_tuning", FALSE)
SETS <- list(ladder=list(A=list(homeo=1), B=list(nmda=1), AB=list(homeo=1,nmda=1), ABC=list(homeo=1,nmda=1,lr_p=1e-4)),
  set2=lapply(list(inhib=list(inh=5,g_hp=2), hold=list(nmda_rel=.2), gain=list(beta_s=24), inhib_gain=list(inh=5,g_hp=2,beta_s=24)), function(v) c(list(homeo=1,nmda=1,lr_p=1e-4), v)),
  amy=lapply(list(amyH=list(amy_h=1), amyS=list(amy_s=1), reset=list(ne_reset=1), amyAll=list(amy_h=1,amy_s=1,ne_reset=1)), function(v) c(list(homeo=1,nmda=1,lr_p=1e-4), v)))
SETS$valence <- list(amyH_neg=list(amy_h=1,amy_val=-1), reset_neg=list(ne_reset=1,amy_val=-1), amyAll_neg=list(amy_h=1,amy_s=1,ne_reset=1,amy_val=-1), amyAll_pos=list(amy_h=1,amy_s=1,ne_reset=1,amy_val=1))
SETS$valence <- lapply(SETS$valence, function(v) c(list(homeo=1,nmda=1,lr_p=1e-4), v)); SETS$valence_yoked <- lapply(SETS$valence, function(v) c(v, list(FL=list(amy_yoke=1)))); names(SETS$valence_yoked) <- paste0(names(SETS$valence), "_yoked")
SETS$yoked <- lapply(SETS$amy, function(v) c(v, list(FL=list(amy_yoke=1)))); names(SETS$yoked) <- paste0(names(SETS$amy), "_yoked")
SETS$actor <- list(amyA=list(amy_s=1,amy_critic=0), amyA_neg=list(amy_s=1,amy_val=-1,amy_critic=0)); SETS$actor <- lapply(SETS$actor, function(v) c(list(homeo=1,nmda=1,lr_p=1e-4), v))
SETS$actor <- c(SETS$actor, setNames(lapply(SETS$actor, function(v) c(v, list(FL=list(amy_yoke=1)))), paste0(names(SETS$actor), "_yoked")))
L <- SETS[[commandArgs(TRUE)[1]]]; g <- expand.grid(k=names(L), s=101:104, stringsAsFactors=FALSE)
x <- parallel::mclapply(seq_len(nrow(g)), function(z) {
  f <- sprintf("results/v2_tuning/%s_%d.csv", g$k[z], g$s[z]); if (file.exists(f)) return(NULL)
  v <- L[[g$k[z]]]; fl <- if (is.null(v$FL)) list() else v$FL; v$FL <- NULL; P <- modifyList(P0, v); o <- run(circuit_init(P, g$s[z]), P, n, fl, g$s[z]); d <- o$trials
  b <- behaviour(d[d$block > max(d$block)*.6, ]); fifth <- tapply(d$correct, cut(seq_len(n), 5, labels=FALSE), mean)
  r <- data.frame(cfg=g$k[z], seed=g$s[z], t(round(b, 4)), t(setNames(round(fifth, 3), paste0("q", 1:5))), pfc_change=mean(abs(o$state$W-circuit_init(P, g$s[z])$W)))
  write.csv(r, paste0(f, ".tmp"), row.names=FALSE); file.rename(paste0(f, ".tmp"), f) }, mc.cores=4, mc.preschedule=FALSE)
a <- do.call(rbind, lapply(list.files("results/v2_tuning", "csv$", full.names=TRUE), read.csv)); options(width=200)
print(a, digits=3); print(aggregate(cbind(steady, inference, order2) ~ cfg, a, function(v) round(mean(v), 3)))
