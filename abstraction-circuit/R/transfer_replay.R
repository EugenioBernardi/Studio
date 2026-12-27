# AMENDMENT-9: does awake replay during revaluation carry value to the unseen partner? Usage: Rscript R/transfer_replay.R seeds outdir
# Needs trained states build/states2/tr_<train>_<seed>.rds; missing ones are trained first (12,000 trials).
source("R/build2.R"); for (e in as.list(parse("R/contiguity.R"))) if (is.call(e) && identical(e[[1]], as.name("<-")) && as.character(e[[2]])[1]=="sched1") eval(e)
a <- commandArgs(TRUE); S <- eval(parse(text=a[1])); D <- a[2]; dir.create(D, FALSE, TRUE); dir.create("build/states2", FALSE, TRUE)
P <- modifyList(P0, list(homeo=1,nmda=1,lr_p=1e-4)); OFF <- list(slow=0,hebb=0,dg_plastic=0,sst_plastic=0)
ARM <- list(none=list(), replay=list(swr=1,swr_adapt=1), shuffled=list(swr=1,swr_adapt=1,swr_shuffle=1)); f <- function(tr,s) sprintf("build/states2/tr_%s_%d.rds", tr, s)
h <- expand.grid(train=c("blocked","random"), s=S, stringsAsFactors=FALSE); need <- which(!file.exists(f(h$train,h$s)))
invisible(parallel::mclapply(need, function(z) saveRDS(run(circuit_init(P,h$s[z]),P,12000,list(),h$s[z],sched=sched1(12000,h$s[z],h$train[z]=="blocked"))$state, f(h$train[z],h$s[z])), mc.cores=4, mc.preschedule=FALSE))
g <- expand.grid(arm=names(ARM), train=c("blocked","random"), s=S, stringsAsFactors=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; o <- sprintf("%s/%s_%s_%d.csv", D, g$arm[z], g$train[z], s); if (file.exists(o)) return(); st <- readRDS(f(g$train[z],s)); T3 <- sched1(1200,8000+s,FALSE)
  v <- lapply(1:2, function(k) { V <- VAL_PAPER; V[k,1] <- 0; set.seed(s+k); q <- run(run(st,P,400,ARM[[g$arm[z]]],s*10+k,val=V,sched=list(ctx=rep(1L,400),stim=sample(0:1,400,TRUE)))$state,P,1200,OFF,s*10+9,sched=T3)$trials[-(1:50),]
    list(v=tapply(q$vstim, factor(q$stim,1:4), mean), ok=mean(q$correct)) }); w <- lapply(v, `[[`, "v")                                   # w[[k]]: stimulus k devalued
  write.csv(data.frame(arm=g$arm[z],train=g$train[z],seed=s,transfer=((w[[2]][4]-w[[2]][3])+(w[[1]][3]-w[[1]][4]))/2,direct=((w[[2]][1]-w[[2]][2])+(w[[1]][2]-w[[1]][1]))/2,accuracy=mean(sapply(v,`[[`,"ok"))), o, row.names=FALSE) }, mc.cores=4, mc.preschedule=FALSE)
if (any(e <- sapply(r, inherits, "try-error"))) print(r[e])
x <- do.call(rbind, lapply(list.files(D,"csv$",full.names=TRUE), read.csv)); options(width=170); W <- reshape(x[c("arm","train","seed","transfer")], idvar=c("train","seed"), timevar="arm", direction="wide"); print(W[order(W$train,W$seed),], digits=2, row.names=FALSE)
print(aggregate(x[4:6], x[c("arm","train")], mean), digits=3)
