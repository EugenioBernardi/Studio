Sys.setenv(R_MAKEVARS_USER = normalizePath("src/Makevars.speed"))
dir.create("build", FALSE); Rcpp::sourceCpp("src/circuit.cpp", cacheDir = "build")
