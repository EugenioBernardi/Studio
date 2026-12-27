# Version 3: version 2 with MIX mixing cells per memory cell in PFC (AMENDMENT-12.md)
source("R/build2.R"); if (!exists("MIX")) MIX <- 4
Sys.setenv(PKG_CPPFLAGS=paste0("-DMIX=", MIX)); dir.create(paste0("build/v3_", MIX), FALSE, TRUE); Rcpp::sourceCpp("src/circuit3.cpp", cacheDir=paste0("build/v3_", MIX))
P3 <- modifyList(P0, list(homeo=1, nmda=1, lr_p=1e-4)); NE3 <- 80+80*MIX; NP3 <- NE3*5/4
