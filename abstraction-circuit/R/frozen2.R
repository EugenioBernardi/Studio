# Frozen parameters of version 2 (AMENDMENT-10.md). Do not edit. Stops if the circuit code has changed since the freeze.
stopifnot(tools::md5sum("src/circuit2.cpp") == "6263be8321fac1e5e51083239e080e56")
source("R/build2.R"); P2 <- modifyList(P0, list(homeo=1, nmda=1, lr_p=1e-4)); N_STAGE <- 12000; K_STAGE <- 4
boot_mean <- function(x, B=2000) { x <- x[!is.na(x)]; quantile(replicate(B, mean(sample(x, replace=TRUE))), c(.025,.975), names=FALSE) }
score2 <- function(d) { b <- behaviour(d); i <- inference(d); set.seed(1); ci <- boot_mean(tapply(i$correct, i$block, mean))
  c(b[c("steady","inference","order2","order3","order4","first","recover")], inf_lo=ci[1], inf_hi=ci[2], learned=as.numeric(b[["steady"]] >= .8 && ci[1] > .5)) }
