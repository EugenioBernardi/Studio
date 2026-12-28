# Seeds 1-10: each changed setting against the frozen circuit on the same seeds. Descriptive; no test was registered.
suppressMessages(library(data.table)); options(width=200)
rd <- function(d, p="") rbindlist(lapply(list.files(d, paste0(p, ".*csv$"), full.names=TRUE), fread), fill=TRUE)
S <- rd("results/sensitivity"); stopifnot(nrow(S)==140, S[, .N, .(param, value)][, all(N==10)], !anyDuplicated(S[, .(param, value, seed)]))
B <- rd("results/confirm")[cond=="frozen" & seed<=10][order(seed)]
ci <- function(x) { t <- t.test(x)$conf.int; sprintf("%.3f [%.3f, %.3f]", mean(x), t[1], t[2]) }
print(S[, .(learned=sum(learned), steady=ci(steady), min=min(steady), inference=ci(inference), min_inf=min(inference), first_new=mean(order2)), .(param, value, frozen)])
cat("Frozen setting, same seeds: learned", sum(B$learned), "steady", ci(B$steady), "inference", ci(B$inference), "\n")
S <- merge(S, B[, .(seed, s0=steady, i0=inference)], by="seed")
print(S[, .(d_steady=ci(steady-s0), d_inference=ci(inference-i0)), .(param, value)])
cat("Not learned:\n"); print(S[learned==0, .(param, value, seed, steady, inference, inf_lo)][order(param, value, seed)])
