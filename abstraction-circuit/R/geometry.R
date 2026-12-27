# Representational geometry over 8 conditions (4 stimuli x 2 contexts). X: trials x cells; cond: 1-8 = stim + 4*(ctx-1).
DICH <- { m <- combn(8, 4); t(m[, m[1, ] == 1]) }                      # the 35 balanced dichotomies
as_dich <- function(v) { s <- which(v == v[1]); which(apply(DICH, 1, function(r) setequal(r, s))) }
NAMED <- c(context=as_dich(rep(1:2, each=4)), action=as_dich(c(ACT)), value=as_dich(c(VAL_PAPER)))
# block: block number of each trial. Blocks come in context pairs; pairs are dealt into 4 folds, so no block is in both training and test sets.
prep <- function(X, cond, block, nmax=80, seed=1, npc=100) {
  set.seed(seed); if (is.null(dim(X))) return(NULL); n <- min(nmax, min(tabulate(cond, 8))); if (n < 15) return(NULL)
  i <- unlist(lapply(1:8, function(k) { w <- which(cond == k); w[sample.int(length(w), n)] })); s <- apply(X[i, , drop=FALSE], 2, sd); k <- s > 1e-6; if (sum(k) < 5) return(NULL)
  Z <- scale(X[i, k, drop=FALSE]); p <- list(raw=Z, cond=rep(1:8, each=n), fold=(block[i] %/% 2) %% 4 + 1, n=n, idx=i, keep=k, mu=colMeans(X[i, k]), sd=s[k]); reduce(p, npc)
}
reduce <- function(p, npc=100) { r <- min(npc, ncol(p$raw)); e <- eigen(crossprod(p$raw), symmetric=TRUE)$vectors[, 1:r, drop=FALSE]; p$rot <- e; p$X <- p$raw %*% e; p }
fit <- function(X, y, lam=.5) { b <- mean(y); mu <- colMeans(X); Z <- sweep(X, 2, mu); w <- solve(crossprod(Z)/nrow(Z) + diag(lam, ncol(Z)), crossprod(Z, y-b)/nrow(Z)); list(w=w, b=b-sum(mu*w)) }
acc <- function(f, X, y) { if (!any(y > 0) || !any(y < 0)) return(NA_real_); p <- sign(drop(X %*% f$w) + f$b); mean(c(mean(p[y > 0] == 1), mean(p[y < 0] == -1))) }
lab <- function(cond, d) ifelse(cond %in% DICH[d, ], 1, -1)
decode <- function(p, d) { y <- lab(p$cond, d); mean(sapply(1:4, function(k) { tr <- p$fold != k; if (length(unique(y[tr])) < 2) return(NA) ; acc(fit(p$X[tr, ], y[tr]), p$X[!tr, , drop=FALSE], y[!tr]) }), na.rm=TRUE) }
# train on 3 + 3 conditions, test on the held-out pair, in held-out blocks. X2/cond2/fold2: optional other test trials (e.g. errors)
ccgp <- function(p, d, X2=p$X, cond2=p$cond, fold2=p$fold) { a <- DICH[d, ]; b <- setdiff(1:8, a); y <- lab(p$cond, d); y2 <- lab(cond2, d)
  g <- expand.grid(i=a, j=b, k=1:4); mean(mapply(function(i, j, k) { tr <- !(p$cond %in% c(i, j)) & p$fold != k; te <- cond2 %in% c(i, j) & fold2 == k
    if (!any(te) || length(unique(y[tr])) < 2) return(NA_real_); acc(fit(p$X[tr, ], y[tr]), X2[te, , drop=FALSE], y2[te]) }, g$i, g$j, g$k), na.rm=TRUE) }
null_ccgp <- function(p, d, B=5, seed=1) { set.seed(seed)              # random geometry: cell identities permuted separately in each condition
  mean(replicate(B, { q <- p; for (k in 1:8) q$raw[p$cond == k, ] <- p$raw[p$cond == k, sample(ncol(p$raw))]; ccgp(reduce(q), d) })) }
geometry <- function(X, cond, block, null=TRUE) { p <- prep(X, cond, block); if (is.null(p)) return(NULL)
  dec <- sapply(seq_len(nrow(DICH)), function(d) decode(p, d)); cc <- sapply(NAMED, function(d) ccgp(p, d))
  sh <- p; set.seed(2); sh$cond <- sample(p$cond)
  c(setNames(dec[NAMED], paste0("dec_", names(NAMED))), setNames(cc, paste0("ccgp_", names(NAMED))), if (null) setNames(sapply(NAMED, function(d) null_ccgp(p, d)), paste0("null_", names(NAMED))),
    shattering=mean(dec), min_dich=min(dec), shuffled_dec=decode(sh, NAMED[["context"]]), n_per_cond=p$n) }
# correct vs error: decoders fitted on correct trials of other blocks, tested on correct or error trials
error_test <- function(X, cond, block, correct) { d <- NAMED[["context"]]; p <- prep(X[correct, ], cond[correct], block[correct]); if (is.null(p) || sum(!correct) < 16) return(NULL)
  E <- scale(X[!correct, p$keep, drop=FALSE], p$mu, p$sd) %*% p$rot; ce <- cond[!correct]; fe <- (block[!correct] %/% 2) %% 4 + 1; y <- lab(p$cond, d); ye <- lab(ce, d)
  de <- mean(sapply(1:4, function(k) acc(fit(p$X[p$fold != k, ], y[p$fold != k]), E[fe == k, , drop=FALSE], ye[fe == k])), na.rm=TRUE)
  c(dec_correct=decode(p, d), dec_error=de, ccgp_correct=ccgp(p, d), ccgp_error=ccgp(p, d, E, ce, fe), n_error=sum(!correct)) }
