# Exploratory, after the pilot of AMENDMENT-8: how much of the stimulus-period code is shared within a group? Usage: Rscript R/transfer_why.R
source("R/build2.R"); for (e in as.list(parse("R/contiguity.R"))) if (is.call(e) && identical(e[[1]], as.name("<-")) && as.character(e[[2]])[1] == "sched1") eval(e)
P <- modifyList(P0, list(homeo=1,nmda=1,lr_p=1e-4))
r <- parallel::mclapply(101:104, function(s) { o <- run(circuit_init(P, s), P, 12000, list(), s, sched=sched1(12000, s, TRUE)); saveRDS(o$state, sprintf("build/states2/tr_blocked_%d.rds", s))
  b <- run(o$state, P, 1200, list(slow=0,hebb=0,dg_plastic=0,sst_plastic=0,rec=1), s*10+9, sched=sched1(1200, 8000+s, FALSE)); i <- 51:1200; st <- b$trials$stim[i]
  f <- function(X) { M <- t(sapply(1:4, function(k) colMeans(X[st==k,]))); M <- sweep(M, 2, colMeans(M)); h <- rbind(group=c(1,-1,-1,1), action=c(1,-1,1,-1), value=c(1,1,-1,-1))/2; v <- rowSums((h %*% M)^2); c(v/sum(v), similarity=mean(c(sum(M[1,]*M[4,]), sum(M[2,]*M[3,])))/mean(rowSums(M^2))) }
  data.frame(seed=s, area=c("hpc","pfc"), round(rbind(f(b$postH[i,]), f(b$postP[i,1:160])), 3)) }, mc.cores=4)
print(do.call(rbind, r), row.names=FALSE)
