# AMENDMENT-7 confirmation. Usage: Rscript R/summarise_contiguity.R dir
D <- commandArgs(TRUE)[1]; x <- do.call(rbind, lapply(list.files(D, "csv$", full.names=TRUE), read.csv)); options(width=160)
b <- x[x$train=="blocked",]; q <- x[x$train=="random",]; b <- b[order(b$seed),]; q <- q[order(q$seed),]; stopifnot(identical(b$seed, q$seed)); set.seed(1)
ci <- function(v) { m <- replicate(10000, mean(sample(v, replace=TRUE))); c(mean=mean(v), lo=quantile(m,.025)[[1]], hi=quantile(m,.975)[[1]]) }
cat("seeds:", length(b$seed), " missing values:", sum(is.na(x)), "\n"); print(data.frame(seed=b$seed, hpc_blocked=b$hpc.time, hpc_random=q$hpc.time, pfc_blocked=b$pfc.time, pfc_random=q$pfc.time, acc_blocked=b$steady, acc_random=q$steady), digits=3)
r <- do.call(rbind, lapply(c("hpc.time","pfc.time"), function(k) { d <- b[[k]]-q[[k]]; data.frame(area=k, t(round(ci(d),3)), positive=sum(d>0), p=wilcox.test(d)$p.value, blocked_lo=ci(b[[k]])[["lo"]], blocked=mean(b[[k]]), random=mean(q[[k]])) }))
r$p_holm <- p.adjust(r$p, "holm"); r$confirmed <- r$lo > 0 & r$p_holm < .05 & r$blocked_lo > .5; cat("\nPrimary: blocked - random\n"); print(r, digits=3)
cat("\nSecondary: blocked - random\n"); for (k in c("steady","hpc.action","pfc.action","hpc.value","pfc.value")) cat(k, round(ci(b[[k]]-q[[k]]),3), "\n")
