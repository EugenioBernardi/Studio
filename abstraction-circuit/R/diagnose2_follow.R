# DIAGNOSIS-2.md, follow-up. Usage: Rscript R/diagnose2_follow.R 21:40
source("R/frozen2.R"); S <- eval(parse(text=commandArgs(TRUE)[1])); D <- "results/diagnose2_follow"; dir.create(D, FALSE, TRUE)
g <- expand.grid(c=c("current_removed","sharp_choice"), s=S, stringsAsFactors=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; k <- g$c[z]; f <- sprintf("%s/%s_%02d.csv", D, k, s); if (file.exists(f)) return()
  d <- run(readRDS(sprintf("build/states3/frozen_%02d_4.rds", s)), if (k=="sharp_choice") modifyList(P2, list(beta_s=36)) else P2, 3000, if (k=="current_removed") list(nmda=1e-9) else list(), s*10+7, sched=make_schedule(3000, 9000+s))$trials
  a <- ACT[cbind(d$stim, d$ctx)]; pr <- ifelse(a==1, d$p, 1-d$p); u <- d$tib > 10
  write.csv(data.frame(cond=k, seed=s, t(score2(d)), lapse=mean(!d$correct[u] & pr[u]>.5)), f, row.names=FALSE) }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
