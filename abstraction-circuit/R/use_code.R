# AMENDMENT-15: does value spread along the time-made group code? Usage: Rscript R/use_code.R seeds outdir
source("R/build2.R"); for (e in as.list(parse("R/contiguity.R"))) if (is.call(e) && identical(e[[1]], as.name("<-")) && as.character(e[[2]])[1] %in% c("ccg","sched1")) eval(e)
a <- commandArgs(TRUE); S <- eval(parse(text=a[1])); D <- a[2]; dir.create(D, FALSE, TRUE); dir.create("build/states2", FALSE, TRUE)
P <- modifyList(P0, list(homeo=1,nmda=1,lr_p=1e-4)); OFF <- list(slow=0,hebb=0,dg_plastic=0,sst_plastic=0); FZ <- list(hebb=0,dg_plastic=0,sst_plastic=0); G <- list(c(0,3),c(1,2)); SW <- list(swr=1,swr_adapt=1)
ARM <- list(none=list(), replay=SW, shuffled=c(SW, swr_shuffle=1), stable=FZ, stable_replay=c(FZ, SW)); f <- function(tr, s) sprintf("build/states2/tr_%s_%d.rds", tr, s)
g <- expand.grid(train=c("blocked","random"), s=S, stringsAsFactors=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; tr <- g$train[z]; o <- sprintf("%s/%s_%d.csv", D, tr, s); if (file.exists(o)) return("done")
  if (!file.exists(f(tr,s))) { q <- run(circuit_init(P,s), P, 12000, list(), s, sched=sched1(12000,s,tr=="blocked")); saveRDS(q$state, f(tr,s)) }
  st <- readRDS(f(tr,s)); T3 <- sched1(1200, 8000+s, FALSE); b <- run(st, P, 1200, c(OFF,rec=1), s*10+9, sched=T3); d <- b$trials; i <- 51:1200; i <- i[d$correct[i-1]==1]
  code <- data.frame(hpc_code=ccg(b$postH[i,], d$stim[i]-1, G), pfc_code=ccg(b$postP[i,1:160], d$stim[i]-1, G), base_acc=mean(d$correct[-(1:50)])); rm(b)
  x <- do.call(rbind, lapply(names(ARM), function(m) { v <- lapply(1:2, function(k) { V <- VAL_PAPER; V[k,1] <- 0; set.seed(s+k); q <- run(run(st,P,400,ARM[[m]],s*10+k,val=V,sched=list(ctx=rep(1L,400),stim=sample(0:1,400,TRUE)))$state,P,1200,OFF,s*10+9,sched=T3)$trials[-(1:50),]; list(v=tapply(q$vstim, factor(q$stim,1:4), mean), ok=mean(q$correct)) })
    w <- lapply(v, `[[`, "v"); data.frame(arm=m, train=tr, seed=s, transfer=((w[[2]][4]-w[[2]][3])+(w[[1]][3]-w[[1]][4]))/2, direct=((w[[2]][1]-w[[2]][2])+(w[[1]][2]-w[[1]][1]))/2, accuracy=mean(sapply(v, `[[`, "ok")), code) }))
  write.csv(x, o, row.names=FALSE); "done" }, mc.cores=4, mc.preschedule=FALSE)
bad <- which(!sapply(r, identical, "done")); if (length(bad)) { print(r[bad]); quit(status=1) }; cat("all done\n")
