# Exploratory, after the fixed analysis: which inner pairs are inferred, and does win history explain the choices?
suppressMessages(library(data.table)); L <- c("intact","hpc_silenced","hebb_blocked","intermixed"); W <- c(1,rep(.5,3),0); names(W) <- 1:5
d <- rbindlist(lapply(L, function(k) rbindlist(lapply(201:220, function(s) fread(sprintf("results/ti_confirm/probe_%s_%d.csv",k,s))[, .(p=mean(p)), by=.(pair,disp)][, .(p=mean(p)), by=pair][, `:=`(cond=k, seed=s)]))))
ix <- function(x) match(x, LETTERS[1:10]); d[, `:=`(a=ix(substr(pair,1,1)), b=ix(substr(pair,2,2)))]; d[, `:=`(la=(a>5)+1, lb=(b>5)+1, ra=(a-1)%%5+1, rb=(b-1)%%5+1)]
ci <- function(x) { set.seed(1); round(c(mean(x), quantile(replicate(4000, mean(sample(x,replace=TRUE))), c(.025,.975))),3) }
cat("Each inner pair, intact\n"); for (q in c("BD","GI")) print(ci(d[cond=="intact" & pair==q, p]))
cat("\nWithin-list pairs with an end item (win history suffices) against without\n"); for (k in L) { z <- d[cond==k & la==lb & rb-ra>1]; z[, end := ra==1 | rb==5]; m <- z[, .(p=mean(p)), by=.(seed,end)]; cat(k, " end", ci(m[end==TRUE,p]), " inner", ci(m[end==FALSE,p]), "\n") }
cat("\nAcross lists: chance of choosing the item with the better rank inside its own list, unequal ranks\n"); for (k in L) { z <- d[cond==k & la!=lb & ra!=rb]; z[, q := ifelse(ra<rb, p, 1-p)]; z[, end := ra %in% c(1,5) | rb %in% c(1,5)]; m <- z[, .(q=mean(q)), by=.(seed,end)]; cat(k, " with an end item", ci(m[end==TRUE,q]), " inner only", ci(m[end==FALSE,q]), "\n") }
