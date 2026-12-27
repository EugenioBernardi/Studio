# AMENDMENT-12, P2: readability of the action, versions 2 and 3, seeds 101-104, same 3,000 trials. Usage: Rscript R/mix_readable.R 1|4
MIX <- as.numeric(commandArgs(TRUE)[1]); source("R/build3.R"); dir.create("results/mix_readable", FALSE)
src <- readLines("R/readable_summary.R"); eval(parse(text=src[grep("^ridge", src):(grep("^one <-", src)-1)]))
r <- parallel::mclapply(101:104, function(s) { st <- readRDS(sprintf(if (MIX==1) "build/states2/ABC_%d_4.rds" else "build/states4/mix4_%d_4.rds", s)); o <- run(st, P3, 3000, list(rec=1), s*10+7, sched=make_schedule(3000, 9000+s))
  d <- o$trials; y <- ACT[cbind(d$stim,d$ctx)]; u <- d$tib>10; h <- ((d$block-1)%/%2)%%2; X <- o$postP[,1:NE3]; set.seed(s); Z <- sweep(sweep(X,2,colMeans(X)),2,apply(X,2,sd)+1e-3,"/"); W <- matrix(rnorm(NE3*400),NE3)
  sc <- function(X, y) mean(sapply(0:1, function(k) ridge(X, y, u&h!=k, u&h==k)))
  data.frame(mix=MIX, seed=s, circuit=mean(d$correct[u]), greedy=mean((d$p[u]>.5)==(y[u]==1)), linear=sc(X,y), expansion=sc(pmax(Z%*%W/sqrt(NE3)-.5,0),y), context=sc(o$preP[,1:80], d$ctx-1)) }, mc.cores=2)
if (any(e <- sapply(r, inherits, "try-error"))) stop(r[e][[1]]); write.csv(do.call(rbind,r), sprintf("results/mix_readable/mix%d.csv",MIX), row.names=FALSE)
