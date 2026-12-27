# AMENDMENT-10, step 1: frozen version 2 on new seeds. Usage: Rscript R/confirm2.R 21:40 [name "list(training lesion)"]
# Saves the state after each 12,000-trial stage, so an interrupted run resumes.
source("R/frozen2.R"); a <- commandArgs(TRUE); S <- eval(parse(text=a[1])); nm <- if (length(a) > 1) a[2] else "frozen"; FL <- if (length(a) > 2) eval(parse(text=a[3])) else list(); D <- "results/confirm2"; dir.create(D, FALSE, TRUE); dir.create("build/states3", FALSE, TRUE)
r <- parallel::mclapply(S, function(s) { q <- make_schedule(N_STAGE*K_STAGE, s)
  for (k in 1:K_STAGE) { f <- sprintf("%s/%s_%02d_%d.csv", D, nm, s, k); g <- function(k) sprintf("build/states3/%s_%02d_%d.rds", nm, s, k); if (file.exists(f) && file.exists(g(k))) next
    i <- ((k-1)*N_STAGE+1):(k*N_STAGE); o <- run(if (k == 1) circuit_init(P2, s) else readRDS(g(k-1)), P2, N_STAGE, FL, s*10+k, sched=list(ctx=q$ctx[i], stim=q$stim[i]))
    saveRDS(o$state, g(k)); write.csv(data.frame(cond=nm, seed=s, trials=k*N_STAGE, t(score2(o$trials))), f, row.names=FALSE) } }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
