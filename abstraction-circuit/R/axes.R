# Directions to remove from activity, and controls matched for the variance they carry.
unit <- function(M) { k <- colSums(M^2) > 1e-12; qr.Q(qr(M[, k, drop=FALSE])) }
cond_means <- function(X, stim, g) { m <- array(NA_real_, c(4, 2, ncol(X))); for (s in 1:4) for (h in 1:2) { k <- stim == s & g == h; if (any(k)) m[s, h, ] <- colMeans(X[k, , drop=FALSE]) }; m }
context_axis <- function(X, stim, g) { m <- cond_means(X, stim, g); ok <- which(!is.na(m[, 1, 1]) & !is.na(m[, 2, 1])); unit(cbind(colMeans(m[ok, 1, , drop=FALSE] - m[ok, 2, , drop=FALSE])[1, ])) }
# stimulus x context: the part of the condition means that no sum of a stimulus and a context effect explains (at most 3 dimensions)
mixed_axes <- function(X, stim, g) { m <- cond_means(X, stim, g); ok <- which(!is.na(m[, 1, 1]) & !is.na(m[, 2, 1])); d <- m[ok, 1, ] - m[ok, 2, ]; d <- sweep(d, 2, colMeans(d)); s <- svd(t(d)); s$u[, s$d > 1e-8*max(s$d), drop=FALSE] }
var_along <- function(X, A) { Z <- scale(X, scale=FALSE); colSums((Z %*% A)^2)/sum(Z^2) }
# one random direction per column of A: orthogonal to A and to each other, from the leading 20 components, closest in variance
matched_axes <- function(X, A, seed, tries=4000) { set.seed(seed); Z <- scale(X, scale=FALSE); tot <- sum(Z^2); target <- var_along(X, A); B <- matrix(0, ncol(X), 0)
  for (k in order(-target)) { Q <- cbind(A, B); R <- Z - Z %*% Q %*% t(Q); e <- eigen(crossprod(R), symmetric=TRUE); r <- min(20, sum(e$values > 1e-9*e$values[1])); l <- e$values[1:r]
    w <- sapply(seq_len(tries), function(i) { z <- rnorm(r)*l^runif(1, 0, 2); z/sqrt(sum(z^2)) }); v <- colSums(w^2*l)/tot; B <- cbind(B, e$vectors[, 1:r] %*% w[, which.min(abs(v-target[k]))]) }
  B }
both <- function(a, b) rbind(cbind(a, matrix(0, nrow(a), ncol(b))), cbind(matrix(0, nrow(b), ncol(a)), b))   # PFC and hippocampus separately
# leading components orthogonal to A, taken in random order until their summed variance is closest to that of A
matched_subspace <- function(X, A, seed) { set.seed(seed); Z <- scale(X, scale=FALSE); tot <- sum(Z^2); target <- sum(var_along(X, A)); R <- Z - Z %*% A %*% t(A); e <- eigen(crossprod(R), symmetric=TRUE); v <- e$values/tot
  best <- NULL; gap <- Inf; for (i in 1:500) { o <- sample(30); cs <- cumsum(v[o]); k <- which.min(abs(cs-target)); if (abs(cs[k]-target) < gap) { gap <- abs(cs[k]-target); best <- o[1:k] } }; e$vectors[, best, drop=FALSE] }
