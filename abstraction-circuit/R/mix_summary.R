# AMENDMENT-12: paired comparison with version 2. Usage: Rscript R/mix_summary.R mix4
suppressMessages(library(data.table)); options(width=180); m <- rbindlist(lapply(list.files(file.path("results",commandArgs(TRUE)[1]),"csv$",full.names=TRUE),fread))
v <- rbindlist(c(lapply(list.files("results/v2_long","^ABC_.*csv$",full.names=TRUE),fread), lapply(list.files("results/confirm2","^frozen.*csv$",full.names=TRUE),fread)), fill=TRUE)[,.(seed,trials,steady2=steady,inference2=inference,order2_2=order2)]
x <- merge(m,v,by=c("seed","trials")); print(x[,.(n=.N,steady=mean(steady),v2=mean(steady2),inference=mean(inference),v2_inf=mean(inference2),passed=sum(learned)),by=trials],digits=3)
f <- x[trials==48000]; print(f[,.(seed,steady,steady2,inference,inference2,order2,order2_2,inf_lo,learned)],digits=3)
if (nrow(f)>1) for (k in c("steady","inference","order2")) { z <- f[[k]]-f[[if (k=="order2") "order2_2" else paste0(k,"2")]]; t <- t.test(z); cat(k,"gain",round(c(t$estimate,t$conf.int),3),"up in",sum(z>0),"of",length(z),"\n") }
