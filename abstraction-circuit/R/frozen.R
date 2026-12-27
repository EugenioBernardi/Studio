# Frozen parameters for confirmation (CHANGELOG 28). Do not edit.
source("R/build.R"); source("R/task.R"); library(parallel)
PF <- modifyList(P0, list(pert_rate=0, lr_p=0, lr_g=.1, m0=1)); N_TRAIN <- 24000
late <- function(d) d[d$block > max(d$block)*.6, ]
boot_mean <- function(x, B=2000) { x <- x[!is.na(x)]; quantile(replicate(B, mean(sample(x, replace=TRUE))), c(.025,.975), names=FALSE) }
score <- function(d) { d <- late(d); b <- behaviour(d); i <- inference(d); set.seed(1); ci <- boot_mean(tapply(i$correct, i$block, mean))
  c(b[c("steady","inference","order2","order3","order4","first","recover")], inf_lo=ci[1], inf_hi=ci[2], learned=as.numeric(b[["steady"]] >= .8 && ci[1] > .5)) }
