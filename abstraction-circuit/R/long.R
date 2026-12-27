# Version 2 with all fixes (ABC), 60,000 trials in stages of 12,000; state saved and codes probed after each stage. Usage: Rscript R/long.R name "list(...)"
source("R/build2.R"); a <- commandArgs(TRUE); nm <- a[1]; P <- modifyList(P0, c(list(homeo=1,nmda=1,lr_p=1e-4), if (length(a) > 1) eval(parse(text=a[2])))); K <- 5; n <- 12000
dir.create("results/v2_long", FALSE); dir.create("build/states2", FALSE)
dec <- function(X, y, b) { te <- ((b-1) %/% 2) %% 2 == 1; tr <- !te; m1 <- colMeans(X[tr & y==1,]); m2 <- colMeans(X[tr & y==2,]); v <- apply(X[tr,], 2, var)+1e-3; w <- (m1-m2)/v; h <- sum((m1+m2)/2*w); mean((X[te,] %*% w > h) == (y[te]==1)) }   # held-out blocks
r <- parallel::mclapply(101:104, function(s) { f <- sprintf("results/v2_long/%s_%d.csv", nm, s); if (file.exists(f)) return()
  S <- make_schedule(n*K, s); st <- circuit_init(P, s); out <- NULL
  for (k in 1:K) { i <- ((k-1)*n+1):(k*n); q <- list(ctx=S$ctx[i], stim=S$stim[i]); o <- run(st, P, n, list(), s*10+k, sched=q); st <- o$state; b <- behaviour(o$trials)
    pr <- run(st, P, 2000, list(rec=1), s*10+9, sched=make_schedule(2000, 5000+s)); d <- pr$trials; g <- d$tib > 10; e <- function(X) dec(X[g,], d$ctx[g], d$block[g])
    out <- rbind(out, data.frame(cfg=nm, seed=s, trials=k*n, t(round(b, 3)), ctxP=e(pr$preP[,1:80]), ctxPstim=e(pr$postP[,1:160]), ctxH=e(pr$preH), maintOn=mean(pr$preP[,1:80] > .4), open=mean(pr$gate), sdp=sd(d$p)))
    saveRDS(st, sprintf("build/states2/%s_%d_%d.rds", nm, s, k)); write.csv(out, paste0(f, ".part"), row.names=FALSE) }
  file.rename(paste0(f, ".part"), f) }, mc.cores=4, mc.preschedule=FALSE)
x <- do.call(rbind, lapply(list.files("results/v2_long", "csv$", full.names=TRUE), read.csv)); options(width=220)
print(x[, c("cfg","seed","trials","steady","inference","order2","ctxP","ctxPstim","ctxH","maintOn","open","sdp")], digits=3)
