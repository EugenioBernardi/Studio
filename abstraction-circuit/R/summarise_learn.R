# Lesions present throughout learning, against the intact circuit on the same seeds (1-20). Descriptive: the registered primary contrasts are the test-time ones.
suppressMessages(library(data.table)); options(width=170); z <- rbindlist(lapply(list.files("results/lesion_learn", full.names=TRUE), fread)); b <- fread("results/confirm_all.csv")[cond=="frozen"][order(seed)]
ci <- function(x) { set.seed(1); sprintf("%.3f [%.3f,%.3f]", mean(x), quantile(q <- replicate(5000, mean(sample(x, replace=TRUE))), .025), quantile(q, .975)) }
r <- z[order(seed), .(n=.N, learned=sum(learned), steady=ci(steady), inference=ci(inference), order2=ci(order2), d_steady=ci(steady-b$steady[seed]), d_inference=ci(inference-b$inference[seed])), by=lesion]
print(rbind(b[, .(lesion="intact", n=.N, learned=sum(learned), steady=ci(steady), inference=ci(inference), order2=ci(order2), d_steady="", d_inference="")], r))
