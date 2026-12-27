suppressMessages(library(data.table)); options(width=220, datatable.print.nrows=200)
x <- rbindlist(lapply(list.files("results/diagnose2", "csv$", full.names=TRUE), fread)); p <- rbindlist(lapply(list.files("results/confirm2", "_4.csv", full.names=TRUE), fread))
x <- merge(x, p[,.(seed, final=steady, passed=learned)], by="seed"); u <- x[tib > 10]
u[, cause := fifelse(correct==1, "ok", fifelse(pright>.5, "lapse", fifelse(mH<0, "hippo", fifelse(mP<0, "pfc", "readout"))))]
run <- function(m) { r <- rle(m); if (any(r$values)) mean(r$lengths[r$values]) else 0 }
q <- u[, .(final=final[1], passed=passed[1], acc=mean(correct), expected=mean(pright), greedy=mean(pright>.5), lapse=mean(cause=="lapse"), hippo=mean(cause=="hippo"), pfc=mean(cause=="pfc"), readout=mean(cause=="readout"),
  ctxH=mean(mH>0), ctxP=mean(mP>0), ctxPs=mean(mPs>0), run_wrongP=run(mP<0), dens=mean(dens), open=mean(open), conf=mean(abs(pright-.5)*2), worst_stim=min(tapply(correct,stim,mean)), best_stim=max(tapply(correct,stim,mean)), worst_block=min(tapply(correct,block,mean))), by=.(cond,seed)]
fwrite(q, "results/diagnose2_seed.csv"); for (k in c("intact","no_nmda")) { cat("\n",k,"\n"); print(q[cond==k][order(final)], digits=2) }
cat("\nIntact: failed vs passed seeds\n"); i <- q[cond=="intact"]; v <- c("acc","lapse","hippo","pfc","readout","ctxH","ctxP","ctxPs","run_wrongP","dens","open","conf")
print(rbindlist(lapply(v, function(k) { a<-i[passed==0][[k]]; b<-i[passed==1][[k]]; t<-t.test(a,b); data.table(measure=k, failed=mean(a), passed=mean(b), diff=mean(a)-mean(b), lo=t$conf.int[1], hi=t$conf.int[2], rho_acc=cor(i[[k]], i$acc, method="spearman")) })), digits=2)
cat("\nMemory current off minus intact, paired over 20 seeds\n"); n <- q[cond=="no_nmda"]
print(rbindlist(lapply(v, function(k) { t<-t.test(n[order(seed)][[k]]-i[order(seed)][[k]]); data.table(measure=k, diff=t$estimate, lo=t$conf.int[1], hi=t$conf.int[2]) })), digits=2)
cat("\nP(correct) when settled, by hippocampus and PFC right/wrong\n"); print(u[, .(n=.N, acc=mean(correct), pright=mean(pright)), by=.(cond, H=mH>0, P=mP>0)][order(cond,H,P)], digits=2)
cat("\nBy stimulus and passed (intact)\n"); print(dcast(u[cond=="intact"], passed~stim, value.var="correct", fun.aggregate=mean), digits=2)
cat("\nBy context\n"); print(u[cond=="intact", .(acc=mean(correct)), by=.(seed,ctx)][, .(gap=abs(diff(acc))), by=seed][, .(mean_gap=mean(gap), max=max(gap))], digits=2)
cat("\nAfter a settled error vs after a correct trial (intact)\n"); x[, prev := shift(correct), by=.(cond,seed,block)]; x[, prevrew := shift(rpe), by=.(cond,seed,block)]
print(x[tib>11, .(acc=mean(correct), ctxP=mean(mP>0), ctxH=mean(mH>0)), by=.(cond,passed,prev)][order(cond,passed,prev)], digits=2)
