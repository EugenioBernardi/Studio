# AMENDMENT-13: transitive inference and list linking with the frozen version 1 circuit.
source("R/frozen.R")
IT <- LETTERS[1:10]; LIST <- rep(1:2, each=5)
DISP <- subset(expand.grid(left=1:10, right=1:10), left != right); rownames(DISP) <- NULL
DISP$lo <- pmin(DISP$left, DISP$right); DISP$hi <- pmax(DISP$left, DISP$right); DISP$pair <- paste0(IT[DISP$lo], IT[DISP$hi])     # lo = the item that should win
DISP$adj <- DISP$hi - DISP$lo == 1 & LIST[DISP$lo] == LIST[DISP$hi]; TI_ACT <- matrix(as.numeric(DISP$left < DISP$right), ncol=1); TI_VAL <- matrix(1, nrow(DISP), 1)    # action 1 = left
ids <- function(p) which(DISP$pair %in% p)
CROSS <- as.vector(outer(IT[2:4], IT[7:9], paste0)); CONFLICT <- c("CG","DG","DH"); TI_PAIR <- c("BD","GI")
ti_init <- function(seed) { st <- circuit_init(PF, seed); set.seed(70000+seed); repeat { M <- sapply(1:10, function(i) { v <- numeric(20); v[sample(20, 6)] <- 1; v }); if (max(crossprod(M)[upper.tri(diag(10))]) <= 4) break }
  st$S <- as.vector(rbind(M[, DISP$left], M[, DISP$right])); st }
ti_run <- function(st, disp, flags=list(), seed=1) circuit_run(st, PF, rep(1L, length(disp)), as.integer(disp-1), TI_ACT, TI_VAL, flags, seed)
ti_train_sched <- function(n, seed, blocked=TRUE) { set.seed(seed); a <- which(DISP$adj); if (!blocked) return(sample(a, n, TRUE))
  l <- LIST[DISP$lo[a]]; len <- sample(50:70, ceiling(n/50)+1, TRUE); w <- rep((seq_along(len) + seed) %% 2 + 1, len)[1:n]; o <- integer(n); for (k in 1:2) o[w==k] <- sample(a[l==k], sum(w==k), TRUE); o }
FROZEN <- list(slow=0, hebb=0, dg_plastic=0, sst_plastic=0)
# Probes per display: about 120 in total for each key measure (single probes are nearly all-or-none), at least 4 for the rest
REPS <- ifelse(DISP$pair %in% TI_PAIR, 30, ifelse(DISP$pair=="EF", 60, ifelse(DISP$pair %in% CROSS | DISP$adj, 8, 4)))
ti_probe <- function(st, seed, flags=list(), rec=FALSE) { set.seed(seed); a <- which(DISP$adj); R <- vector("list", max(REPS)); C <- list()
  for (r in seq_along(R)) R[[r]] <- do.call(rbind, lapply(sample(which(REPS >= r)), function(d) { o <- ti_run(st, c(sample(a, 3, TRUE), d), modifyList(c(FROZEN, list(rec=1*rec)), flags), seed*1000+r*100+d)
    if (rec) C[[length(C)+1]] <<- list(d=d, r=r, P=o$postP[4,1:160], H=o$postH[4,]); p <- o$trials$p[4]; data.frame(disp=d, rep=r, p=if (TI_ACT[d]==1) p else 1-p) }))
  d <- do.call(rbind, R); d$pair <- DISP$pair[d$disp]; list(d=d, C=C) }
ti_score <- function(d) { m <- function(p) mean(tapply(d$p[d$pair %in% p], d$disp[d$pair %in% p], mean)); w <- !DISP$adj & LIST[DISP$lo]==LIST[DISP$hi]
  c(adj=m(DISP$pair[DISP$adj]), ti=m(TI_PAIR), within=m(DISP$pair[w]), cross=m(CROSS), conflict=m(CONFLICT), EF=m("EF")) }
ti_alpha <- function(C, a) { X <- lapply(1:2, function(h) { M <- matrix(0, nrow(DISP), length(C[[1]][[a]])); n <- numeric(nrow(DISP)); for (z in C) if (z$r %% 2 == h-1) { M[z$d,] <- M[z$d,] + z[[a]]; n[z$d] <- n[z$d]+1 }; M/n })      # Lippl's conjunctivity factor from independent halves
  K <- tcrossprod(X[[1]], X[[2]]); L <- outer(DISP$left, DISP$left, "=="); R <- outer(DISP$right, DISP$right, "=="); ks <- mean(K[L&R]); ko <- mean(K[xor(L,R)]); kd <- mean(K[!L&!R]); 1-2*(ko-kd)/(ks-kd) }
# Reference learners, not circuits: same trials, item codes one-hot by side
ti_reference <- function(kind, sched, w=numeric(20), lr=.05) { for (d in sched) { l <- DISP$left[d]; r <- DISP$right[d]; y <- TI_ACT[d]
    if (kind=="additive") { e <- y-1/(1+exp(-(w[l]+w[10+r]))); w[l] <- w[l]+lr*e; w[10+r] <- w[10+r]+lr*e }
    else { ch <- if (runif(1) < 1/(1+exp(-5*(w[l]-w[r])))) l else r; rew <- as.numeric(ch==min(l,r)); w[ch] <- w[ch]+lr*(rew-w[ch]) } }; w }
ti_ref_probe <- function(kind, w) { v <- if (kind=="additive") w[DISP$left]+w[10+DISP$right] else 5*(w[DISP$left]-w[DISP$right]); p <- 1/(1+exp(-v)); data.frame(p=ifelse(TI_ACT==1, p, 1-p), pair=DISP$pair) }
