suppressMessages(library(data.table)); source("R/task.R")
p <- rbindlist(lapply(list.files("results/confirm2","_4.csv",full.names=TRUE),fread))[,.(seed,passed=learned)]
ridge <- function(X, y, tr, te) { m <- colMeans(X[tr,]); s <- apply(X[tr,],2,sd)+1e-3; A <- scale(X,m,s); yy <- 2*y-1; best <- -1   # penalty chosen inside the training blocks
  G <- function(i, l) solve(crossprod(A[i,])+l*diag(ncol(A)), crossprod(A[i,], yy[i]-mean(yy[i]))); h <- which(tr); a <- h[seq_len(length(h)/2)]; b <- setdiff(h,a)
  for (l in 10^(0:4)) { q <- mean((A[b,]%*%G(a,l) > 0)==(y[b]==1)); if (q>best) { best <- q; L <- l } }; mean((A[te,]%*%G(h,L)+mean(yy[h]) > 0)==(y[te]==1)) }
one <- function(s) { o <- readRDS(sprintf("build/rec/%02d.rds",s)); d <- o$d; y <- ACT[cbind(d$stim,d$ctx)]; u <- d$tib>10; h <- ((d$block-1)%/%2)%%2; set.seed(s)
  W <- matrix(rnorm(160*400),160); Z <- sweep(sweep(o$X,2,colMeans(o$X)),2,apply(o$X,2,sd)+1e-3,"/")
  E <- pmax(Z%*%W/sqrt(160)-.5, 0); sc <- function(X, yy=y) mean(sapply(0:1, function(k) ridge(X, yy, u&h!=k, u&h==k)))
  tab <- function(X) mean(sapply(0:1, function(k) { tr<-u&h!=k; te<-u&h==k; ok<-0; for(q in 1:4) { a<-tr&d$stim==q; b<-te&d$stim==q; m1<-colMeans(X[a&y==1,]);m0<-colMeans(X[a&y==0,]); w<-(m1-m0)/(apply(X[a,],2,var)+1e-3); ok<-ok+sum((X[b,]%*%w>sum((m1+m0)/2*w))==(y[b]==1)) }; ok/sum(te) }))
  sh <- integer(length(y)); for (q in 1:4) { i<-which(d$stim==q); sh[i]<-sample(y[i]) }
  data.table(seed=s, circuit=mean(d$correct[u]), greedy=mean((d$p[u]>.5)==(y[u]==1)), linear=sc(o$X), expansion=sc(E), stim_known=tab(o$X), linear_E80_160=sc(o$X[,81:160]), shuffled=sc(E, sh)) }
r <- parallel::mclapply(21:40, one, mc.cores=4); if (any(e <- sapply(r, inherits, "try-error"))) stop(r[e][[1]]); x <- merge(rbindlist(r), p, by="seed"); fwrite(x, "results/readable.csv"); print(x[order(circuit)], digits=2)
print(x[, lapply(.SD, mean), by=passed, .SDcols=2:8], digits=3)
f <- x[passed==0]; for (k in c("greedy","linear","expansion","stim_known")) { t <- t.test(f[[k]]-f$circuit); cat("failed seeds,", k, "minus circuit", round(c(t$estimate,t$conf.int),3), " above in", sum(f[[k]]>f$circuit), "of 14\n") }
