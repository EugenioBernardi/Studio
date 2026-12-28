# AMENDMENT-14 analysis, written before results. Usage: Rscript R/summarise_newrules.R [dir]
suppressMessages(library(data.table)); options(width=200); a <- commandArgs(TRUE); D <- if (length(a)) a[1] else "results/newrules"
x <- rbindlist(lapply(list.files(D, "csv$", full.names=TRUE), fread), fill=TRUE); K1 <- rbindlist(lapply(list.files("results/confirm", "^frozen_.*csv$", full.names=TRUE), fread)); L <- K1[learned == 1, seed]
cat("files", uniqueN(x[, .(cond, seed)]), "of 260; seeds that learned the original task:", length(L), "\n")
v <- function(k, m, s=L) { z <- x[cond == k & measure == m & seed %in% s][order(seed)]; setNames(z$value, z$seed) }
flip <- function(d) { d <- d[is.finite(d)]; n <- length(d); o <- abs(mean(d)); if (n < 2) return(NA); if (n <= 18) { M <- 1-2*sapply(0:(n-1), function(b) (0:(2^n-1)) %/% 2^b %% 2); mean(abs(M %*% d)/n >= o-1e-12) } else { set.seed(1); (1+sum(replicate(1e5, abs(mean(d*sample(c(-1,1), n, TRUE)))) >= o-1e-12))/(1e5+1) } }
ci <- function(d) { d <- d[is.finite(d)]; set.seed(1); b <- replicate(5000, mean(sample(d, replace=TRUE))); c(mean=mean(d), quantile(b, .025), quantile(b, .975), n=length(d)) }
run_set <- function(s, title) { b <- v("B_reopen","conf_inf",s); i <- v("B_intact","conf_inf",s); k <- intersect(names(b), names(i))
  P <- list(`A2 cross-set inference - 0.5`=v("A2_intact","cross",s)-.5, `A2 PFC cross-set context decoding - 0.5`=v("A2_intact","pfc_cross",s)-.5, `A1 untaught context - 0.5`=v("A1","untaught",s)-.5, `B conflict inference - 0.5`=i-.5, `B reopened - intact, conflict inference`=b[k]-i[k])
  r <- data.table(contrast=names(P), t(sapply(P, ci)), positive=sapply(P, function(d) sum(d > 0, na.rm=TRUE)), p=sapply(P, flip)); r[, holm := p.adjust(p, "holm")]; cat("\n", title, "\n", sep=""); print(r, digits=3) }
run_set(L, "PRIMARY: seeds that learned the original task"); run_set(1:20, "All 20 seeds")
cat("\nSeeds that learn three rules (of 20)\n"); print(x[measure == "learned3", .(learned=sum(value, na.rm=TRUE), n=.N), by=cond])
cat("\nMeans, 20 seeds\n"); print(dcast(x[grepl("^A", cond)], measure~cond, value.var="value", fun.aggregate=function(z) mean(z, na.rm=TRUE)), digits=2); print(dcast(x[grepl("^B", cond)], measure~cond, value.var="value", fun.aggregate=function(z) mean(z, na.rm=TRUE)), digits=2)
cat("\nPer seed\n"); print(dcast(x[(cond == "A1") | (cond == "A2_intact" & measure %in% c("cross","new_steady","pfc_cross","hpc_cross")) | (cond %in% c("B_intact","B_reopen") & measure %in% c("rule1","rule2","rule3","conf_inf"))], seed~cond+measure, value.var="value"), digits=2)
