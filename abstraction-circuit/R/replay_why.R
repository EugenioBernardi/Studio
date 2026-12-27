# Exploratory, after the AMENDMENT-9 pilot: is transfer carried by the critic's hippocampal synapses and cancelled by its PFC synapses? Usage: Rscript R/replay_why.R
source("R/build2.R"); for (e in as.list(parse("R/contiguity.R"))) if (is.call(e) && identical(e[[1]], as.name("<-")) && as.character(e[[2]])[1]=="sched1") eval(e)
P <- modifyList(P0, list(homeo=1,nmda=1,lr_p=1e-4)); OFF <- list(slow=0,hebb=0,dg_plastic=0,sst_plastic=0,rec=1); ARM <- list(none=list(), replay=list(swr=1,swr_adapt=1), shuffled=list(swr=1,swr_adapt=1,swr_shuffle=1))
g <- expand.grid(arm=names(ARM), s=101:104, stringsAsFactors=FALSE)
r <- parallel::mclapply(seq_len(nrow(g)), function(z) { s <- g$s[z]; st <- readRDS(sprintf("build/states2/tr_blocked_%d.rds", s))
  w <- lapply(1:2, function(k) { V <- VAL_PAPER; V[k,1] <- 0; set.seed(s+k); q <- run(run(st,P,400,ARM[[g$arm[z]]],s*10+k,val=V,sched=list(ctx=rep(1L,400),stim=sample(0:1,400,TRUE)))$state,P,1200,OFF,s*10+9,sched=sched1(1200,8000+s,FALSE)); i <- 51:1200; cr <- q$state$critic; cw <- cr$G-cr$N
    pt <- function(X, w) { X <- X[i,]/sqrt(2*rowSums(X[i,]^2)+1e-9); tapply(drop(X %*% w), factor(q$trials$stim[i],1:4), mean) }
    list(pfc=pt(q$postP[,1:160], cw[1:160]), hpc=pt(q$postH, cw[161:560])) })
  tr <- function(p) ((w[[2]][[p]][4]-w[[2]][[p]][3])+(w[[1]][[p]][3]-w[[1]][[p]][4]))/2; di <- function(p) ((w[[2]][[p]][1]-w[[2]][[p]][2])+(w[[1]][[p]][2]-w[[1]][[p]][1]))/2
  data.frame(arm=g$arm[z], seed=s, transfer_hpc=tr("hpc"), transfer_pfc=tr("pfc"), direct_hpc=di("hpc"), direct_pfc=di("pfc")) }, mc.cores=4, mc.preschedule=FALSE)
x <- do.call(rbind, r); x <- x[order(x$arm,x$seed),]; print(x, digits=2, row.names=FALSE); print(aggregate(x[3:6], x["arm"], mean), digits=2)
