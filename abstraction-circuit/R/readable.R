# AMENDMENT-11, step 1: record activity in the trained circuits. Usage: Rscript R/readable.R 21:40
source("R/frozen2.R"); S <- eval(parse(text=commandArgs(TRUE)[1])); dir.create("build/rec", FALSE, TRUE)
r <- parallel::mclapply(S, function(s) { f <- sprintf("build/rec/%02d.rds", s); if (file.exists(f)) return()
  o <- run(readRDS(sprintf("build/states3/frozen_%02d_4.rds", s)), P2, 3000, list(rec=1), s*10+7, sched=make_schedule(3000, 9000+s))
  saveRDS(list(d=o$trials, X=o$postP[,1:160], H=o$preH, preP=o$preP[,1:160]), f, compress=FALSE) }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
