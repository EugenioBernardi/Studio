# DIAGNOSIS-2.md. Usage: Rscript R/diagnose2.R 21:40. Same states, trials and seeds as R/lesion_test2.R
source("R/frozen2.R"); S <- eval(parse(text=commandArgs(TRUE)[1])); D <- "results/diagnose2"; dir.create(D, FALSE, TRUE)
fold <- function(X, y, b, u) { out <- rep(NA, length(y)); h <- ((b-1) %/% 2) %% 2   # context margin for every trial, from a decoder trained on the other blocks
  for (k in 0:1) { tr <- u & h != k; m1 <- colMeans(X[tr & y==1,]); m2 <- colMeans(X[tr & y==2,]); w <- (m1-m2)/(apply(X[tr,], 2, var)+1e-3); out[h==k] <- (X[h==k,] %*% w - sum((m1+m2)/2*w))/(sum((m1-m2)*w)/2) }
  out*ifelse(y==1, 1, -1) }                                                            # > 0: right context
g <- expand.grid(c=c("intact","no_nmda"), s=S, stringsAsFactors=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; f <- sprintf("%s/%s_%02d.csv", D, g$c[z], s); if (file.exists(f)) return()
  o <- run(readRDS(sprintf("build/states3/frozen_%02d_4.rds", s)), P2, 3000, if (g$c[z]=="no_nmda") list(rec=1,nmda=0) else list(rec=1), s*10+7, sched=make_schedule(3000, 9000+s))
  d <- o$trials; u <- d$tib > 10
  d$mH <- fold(o$preH, d$ctx, d$block, u); d$mP <- fold(o$preP[,1:80], d$ctx, d$block, u); d$mPs <- fold(o$postP[,1:160], d$ctx, d$block, u)
  d$open <- rowMeans(o$gate); d$dens <- rowMeans(o$preP[,1:80] > .1)
  a <- ACT[cbind(d$stim, d$ctx)]; d$pright <- ifelse(a==1, d$p, 1-d$p)
  write.csv(cbind(cond=g$c[z], seed=s, d[,c("block","tib","ctx","stim","correct","rep","pright","mH","mP","mPs","open","dens","rpe")]), f, row.names=FALSE) }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
