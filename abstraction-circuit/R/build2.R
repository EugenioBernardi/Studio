# Version 2 of the circuit (AMENDMENT-5.md). Same interface as build.R + task.R
Sys.setenv(R_MAKEVARS_USER = normalizePath("src/Makevars.speed"))
dir.create("build/v2", FALSE, TRUE); Rcpp::sourceCpp("src/circuit2.cpp", cacheDir = "build/v2"); source("R/task.R")
P0 <- modifyList(P0, list(pert_rate=0, lr_p=0, lr_g=.1, m0=1, homeo=0, a_thr=.001, nmda=0, nmda_th=.4, nmda_rel=.5, pfc_scale=1, amy_h=0, amy_s=0, ne_reset=0))
