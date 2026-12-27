z <- do.call(rbind, lapply(list.files("results/confirm", full.names=TRUE), read.csv)); write.csv(z, "results/confirm_all.csv", row.names=FALSE)
options(width=170); print(z[order(z$cond, z$seed), c("cond","seed","steady","inference","inf_lo","inf_hi","order2","order3","order4","first","recover","learned")], digits=2, row.names=FALSE)
set.seed(1); ci <- function(x) sprintf("%.3f [%.3f, %.3f]", mean(x), quantile(replicate(1e4, mean(sample(x, replace=TRUE))), .025), quantile(replicate(1e4, mean(sample(x, replace=TRUE))), .975))
for (k in unique(z$cond)) { a <- z[z$cond == k, ]; cat("\n", k, " n =", nrow(a), " learned:", sum(a$learned), "/", nrow(a), "\n"); for (m in c("steady","inference","order2","order3","order4","first")) cat("  ", m, ci(a[[m]]), "\n") }
a <- z[z$cond == "frozen", ]; b <- z[z$cond == "no_meta", ]; b <- b[match(a$seed, b$seed), ]
for (m in c("steady","inference","order2")) cat("paired frozen - no_meta", m, ci(a[[m]]-b[[m]]), " seeds better:", sum(a[[m]] > b[[m]]), "\n")
