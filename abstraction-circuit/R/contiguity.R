# AMENDMENT-7: does an abstract group code follow temporal contiguity without reward relevance? Usage: Rscript R/contiguity.R seeds outdir [n] ["list(name=list(flag=0))" lesions during training]
source("R/build2.R"); a <- commandArgs(TRUE); S <- eval(parse(text=a[1])); D <- a[2]; n <- if (length(a) > 2) as.integer(a[3]) else 12000; dir.create(D, FALSE, TRUE)
P <- modifyList(P0, list(homeo=1,nmda=1,lr_p=1e-4)); GR <- list(time=list(c(0,3),c(1,2)), action=list(c(0,2),c(1,3)), value=list(c(0,1),c(2,3)))   # rule fixed at context 1
sched1 <- function(n, seed, blocked) { set.seed(seed); if (!blocked) return(list(ctx=rep(1L,n), stim=sample(0:3, n, TRUE)))
  len <- sample(50:70, ceiling(n/50)+1, TRUE); g <- rep(rep(1:2, length.out=length(len)), len)[1:n]; list(ctx=rep(1L,n), stim=ifelse(runif(n) < .5, c(0,1)[g], c(3,2)[g])) }
# diagonal linear decoder: one member of each group, tested on the other two; balanced over the two test stimuli
ccg <- function(X, p, G) mean(apply(expand.grid(1:2, 1:2), 1, function(k) { i <- G[[1]][k[1]]; j <- G[[2]][k[2]]; i2 <- G[[1]][3-k[1]]; j2 <- G[[2]][3-k[2]]
  m1 <- colMeans(X[p==i,]); m2 <- colMeans(X[p==j,]); v <- (apply(X[p==i,],2,var)+apply(X[p==j,],2,var))/2+1e-3; w <- (m1-m2)/v; h <- sum((m1+m2)/2*w)
  (mean(X[p==i2,] %*% w > h) + mean(X[p==j2,] %*% w < h))/2 }))
L <- if (length(a) > 3) eval(parse(text=a[4])) else list(intact=list())
g <- expand.grid(train=c("blocked","random"), les=names(L), s=S, stringsAsFactors=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; f <- sprintf("%s/%s_%s_%d.csv", D, g$les[z], g$train[z], s); if (file.exists(f)) return()
  o <- run(circuit_init(P, s), P, n, L[[g$les[z]]], s, sched=sched1(n, s, g$train[z]=="blocked"))
  pr <- run(o$state, P, 2400, list(rec=1, slow=0, hebb=0, dg_plastic=0, sst_plastic=0), s*10+9, sched=sched1(2400, 7000+s, FALSE)); d <- pr$trials
  t <- 101:2400; t <- t[d$correct[t-1] == 1]; p <- d$stim[t-1]-1; stopifnot(all(0:3 %in% p), all(p %in% 0:3)); saveRDS(list(preH=pr$preH[t,], preP=pr$preP[t,1:80], p=p), sprintf("build/states2/ct_%s_%s_%d.rds", g$les[z], g$train[z], s)); A <- list(hpc=pr$preH[t,], pfc=pr$preP[t,1:80]); w <- tail(seq_len(n), 3000)
  v <- unlist(lapply(A, function(X) sapply(GR, function(G) ccg(X, p, G)))); write.csv(data.frame(lesion=g$les[z], train=g$train[z], seed=s, steady=mean(o$trials$correct[w]), probe=mean(d$correct), minn=min(table(factor(p, 0:3))), t(v)), f, row.names=FALSE) }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
x <- do.call(rbind, lapply(list.files(D, "csv$", full.names=TRUE), read.csv)); options(width=200); print(x, digits=3)
b <- x[x$train=="blocked",]; q <- x[x$train=="random",]; b <- b[order(b$lesion,b$seed),]; q <- q[order(q$lesion,q$seed),]
k <- c("hpc.time","pfc.time","hpc.action","pfc.action","hpc.value","pfc.value"); m <- as.matrix(b[k])-as.matrix(q[k]); cat("blocked - random, per seed\n"); print(data.frame(lesion=b$lesion, seed=b$seed, round(m,3))); print(aggregate(round(m,3), list(lesion=b$lesion), mean), digits=3); print(aggregate(x[c("steady","hpc.time","pfc.time")], x[c("train","lesion")], mean), digits=3)
