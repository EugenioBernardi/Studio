# Runs one companion's code (not its figure) and writes its metrics as JSON.
a <- commandArgs(TRUE); f <- tempfile(fileext = ".R")
invisible(knitr::purl(a[1], output = f, quiet = TRUE, documentation = 1))
src <- readLines(f); cut <- grep("^## ----figure", src)
con <- textConnection(src[seq_len(cut - 1)])
old <- setwd(dirname(a[1])); on.exit(setwd(old))
invisible(capture.output(source(con, local = globalenv())))
cat(jsonlite::toJSON(as.list(metrics), auto_unbox = TRUE, digits = 10))
