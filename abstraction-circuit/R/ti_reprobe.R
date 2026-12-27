# The pilot circuits again, with enough probes.
source("R/ti.R"); g <- expand.grid(s=101:104, q=c("trained","link","sham"), stringsAsFactors=FALSE)
r <- mcmapply(function(s, q) { p <- ti_probe(readRDS(sprintf(if (q=="trained") "build/states5/ti_%d_12000.rds" else paste0("build/states5/",q,"_%d.rds"), s)), s, rec=q=="trained"); data.frame(seed=s, phase=q, t(ti_score(p$d)), alphaP=if (q=="trained") ti_alpha(p$C,"P") else NA) }, g$s, g$q, mc.cores=4, SIMPLIFY=FALSE)
x <- do.call(rbind, r); options(width=150); print(x, digits=2, row.names=FALSE); print(aggregate(cbind(adj,ti,within,cross,conflict,EF)~phase, x, mean), digits=3)
