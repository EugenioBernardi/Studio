# Lesions present throughout learning: 24,000 trials from scratch, seeds 1-20, same schedule as the confirmation run. Compare with results/confirm (frozen).
source("R/frozen.R"); dir.create("results/lesion_learn", showWarnings=FALSE, recursive=TRUE)
LL <- list(dopamine_blocked=list(FL=list(slow=0)), hebb_blocked=list(FL=list(hebb=0)), gate_random=list(FL=list(gate_mode=3)), gate_closed=list(FL=list(gate_mode=2)), hpc_silenced=list(FL=list(maskH=rep(0, 400))),
  dentate_fixed=list(FL=list(dg_plastic=0)), theta_off=list(FL=list(theta=0)), interneuron_fixed=list(FL=list(sst_plastic=0)), linear_striatum=list(FL=list(msn=0)), pfc_plastic_on=list(P=list(pert_rate=3, lr_p=1e-4)),
  gate_open=list(FL=list(gate_mode=1)), full_reversal=list(val=VAL_FULL))
g <- expand.grid(s=1:20, k=names(LL), stringsAsFactors=FALSE)
r <- mcmapply(function(s, k) tryCatch({ f <- sprintf("results/lesion_learn/%s_%02d.csv", k, s); if (!file.exists(f)) { L <- LL[[k]]; P <- modifyList(PF, if (is.null(L$P)) list() else L$P)
  d <- run(circuit_init(P, s), P, N_TRAIN, if (is.null(L$FL)) list() else L$FL, s, if (is.null(L$val)) VAL_PAPER else L$val)$trials; write.csv(data.frame(lesion=k, seed=s, t(score(d))), f, row.names=FALSE) }; "ok" },
  error=function(e) paste(s, k, conditionMessage(e))), g$s, g$k, mc.cores=4, mc.preschedule=FALSE); print(r[r != "ok"]); cat("all done\n")
