# Representational geometry over 8 conditions (4 stimuli x 2 contexts). X: trials x cells; cond: 1-8 = stim + 4*(ctx-1).
DICH <- { m <- combn(8, 4); t(m[, m[1, ] == 1]) }                      # the 35 balanced dichotomies
as_dich <- function(v) { s <- which(v == v[1]); which(apply(DICH, 1, function(r) setequal(r, s))) }
NAMED <- c(context=as_dich(rep(1:2, each=4)), action=as_dich(c(ACT)), value=as_dich(c(VAL_PAPER)))
prep <- function(X, cond, nmax=80, seed=1) {                          # equal trials per condition, z-scored cells
  set.seed(seed); n <- min(nmax, min(tabulate(cond, 8))); if (n < 15) return(NULL)
  i <- unlist(lapply(1:8, function(k) { w <- which(cond == k); w[sample.int(length(w), n)] })); X <- X[i, , drop=FALSE]; s <- apply(X, 2, sd); k <- s > 1e-6
  list(X=scale(X[, k, drop=FALSE]), cond=rep(1:8, each=n), n=n, keep=k, mu=colMeans(X[, k, drop=FALSE]), sd=s[k])
}
fit <- function(X, y, lam=.5) { b <- mean(y); mu <- colMeans(X); Z <- sweep(X, 2, mu); w <- solve(crossprod(Z)/nrow(Z) + diag(lam, ncol(Z)), crossprod(Z, y-b)/nrow(Z)); list(w=w, b=b-sum(mu*w)) }
acc <- function(f, X, y) { p <- sign(drop(X %*% f$w) + f$b); mean(c(mean(p[y > 0] == 1), mean(p[y < 0] == -1))) }
lab <- function(cond, d) ifelse(cond %in% DICH[d, ], 1, -1)
decode <- function(p, d) { y <- lab(p$cond, d); fold <- rep(rep(1:4, length.out=p$n), 8); mean(sapply(1:4, function(k) acc(fit(p$X[fold != k, ], y[fold != k]), p$X[fold == k, ], y[fold == k]))) }
ccgp <- function(p, d) { a <- DICH[d, ]; b <- setdiff(1:8, a); y <- lab(p$cond, d)   # train on 3 + 3 conditions, test on the held-out pair
  mean(mapply(function(i, j) { te <- p$cond %in% c(i, j); acc(fit(p$X[!te, ], y[!te]), p$X[te, ], y[te]) }, rep(a, 4), rep(b, each=4))) }
null_ccgp <- function(p, d, B=10, seed=1) { set.seed(seed)             # random geometry: cell identities permuted separately in each condition
  mean(replicate(B, { q <- p; for (k in 1:8) q$X[p$cond == k, ] <- p$X[p$cond == k, sample(ncol(p$X))]; ccgp(q, d) })) }
geometry <- function(X, cond, null=TRUE) { p <- prep(X, cond); if (is.null(p)) return(NULL)
  dec <- sapply(seq_len(nrow(DICH)), function(d) decode(p, d)); cc <- sapply(NAMED, function(d) ccgp(p, d))
  sh <- p; set.seed(2); sh$cond <- sample(p$cond); o <- order(sh$cond); sh$X <- sh$X[o, ]; sh$cond <- sh$cond[o]
  c(setNames(dec[NAMED], paste0("dec_", names(NAMED))), setNames(cc, paste0("ccgp_", names(NAMED))), if (null) setNames(sapply(NAMED, function(d) null_ccgp(p, d)), paste0("null_", names(NAMED))),
    shattering=mean(dec), min_dich=min(dec), shuffled_dec=decode(sh, NAMED[["context"]]), n_per_cond=p$n) }
