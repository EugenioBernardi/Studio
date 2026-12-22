# Run from neuropathology-atlas/:  Rscript tests/testthat.R
suppressPackageStartupMessages(library(testthat))
env <- new.env(parent = globalenv())
for (f in list.files("R", full.names = TRUE)) sys.source(f, envir = env)
test_dir("tests/testthat", env = env, stop_on_failure = TRUE)
