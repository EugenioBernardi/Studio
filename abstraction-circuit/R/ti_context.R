# Exploratory: is the new fact held as a separate context? Probe the linked circuits after 3 old-pair trials or after 3 E>F trials.
source("R/ti.R"); old <- which(DISP$adj); ef <- ids("EF"); r <- do.call(rbind, mclapply(101:104, function(s) { st <- readRDS(sprintf("build/states5/link_%d.rds", s)); set.seed(s)
  do.call(rbind, lapply(c("old","EF"), function(w) do.call(rbind, lapply(c(rep(ef,12), old), function(d) { p <- ti_run(st, c(sample(if (w=="old") old else ef, 3, TRUE), d), FROZEN, sample(1e6,1))$trials$p[4]; data.frame(seed=s, after=w, probe=if (d %in% ef) "EF" else "old pairs", p=if (TI_ACT[d]==1) p else 1-p) })))) }, mc.cores=4))
print(round(tapply(r$p, list(paste(r$probe,"after",r$after), r$seed), mean),2)); print(round(tapply(r$p, paste(r$probe,"after",r$after), mean),3))
