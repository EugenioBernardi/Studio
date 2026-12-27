# REFERENCES, NOT CIRCUIT MODELS. They bound what the task allows; none is evidence about the brain.
# 1 per-stimulus learner: no notion of context. 2 ideal observer: knows both rules and the switch hazard. 3 small RNN trained with BACKPROPAGATION on the correct action.
source("R/task.R"); library(parallel); source("R/build_ref.R")
soft <- function(x) 1/(1+exp(-x))
environment_step <- function(s, c, a) { ok <- a == ACT[s+1, c]; list(ok=ok, rw=ok && VAL_PAPER[s+1, c] > 0) }
sim <- function(n, seed, agent) { q <- make_schedule(n, seed); set.seed(seed+1); rep <- -1; d <- data.frame(ctx=q$ctx, stim=0L, action=0L, correct=0L, rep=FALSE)
  S <- A <- K <- integer(n); R <- logical(n)
  for (t in 1:n) { s <- if (rep >= 0) rep else q$stim[t]; R[t] <- rep >= 0; a <- agent$act(s); e <- environment_step(s, q$ctx[t], a); agent$learn(s, a, e$ok, e$rw); rep <- if (!e$ok && VAL_PAPER[s+1, q$ctx[t]] == 0) s else -1; S[t] <- s+1L; A[t] <- a; K[t] <- e$ok }
  annotate_trials(data.frame(ctx=q$ctx, stim=S, action=A, correct=K, rep=as.integer(R))) }
per_stimulus <- function(lr=.5, beta=6) { Q <- matrix(0, 4, 2); list(act=function(s) as.integer(runif(1) < soft(beta*(Q[s+1, 2]-Q[s+1, 1]))), learn=function(s, a, ok, rw) Q[s+1, a+1] <<- Q[s+1, a+1] + lr*((if (rw) 1 else if (ok) 0 else -.5)-Q[s+1, a+1])) }
ideal <- function(h=1/60) { b <- .5; list(act=function(s) { p <- if (ACT[s+1, 1] == 1) b else 1-b; as.integer(if (abs(p-.5) < 1e-9) runif(1) < .5 else p > .5) },
  learn=function(s, a, ok, rw) { l <- sapply(1:2, function(c) { e <- environment_step(s, c, a); as.numeric(e$ok == ok && e$rw == rw) }); b <<- b*l[1]/(b*l[1]+(1-b)*l[2]); b <<- b*(1-h)+(1-b)*h }) }
if (sys.nframe() == 0) { dir.create("results/references", showWarnings=FALSE)
  r <- do.call(rbind, mclapply(1:20, function(s) { a <- sim(6000, s, per_stimulus()); b <- sim(6000, s, ideal()); q <- make_schedule(60000, s); o <- rnn_reference(q$ctx-1L, q$stim, ACT, VAL_PAPER, 48, 20, 2e-3, s)
    d <- annotate_trials(data.frame(ctx=q$ctx, stim=o$stim+1L, correct=o$correct, rep=o$rep)); d <- d[d$block > max(d$block)*.6, ]
    do.call(rbind, Map(function(k, d) data.frame(reference=k, seed=s, t(behaviour(d)[c("steady","inference","order2","order3","order4","first")])), c("per_stimulus","ideal_observer","backprop_rnn"), list(a, b, d))) }, mc.cores=2))
  write.csv(r, "results/references/all.csv", row.names=FALSE); print(aggregate(. ~ reference, r[-2], mean), digits=3) }
