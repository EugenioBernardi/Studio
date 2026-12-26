# One tuning configuration = parameter set on tuning seeds 101-104. Every call is appended to results/tuning_log.csv.
source("R/build.R"); source("R/task.R"); library(parallel)
tune <- function(id, ch=list(), n=8000, seeds=101:104, note="") {
  P <- modifyList(P0, ch)
  r <- do.call(rbind, mclapply(seeds, function(s) {
    o <- run(circuit_init(P, s), P, n, list(), s); d <- o$trials
    q <- cut(seq_len(n), 4, labels=FALSE); late <- d[q >= 3, ]; b <- behaviour(late)
    # diagnostic only: ridge decoding of context from pre-stimulus activity in 800 later trials, plasticity off
    o2 <- run(o$state, P, 800, list(rec=1, slow=0), s+500); i <- 1:800; k <- o2$trials$tib > 3; tr <- i <= 400 & k; te <- i > 400 & k
    dec <- function(X) { X <- scale(X); X[is.na(X)] <- 0; y <- 2*o2$trials$ctx-3; K <- tcrossprod(X[tr,]); a <- solve(K+diag(ncol(X)*.5, sum(tr)), y[tr]); mean(sign(X[te,]%*%crossprod(X[tr,], a)) == y[te]) }
    c(seed=s, tapply(d$correct[d$tib>10], q[d$tib>10], mean), b[c("steady","inference","inf_lo","order2","first")], decP=dec(o2$preP[,1:160]), decH=dec(o2$preH)) }, mc.cores=4))
  colnames(r)[2:5] <- paste0("q", 1:4)
  out <- data.frame(id=id, r, n=n, change=paste(names(ch), unlist(ch), sep="=", collapse=" "), note=note)
  f <- "results/tuning_log.csv"; write.table(out, f, sep=",", row.names=FALSE, col.names=!file.exists(f), append=file.exists(f))
  print(cbind(id=id, round(as.data.frame(r), 2))); invisible(out)
}
