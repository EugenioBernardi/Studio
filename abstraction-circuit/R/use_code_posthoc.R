# Exploratory, written AFTER seeing the amendment-15 results. Not part of the registered analysis.
suppressMessages(library(data.table)); x <- rbindlist(lapply(list.files("results/use_code","csv$",full.names=TRUE),fread))
v <- function(m,tr) { z <- x[arm==m & train==tr][order(seed)]; setNames(z$transfer,z$seed) }
show <- function(n,d) { t <- t.test(d); cat(sprintf("%-46s %.3f [%.3f, %.3f] positive %d/40 p %.3f\n",n,mean(d),t$conf.int[1],t$conf.int[2],sum(d>0),t$p.value)) }
g <- v("replay","blocked")-v("shuffled","blocked"); m <- v("replay","random")-v("shuffled","random")
show("mixed: replay - shuffled",m); show("(replay - shuffled): grouped - mixed",g-m); show("grouped, replay: transfer",v("replay","blocked")); show("mixed: replay - none",v("replay","random")-v("none","random")); show("(replay - none): grouped - mixed",(v("replay","blocked")-v("none","blocked"))-(v("replay","random")-v("none","random")))
