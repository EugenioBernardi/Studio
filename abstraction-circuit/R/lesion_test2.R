# AMENDMENT-10, step 2: lesions at test only, from the trained states of step 1. Usage: Rscript R/lesion_test2.R 21:40
source("R/frozen2.R"); S <- eval(parse(text=commandArgs(TRUE)[1])); D <- "results/lesion2_test"; dir.create(D, FALSE, TRUE)
L <- list(intact=list(), no_plasticity=list(slow=0,hebb=0,dg_plastic=0,sst_plastic=0), no_hebbian=list(hebb=0), no_dopamine=list(slow=0), no_pfc_plasticity=list(pfc_plastic=0), no_hippocampus=list(maskH=rep(0,400)), gates_open=list(gate_mode=1), gates_random=list(gate_mode=3), no_nmda=list(nmda=0))
g <- expand.grid(les=names(L), s=S, stringsAsFactors=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; f <- sprintf("%s/%s_%02d.csv", D, g$les[z], s); if (file.exists(f)) return()
  d <- run(readRDS(sprintf("build/states3/frozen_%02d_4.rds", s)), P2, 3000, L[[g$les[z]]], s*10+7, sched=make_schedule(3000, 9000+s))$trials
  write.csv(data.frame(lesion=g$les[z], seed=s, t(score2(d))), f, row.names=FALSE) }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
