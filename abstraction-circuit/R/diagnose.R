# What survives to the pre-stimulus period? Ridge decoding of the previous trial's variables (diagnostic, balanced accuracy)
bdec <- function(X, y) { n <- nrow(X); tr <- seq_len(n) <= n*.6; y <- factor(y); X <- X[, apply(X,2,sd) > 1e-8, drop=FALSE]; X <- scale(X)
  Y <- sapply(levels(y), function(l) 2*(y==l)-1); K <- tcrossprod(X[tr,]); a <- solve(K + diag(ncol(X)*.3, sum(tr)), Y[tr,])
  pr <- levels(y)[max.col(X[!tr,] %*% crossprod(X[tr,], a))]; mean(tapply(pr == y[!tr], y[!tr], mean), na.rm=TRUE) }
diagnose <- function(P, n=2500, seeds=101:104, flags=list(), keep=1200) do.call(rbind, parallel::mclapply(seeds, function(s) {
  o <- run(circuit_init(P,s), P, n, modifyList(list(rec=1), flags), s); i <- (n-keep+1):n; d <- o$trials; q <- i-1
  f <- function(X, a) { r <- c(stim=bdec(X[i,], d$stim[q]), act=bdec(X[i,], d$action[q]), corr=bdec(X[i,], d$correct[q]), conj=bdec(X[i,], interaction(d$stim[q], d$action[q], d$correct[q])), ctx=bdec(X[i,], d$ctx[q])); names(r) <- paste0(a, names(r)); r }
  need <- ACT[cbind(d$stim, d$ctx)][i]
  c(f(o$preP[,1:160], "P."), f(o$preH, "H."), P.need=bdec(o$postP[i,1:160], need), H.need=bdec(o$postH[i,], need), P.now=bdec(o$postP[i,1:160], d$stim[i]), P.nctx=bdec(o$postP[i,1:160], d$ctx[i]), H.nctx=bdec(o$postH[i,], d$ctx[i]), Hact=mean(colMeans(o$preH[i,]>0)>.5)) }, mc.cores=length(seeds))) |> colMeans()
