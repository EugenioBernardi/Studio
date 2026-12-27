# Test-time lesions on the 20 trained circuits: 3,000 new trials each, same schedule for every condition.
source("R/frozen.R"); source("R/geometry.R"); args <- commandArgs(TRUE); SEEDS <- if (length(args)) eval(parse(text=args[1])) else 1:20; N <- if (length(args) > 1) as.integer(args[2]) else 3000
dir.create("results/lesion_test", showWarnings=FALSE, recursive=TRUE)
off <- function(i, n=200, rest=1) { v <- rep(rest, n); v[i] <- 0; v }
CODES <- list(hebb=0, dg_plastic=0, sst_plastic=0)
LES <- list(intact=list(), slow_frozen=list(slow=0), fast_blocked=list(hebb=0), both_blocked=list(slow=0, hebb=0), codes_frozen=CODES, all_frozen=c(CODES, slow=0),
  hpc_silenced=list(maskH=rep(0, 400)), theta_off=list(theta=0), dentate_dense=list(k_dg=200), gate_open=list(gate_mode=1), gate_closed=list(gate_mode=2), gate_random=list(gate_mode=3),
  interneuron_off=list(k_dend=0), pfc_maint_off=list(maskP=off(1:80)), pfc_input_off=list(maskP=off(81:160)), pfc_random_off="random", pfc_random_rescaled="rescaled",
  noise_x1.25=list(sig_in=.375), noise_x1.5=list(sig_in=.45), noise_x2=list(sig_in=.6), axis_context="context", axis_random="random_axis", untrained="untrained")
unit <- function(M) { k <- colSums(M^2) > 1e-12; qr.Q(qr(M[, k, drop=FALSE])) }
axis_flags <- function(st, s, kind) {                                    # mean context difference, or a random contrast between equal halves of the trials
  o <- run(st, PF, 1500, list(rec=1), s+8000); d <- o$trials; i <- 2:1500; k <- d$correct[i-1] == 1 & d$tib[i-1] >= 5 & d$tib[i] > 1; i <- i[k]; set.seed(s)
  g <- if (kind == "context") d$ctx[i-1] else ave(seq_along(i), d$stim[i-1], d$ctx[i-1], FUN=function(z) sample(rep(1:2, length.out=length(z))))
  f <- function(X) { cell <- interaction(d$stim[i-1], g); m <- rowsum(X[i, ], cell)/as.vector(table(cell)); h <- as.integer(sub(".*\\.", "", rownames(m))); colMeans(m[h == 1, ])-colMeans(m[h == 2, ]) }
  a <- f(o$preP); b <- f(o$preH); A <- unit(cbind(c(a, rep(0, 400)), c(rep(0, 200), b)))
  list(axis=A, axis_centre=c(colMeans(o$preP[i, ]), colMeans(o$preH[i, ])), axis_epochs=rep(1, 5)) }
one <- function(s, k) { f <- sprintf("results/lesion_test/%s_%02d.csv", k, s); if (file.exists(f)) return(NULL)
  st <- if (k == "untrained") circuit_init(PF, s) else readRDS(sprintf("build/states/frozen_%02d.rds", s)); L <- LES[[k]]; set.seed(s+77); rnd <- sample(160, 80)
  fl <- if (is.list(L)) L else switch(L, random=list(maskP=off(rnd)), rescaled=list(maskP=off(rnd, rest=2)), context=axis_flags(st, s, "context"), random_axis=axis_flags(st, s, "random"), untrained=list(slow=0))
  o <- run(st, PF, N, c(fl, rec=1), s+5000); d <- o$trials; i <- inference(d); b <- behaviour(d); n <- 2:N; p <- n-1
  ok <- d$correct[p] == 1 & d$tib[p] >= 5 & d$ctx[p] == d$ctx[n]; pre <- d$stim[p] + 4*(d$ctx[p]-1); now <- d$stim[n] + 4*(d$ctx[n]-1); okn <- d$correct[n] == 1 & d$tib[n] > 5
  G <- list(); for (a in c("P","H")) { X <- if (a == "P") o$preP[n, 1:160] else o$preH[n, ]; Y <- if (a == "P") o$postP[n, 1:160] else o$postH[n, ]
    G[[paste0("pre", a)]] <- geometry(X[ok, ], pre[ok], d$block[p][ok], k %in% c("intact","untrained")); G[[paste0("post", a)]] <- geometry(Y[okn, ], now[okn], d$block[n][okn], k %in% c("intact","untrained"))
    q <- ok & d$tib[n] > 5; if (k %in% c("intact","noise_x1.25","noise_x1.5")) G[[paste0("err", a)]] <- error_test(X[q, ], pre[q], d$block[p][q], d$correct[n][q] == 1) }
  x <- c(b[c("steady","inference","order2","order3","order4","first")], unlist(G)); write.csv(data.frame(seed=s, lesion=k, measure=names(x), value=unname(x)), f, row.names=FALSE) }
g <- expand.grid(s=SEEDS, k=names(LES), stringsAsFactors=FALSE); r <- mcmapply(function(s, k) tryCatch({ one(s, k); "ok" }, error=function(e) paste(s, k, conditionMessage(e))), g$s, g$k, mc.cores=4, mc.preschedule=FALSE)
bad <- r[r != "ok"]; if (length(bad)) print(bad) else cat("all done\n")
