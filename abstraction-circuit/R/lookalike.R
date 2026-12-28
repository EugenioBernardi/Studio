# AMENDMENT-16: positive control. Usage: Rscript R/lookalike.R outdir "data.frame(kind=..., s=...)" [training trials]; kind: look50, look80 (new training) or blocked, random (saved circuits of amendment 15)
source("R/build2.R"); for (e in as.list(parse("R/contiguity.R"))) if (is.call(e) && identical(e[[1]], as.name("<-")) && as.character(e[[2]])[1] %in% c("ccg","sched1")) eval(e)
a <- commandArgs(TRUE); D <- a[1]; g <- eval(parse(text=a[2])); NT <- if (length(a) > 2) as.integer(a[3]) else 12000L; dir.create(D, FALSE, TRUE); dir.create("build/states8", FALSE, TRUE)
P <- modifyList(P0, list(homeo=1,nmda=1,lr_p=1e-4)); OFF <- list(slow=0,hebb=0,dg_plastic=0,sst_plastic=0,rec=1); G <- list(c(0,3),c(1,2)); NE <- 160
alike <- function(st, s, q) { M <- matrix(st$S, ncol=4); set.seed(s+500); for (p in G) { k <- runif(nrow(M)) < q; M[k, p[2]+1] <- M[k, p[1]+1] }; st$S <- as.vector(M); st }
spread <- function(w) c(transfer=((w[[2]][4]-w[[2]][3])+(w[[1]][3]-w[[1]][4]))/2, direct=((w[[2]][1]-w[[2]][2])+(w[[1]][2]-w[[1]][1]))/2)
sim <- function(X, y) { M <- t(sapply(1:4, function(k) colMeans(X[y==k,]))); M <- sweep(M, 2, colMeans(M)); mean(c(sum(M[1,]*M[4,]), sum(M[2,]*M[3,])))/mean(rowSums(M^2)) }
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; kd <- g$kind[z]; f <- sprintf("%s/%s_%d.csv", D, kd, s); if (file.exists(f)) return("done"); q <- c(look50=.5, look80=.8)[kd]
  if (is.na(q)) st <- readRDS(sprintf("build/states2/tr_%s_%d.rds", kd, s)) else { h <- sprintf("build/states8/%s_%d_%d.rds", kd, s, NT); if (!file.exists(h)) saveRDS(run(alike(circuit_init(P,s), s, q), P, NT, list(), s, sched=sched1(NT, s, FALSE))$state, h); st <- readRDS(h) }
  S4 <- matrix(st$S, ncol=4); shared <- mean(c(cor(S4[,1],S4[,4]), cor(S4[,2],S4[,3])))
  T3 <- sched1(1200, 8000+s, FALSE); b <- run(st, P, 1200, OFF, s*10+9, sched=T3); d <- b$trials; i <- 51:1200; y <- d$stim[i]; j <- i[d$correct[i-1]==1]
  base <- data.frame(sensory_cor=shared, sim_hpc=sim(b$postH[i,], y), sim_pfc=sim(b$postP[i,1:NE], y), hpc_code=ccg(b$postH[j,], d$stim[j]-1, G), pfc_code=ccg(b$postP[j,1:NE], d$stim[j]-1, G))
  test <- function(st) run(st, P, 1200, OFF[names(OFF)!="rec"], s*10+9, sched=T3)$trials[i,]; m <- function(t) tapply(t$vstim, factor(t$stim, 1:4), mean)
  v <- lapply(1:2, function(k) { V <- VAL_PAPER; V[k,1] <- 0; set.seed(s+k); n <- run(st,P,400,list(),s*10+k,val=V,sched=list(ctx=rep(1L,400),stim=sample(0:1,400,TRUE)))$state; t <- test(n)
    n$critic$G[-(1:NE)] <- 0; n$critic$N[-(1:NE)] <- 0; u <- test(n); stopifnot(identical(t$action, u$action)); list(v=m(t), p=m(u), h=m(t)-m(u), ok=mean(t$correct)) }); g3 <- function(n) lapply(v, `[[`, n)
  tot <- spread(g3("v")); pp <- spread(g3("p")); hh <- spread(g3("h"))
  write.csv(data.frame(kind=kd, seed=s, transfer=tot[[1]], direct=tot[[2]], transfer_pfc=pp[[1]], direct_pfc=pp[[2]], transfer_hpc=hh[[1]], direct_hpc=hh[[2]], accuracy=mean(sapply(v, `[[`, "ok")), base), f, row.names=FALSE); "done" }, mc.cores=4, mc.preschedule=FALSE)
bad <- which(!sapply(r, identical, "done")); if (length(bad)) { print(r[bad]); quit(status=1) }; cat("all done\n")
