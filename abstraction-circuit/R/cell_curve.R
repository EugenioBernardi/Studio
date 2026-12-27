# Exploratory: how readable is the needed action from random subsets of PFC excitatory cells (same share of maintenance and input cells)?
src <- readLines("R/readable_summary.R"); eval(parse(text=src[seq_len(grep("^one <-", src)-1)])); stopifnot(exists("ridge"))
one <- function(s) { o <- readRDS(sprintf("build/rec/%02d.rds",s)); d <- o$d; y <- ACT[cbind(d$stim,d$ctx)]; u <- d$tib>10; h <- ((d$block-1)%/%2)%%2; set.seed(s); Z <- sweep(sweep(o$X,2,colMeans(o$X)),2,apply(o$X,2,sd)+1e-3,"/")
  sc <- function(X) mean(sapply(0:1, function(k) ridge(X, y, u&h!=k, u&h==k)))
  rbindlist(lapply(c(20,40,80,120,160), function(n) rbindlist(lapply(seq_len(if (n==160) 1 else 3), function(i) { c0 <- c(sample(80,n/2), 80+sample(80,n/2)); W <- matrix(rnorm(n*400),n)
    data.table(seed=s, n=n, linear=sc(o$X[,c0]), expansion=sc(pmax(Z[,c0]%*%W/sqrt(n)-.5,0))) })))) }
r <- parallel::mclapply(21:40, one, mc.cores=4); if (any(e <- sapply(r, inherits, "try-error"))) stop(r[e][[1]])
x <- merge(rbindlist(r)[, .(linear=mean(linear), expansion=mean(expansion)), by=.(seed,n)], p, by="seed"); fwrite(x, "results/cell_curve.csv"); print(x[, .(linear=mean(linear), expansion=mean(expansion)), by=.(passed,n)][order(passed,n)], digits=3)
f <- dcast(x[passed==0], seed~n, value.var="expansion"); t <- t.test(f[["160"]]-f[["80"]]); cat("failed seeds, expansion, 160 minus 80 cells", round(c(t$estimate,t$conf.int),3), "\n")
