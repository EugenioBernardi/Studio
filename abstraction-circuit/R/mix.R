# AMENDMENT-12: train version 3. Usage: Rscript R/mix.R 101:104 mix4   (resumes)
MIX <- 4; source("R/build3.R"); a <- commandArgs(TRUE); S <- eval(parse(text=a[1])); tag <- a[2]; D <- file.path("results", tag); dir.create(D, FALSE, TRUE); dir.create("build/states4", FALSE, TRUE)
x <- readLines("R/frozen2.R"); eval(parse(text=x[grep("^boot_mean", x):length(x)]))
r <- parallel::mclapply(S, function(s) { q <- make_schedule(if (s > 100) 60000 else 48000, s); for (k in 1:4) {   # same trials as the version 2 runs of the same seeds
  f <- sprintf("%s/%d_%d.csv", D, s, k); g <- sprintf("build/states4/%s_%d_%d.rds", tag, s, k); if (file.exists(f)) next
  st <- if (k == 1) circuit_init(P3, s) else readRDS(sprintf("build/states4/%s_%d_%d.rds", tag, s, k-1))
  i <- ((k-1)*12000+1):(k*12000); o <- run(st, P3, 12000, list(), s*10+k, sched=list(ctx=q$ctx[i], stim=q$stim[i])); saveRDS(o$state, g, compress=FALSE); write.csv(data.frame(seed=s, trials=k*12000, t(score2(o$trials))), f, row.names=FALSE) } }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
