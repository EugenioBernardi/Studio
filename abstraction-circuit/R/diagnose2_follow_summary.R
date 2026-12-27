suppressMessages(library(data.table)); options(width=180)
i <- fread("results/diagnose2_seed.csv")[cond=="intact"][order(seed)]; l <- rbindlist(lapply(list.files("results/lesion2_test","^intact",full.names=TRUE),fread))[order(seed)]
x <- rbindlist(lapply(list.files("results/diagnose2_follow",full.names=TRUE),fread))
for (k in unique(x$cond)) { y <- x[cond==k][order(seed)]; stopifnot(y$seed==l$seed); cat("\n",k,"n",nrow(y),"\n")
  for (v in c("steady","inference","order2")) { t <- t.test(y[[v]]-l[[v]]); cat(v,"intact",round(mean(l[[v]]),3),"now",round(mean(y[[v]]),3),"diff",round(c(t$estimate,t$conf.int),3),"better in",sum(y[[v]]>l[[v]]),"\n") }
  cat("lapse intact",round(mean(i$lapse),3),"now",round(mean(y$lapse),3)," seeds >= .80 on these trials: intact",sum(l$steady>=.8),"now",sum(y$steady>=.8),"\n"); print(round(y$steady,2)) }
