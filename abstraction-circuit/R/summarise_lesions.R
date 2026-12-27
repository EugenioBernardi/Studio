# Test-time lesions: preregistered primary contrasts (CHANGELOG 32) and descriptive table.
rd <- function(dir) do.call(rbind, lapply(list.files(dir, pattern="csv$", full.names=TRUE), read.csv)); options(width=190)
z <- rd("results/lesion_test"); if (dir.exists("results/lesion_test2")) z <- rbind(z[z$lesion != "axis_context", ], rd("results/lesion_test2"))
write.csv(z, "results/lesion_test_all.csv", row.names=FALSE)
get <- function(k, m) { a <- z[z$lesion == k & z$measure == m, ]; setNames(a$value, a$seed)[as.character(1:20)] }
set.seed(1); ci <- function(x) { x <- x[!is.na(x)]; if (length(x) < 3) return(c(NA, NA, NA)); c(mean(x), quantile(replicate(1e4, mean(sample(x, replace=TRUE))), c(.025, .975), names=FALSE)) }
fmt <- function(x) sprintf("%.3f [%.3f,%.3f]", x[1], x[2], x[3])
SG <- as.matrix(expand.grid(rep(list(c(-1, 1)), 10)))                      # exact sign-flip test over 2^20 assignments, in two halves
flip <- function(d) { d <- d[!is.na(d)]; n <- length(d); h <- n %/% 2; S <- function(v) { g <- as.matrix(expand.grid(rep(list(c(-1, 1)), length(v)))); drop(g %*% v) }; a <- S(d[1:h]); b <- S(d[(h+1):n]); mean(abs(outer(a, b, "+")) >= abs(sum(d))-1e-9) }
if (sys.nframe() == 0) {
  cat("n per lesion:\n"); print(table(unique(z[, c("lesion","seed")])$lesion))
  cat("\nMeans [95% CI]\n"); for (k in unique(z$lesion)) cat(sprintf("%-20s", k), sapply(c("steady","inference","order2","order4","preP.dec_context","preP.ccgp_context","preH.ccgp_context"), function(m) fmt(ci(get(k, m)))), sep="  ", "\n")
  C <- list(c("axis_context","axis_matched"), c("mixed_component","mixed_matched"), c("slow_frozen","intact"), c("fast_blocked","intact"), c("gate_open","intact"), c("gate_closed","intact"), c("gate_random","intact"), c("hpc_silenced","pfc_random_off"), c("theta_off","intact"))
  C <- Filter(function(c) all(c %in% z$lesion), C); D <- lapply(C, function(c) get(c[1], "inference")-get(c[2], "inference")); p <- sapply(D, flip); L <- !(1:20 %in% c(1, 12))
  cat("\nPrimary contrasts: inference difference | steady difference | seeds lower | p | Holm p | inference difference, 18 learners\n")
  for (i in seq_along(C)) cat(sprintf("%-34s", paste(C[[i]], collapse=" - ")), fmt(ci(D[[i]])), fmt(ci(get(C[[i]][1], "steady")-get(C[[i]][2], "steady"))), sum(D[[i]] < 0, na.rm=TRUE), sprintf("%.5f  %.5f", p[i], p.adjust(p, "holm")[i]), fmt(ci(D[[i]][L])), sep="  ", "\n")
  f <- (get("both_blocked","inference")-get("slow_frozen","inference"))-(get("fast_blocked","inference")-get("intact","inference")); cat("\nslow x fast interaction:", fmt(ci(f)), "\n")
  cat("\nGeometry, intact and untrained\n"); for (k in c("intact","untrained")) for (a in c("preP","preH","postP","postH")) cat(sprintf("%-10s %-6s", k, a), sapply(c("dec_context","ccgp_context","null_context","ccgp_action","null_action","ccgp_value","null_value","shattering","shuffled_dec"), function(m) sprintf("%s %s", m, fmt(ci(get(k, paste(a, m, sep=".")))))), sep="\n    ", "\n")
  cat("\nCorrect vs error\n"); for (k in c("intact","noise_x1.25","noise_x1.5")) for (a in c("errP","errH")) cat(sprintf("%-12s %s", k, a), sapply(c("dec_correct","dec_error","ccgp_correct","ccgp_error"), function(m) paste(m, fmt(ci(get(k, paste(a, m, sep="."))))) ), sum(!is.na(get(k, paste0(a, ".ccgp_error")))), sep="  ", "\n")
  if ("axis_matched" %in% z$lesion) { cat("\nVariance removed\n"); for (k in c("axis_context","axis_matched","mixed_component","mixed_matched")) cat(k, fmt(ci(get(k, "var_pfc"))), fmt(ci(get(k, "var_hpc"))), "\n") } }
