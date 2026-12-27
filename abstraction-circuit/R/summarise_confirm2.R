# AMENDMENT-10: fixed analysis. Usage: Rscript R/summarise_confirm2.R
options(width=190); rd <- function(D) do.call(rbind, lapply(list.files(D, "csv$", full.names=TRUE), read.csv)); set.seed(1)
ci <- function(x) { x <- x[!is.na(x)]; c(mean=mean(x), lo=quantile(replicate(1e4, mean(sample(x,replace=TRUE))),.025,names=FALSE), hi=quantile(replicate(1e4, mean(sample(x,replace=TRUE))),.975,names=FALSE)) }
x <- rd("results/confirm2"); x <- x[x$cond=="frozen",]; e <- x[x$trials==max(x$trials),]; e <- e[order(e$seed),]
cat("Final stage, every seed\n"); print(e[c("seed","steady","inference","order2","order3","order4","first","recover","inf_lo","inf_hi","learned")], digits=3, row.names=FALSE)
cat("\nLearned:", sum(e$learned), "of", nrow(e), "(needed: 15)\n"); print(round(t(sapply(e[c("steady","inference","order2","order3","order4","first","recover")], ci)), 3))
cat("\nBy stage\n"); print(aggregate(cbind(steady,inference,order2,learned) ~ trials, x, mean), digits=3)
if (dir.exists("results/lesion2_test")) { y <- rd("results/lesion2_test"); ok <- e$seed[e$learned==1]
  for (grp in c("learners","all")) { z <- if (grp=="learners") y[y$seed %in% ok,] else y; b <- z[z$lesion=="intact",]; b <- b[order(b$seed),]; r <- NULL
    for (l in setdiff(unique(z$lesion),"intact")) { q <- z[z$lesion==l,]; q <- q[match(b$seed,q$seed),]; di <- q$inference-b$inference; c0 <- ci(di)
      r <- rbind(r, data.frame(lesion=l, steady=mean(q$steady), inference=mean(q$inference), inf_diff=c0[[1]], lo=c0[[2]], hi=c0[[3]], steady_diff=mean(q$steady-b$steady), worse=sum(di<0), n=length(di), p=suppressWarnings(wilcox.test(di)$p.value))) }
    r$p_holm <- p.adjust(r$p,"holm"); r$verdict <- ifelse(r$hi<0 & r$p_holm<.05, "costs inference", ifelse(r$lo>-.05 & r$hi<.05, "no meaningful cost", "undecided"))
    cat("\nLesions at test,", grp, "- intact steady", round(mean(b$steady),3), "inference", round(mean(b$inference),3), "\n"); print(r, digits=2, row.names=FALSE) } }
