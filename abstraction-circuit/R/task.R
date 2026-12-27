ACT <- cbind(c(1,0,1,0), c(0,1,0,1))
VAL_PAPER <- cbind(c(1,1,0,0), c(0,1,1,0))   # reward changes for two stimuli (Bernardi 2020)
VAL_FULL  <- cbind(c(1,1,0,0), c(0,0,1,1))   # robustness check: reverses for all

P0 <- list(g=1, p_conn=.2, inh=2, g_in=3, g_hp=3, g_gu=.3, hp_ungated=0, tau=100, tau_gated=1000, out_ret=1, out_from=5, tauH=20, tau_ec=1000, g_closed=.005, sig_p=.03, sig_in=.3,
  pert_rate=3, pert_amp=.5, bias=-1, k_h=20, c_h=5, g_mossy=1, k_dg=16, sig_dg=.1, th_rec=0, th_inp=0, g_hu=1, w_hs=.5, w_ho=1, w_ha=1, eta_dg=.01, k_dend=2, eta_sst=.01, d_sst=.2, a_mu=5e-5, ffi=1, eta_td=.0005, m0=0, sleep_every=0, sleep_events=200, eta_sleep=.02, d_hs=.5, g_hpfc=.005, eta_h=.01, tau_tr=1e4, tau_bar=1e6, h_decay=0,
  eta_th=.0003, lr_a=.1, lr_s=.1, beta_s=12, k_msn=40, lr_g=.02, g_bias=0, thal=0, t_tonic=1, w_trn=.5, sig_thal=.4, beta_t=4, cb=0, eta_cb=.05, g_cb=1, lr_cb=.02, lr_v=.05, lr_p=1e-4, gamma=.9, lambda=.8, beta=4, r_timeout=-.5, wmax=2)

make_schedule <- function(n, seed, bmin=50, bmax=70, interleaved=FALSE, start=1) {
  set.seed(seed)
  stim <- sample(0:3, n, TRUE)
  if (interleaved) return(list(ctx=sample(1:2, n, TRUE), stim=stim, len=rep(1,n)))
  len <- sample(bmin:bmax, ceiling(n/bmin)+1, TRUE)
  ctx <- rep((seq_along(len) + start) %% 2 + 1, len)[1:n]
  list(ctx=ctx, stim=stim)
}
run <- function(st, P, n, flags=list(), seed=1, val=VAL_PAPER, sched=make_schedule(n, seed)) {
  if (P$sleep_every > 0 && n > P$sleep_every) return(run_with_sleep(st, P, n, flags, seed, val, sched))
  o <- circuit_run(st, P, sched$ctx, sched$stim, ACT, val, flags, seed)
  o$trials <- annotate_trials(o$trials); o
}
kwin <- function(x, k) { c0 <- sort(x, decreasing=TRUE)[k+1]; pmax(x-c0, 0)/(max(x)-c0+1e-9) }
# Offline replay: noise cues CA3, recurrence settles, active cells move their input weights towards the replayed state.
# Uses only the stored synapses. random=TRUE replays random patterns instead (control).
sleep_replay <- function(st, P, seed, random=FALSE) {
  set.seed(seed); n <- length(st$xH); W <- matrix(st$Wh, n); ad <- numeric(n); m <- st$mC   # W[pre, post]
  for (e in seq_len(P$sleep_events)) {
    x <- kwin(rnorm(n), P$k_h)
    if (!random) for (k in 1:5) { v <- drop(crossprod(W, x)); x <- kwin(v/(max(v)+1e-9) - ad + .02*rnorm(n), P$k_h) }
    ad <- .9*ad + .2*x; w <- which(x > 0); s <- sqrt(colSums(W[, w]^2)); q <- P$eta_sleep*x[w]/(if (P$m0 > 0) 1+m[w]/P$m0 else 1)
    p <- x/sqrt(sum(x^2)); W[, w] <- W[, w] + sweep(outer(p, s) - W[, w], 2, q, "*"); W[cbind(w, w)] <- 0; m[w] <- m[w] + q
  }
  st$Wh <- as.vector(W); st$mC <- m; st
}
run_with_sleep <- function(st, P, n, flags, seed, val, sched) {
  Q <- modifyList(P, list(sleep_every=0)); cut0 <- seq(1, n, by=P$sleep_every); out <- list()
  for (z in seq_along(cut0)) {
    i <- cut0[z]:min(n, cut0[z]+P$sleep_every-1)
    if (z > 1) st <- sleep_replay(st, P, seed*1000+z, isTRUE(flags$sleep_random))
    out[[z]] <- run(st, Q, length(i), flags, seed*1000+z, val, list(ctx=sched$ctx[i], stim=sched$stim[i])); st <- out[[z]]$state
  }
  mats <- c("gate","preP","postP","preH","postH")
  r <- setNames(lapply(mats, function(k) do.call(rbind, lapply(out, `[[`, k))), mats)
  d <- do.call(rbind, lapply(out, `[[`, "trials")); d$block <- d$tib <- NULL
  c(list(state=st, trials=annotate_trials(d)), r)
}
annotate_trials <- function(d) {
  sw <- c(TRUE, diff(d$ctx) != 0); d$block <- cumsum(sw)
  d$tib <- ave(d$ctx, d$block, FUN=seq_along); d
}
# First non-repeat presentation, in each block after the first, of every stimulus not shown on its first trial
inference <- function(d) {
  d <- d[d$block > 1, ]; if (!nrow(d)) return(NULL)
  do.call(rbind, lapply(split(d, d$block), function(b) {
    f <- b$stim[1]; q <- b[b$rep == 0 & b$stim != f, ]; q <- q[!duplicated(q$stim), ]
    if (!nrow(q)) return(NULL)
    data.frame(block=b$block[1], ctx=b$ctx[1], order=seq_len(nrow(q)) + 1, tib=q$tib, stim=q$stim, correct=q$correct,
               first_correct=b$correct[1])
  }))
}
behaviour <- function(d) {
  i <- inference(d); d2 <- d[d$block > 1, ]
  pb <- tapply(i$correct, i$block, mean)
  curve <- tapply(d2$correct, factor(d2$tib, 1:40), mean)
  run5 <- stats::filter(curve, rep(1/3,3), sides=1)
  steady <- mean(d$correct[d$tib > 10])
  c(steady=steady, inference=mean(i$correct), inf_lo=mean(pb)-1.96*sd(pb)/sqrt(length(pb)),
    order2=mean(i$correct[i$order==2]), order3=mean(i$correct[i$order==3]), order4=mean(i$correct[i$order==4]),
    first=mean(d2$correct[d2$tib==1]), recover=which(curve >= .9*steady)[1][[1]])
}
