# AMENDMENT-9, R1: what does replay recall? No value transfer is computed here. Usage: Rscript R/replay_content.R "c(0.5,1,2)"
source("R/build2.R"); for (e in as.list(parse("R/contiguity.R"))) if (is.call(e) && identical(e[[1]], as.name("<-")) && as.character(e[[2]])[1]=="sched1") eval(e)
P <- modifyList(P0, list(homeo=1,nmda=1,lr_p=1e-4)); AD <- eval(parse(text=commandArgs(TRUE)[1]))
f <- function(tr, s) sprintf("build/states2/tr_%s_%d.rds", tr, s)
g <- expand.grid(train=c("blocked","random"), s=101:104, stringsAsFactors=FALSE)
parallel::mclapply(which(!file.exists(f(g$train, g$s))), function(z) saveRDS(run(circuit_init(P,g$s[z]),P,12000,list(),g$s[z],sched=sched1(12000,g$s[z],g$train[z]=="blocked"))$state, f(g$train[z],g$s[z])), mc.cores=4, mc.preschedule=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { st <- readRDS(f(g$train[z],g$s[z])); s <- g$s[z]
  do.call(rbind, lapply(AD, function(a) { o <- run(st,P,600,list(slow=0,hebb=0,dg_plastic=0,sst_plastic=0,rec=1,swr=1,swr_adapt=a),s*10+5,sched=sched1(600,7000+s,FALSE)); y <- o$trials$stim
    M <- sapply(1:4, function(k) colMeans(o$postH[y==k,])); M <- M-rowMeans(M); C <- cor(t(o$swr), M); pa <- c(4,3,2,1)                 # correlation of each replay with each stimulus pattern
    i <- seq_along(y); self <- C[cbind(i,y)]; part <- C[cbind(i,pa[y])]; oth <- (rowSums(C)-self-part)/2
    data.frame(train=g$train[z], seed=s, adapt=a, self=mean(self), partner=mean(part), others=mean(oth), partner_minus_others=mean(part-oth), partner_top=mean(max.col(C)==pa[y])) })) }, mc.cores=4, mc.preschedule=FALSE)
x <- do.call(rbind, r); options(width=160); x <- x[order(x$adapt,x$train),]; print(x, digits=2, row.names=FALSE); print(aggregate(x[4:8], x[c("train","adapt")], mean), digits=2)
