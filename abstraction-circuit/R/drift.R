# Which plastic part destabilises performance? Same saved state and schedule, one part frozen at a time.
source("R/build.R"); source("R/task.R"); library(parallel)
P <- modifyList(P0, list(pert_rate=0, lr_p=0, lr_g=.1)); seeds <- 101:104; N1 <- 12000; N2 <- 6000
st <- mclapply(seeds, function(s) run(circuit_init(P, s), P, N1, list(), s)$state, mc.cores=4)
codes <- list(hebb=0, dg_plastic=0, sst_plastic=0)
C <- list(none=list(), CA3=list(hebb=0), dentate=list(dg_plastic=0), interneuron=list(sst_plastic=0), codes=codes,
  striatum=list(str_plastic=0), gates=list(gate_plastic=0), reward_all=list(slow=0), everything=c(codes, slow=0))
g <- expand.grid(k=seq_along(seeds), c=names(C), stringsAsFactors=FALSE)
r <- mcmapply(function(k, c) {
  o <- run(st[[k]], P, N2, c(C[[c]], rec=1), seeds[k]+700); d <- o$trials; q <- cut(1:N2, 3, labels=FALSE); ok <- d$tib > 10
  need <- 2*ACT[cbind(d$stim, d$ctx)]-1; tr <- which(1:N2 <= 1500 & ok); late <- which(1:N2 > 4500 & ok); mid <- which(1:N2 > 1500 & 1:N2 <= 3000 & ok)
  Y <- cbind(o$postP[,1:160]); mu <- colMeans(Y[tr,]); sg <- apply(Y[tr,], 2, sd)+1e-3; Y <- sweep(sweep(Y, 2, mu), 2, sg, "/")
  w <- solve(crossprod(Y[tr,])+diag(100, 160), crossprod(Y[tr,], need[tr])); f <- function(i) mean(sign(Y[i,]%*%w) == need[i])
  c(tapply(d$correct[ok], q[ok], mean), steady=mean(d$correct[ok]), inference=behaviour(d)[["inference"]], dec_soon=f(mid), dec_late=f(late)) }, g$k, g$c, mc.cores=4)
z <- data.frame(frozen=factor(g$c, names(C)), seed=seeds[g$k], t(r)); options(width=160)
write.csv(z, "results/drift.csv", row.names=FALSE); print(z, digits=2); print(aggregate(. ~ frozen, z[-2], function(v) round(mean(v), 3)))
