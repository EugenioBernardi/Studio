#!/bin/sh
# AMENDMENT-10, steps 1 and 2. Finished parts are skipped, so it can be restarted.
Rscript R/confirm2.R 21:40 > build/confirm2.log 2>&1 && Rscript R/lesion_test2.R 21:40 > build/lesion2.log 2>&1 && Rscript R/summarise_confirm2.R > results/confirm2.txt 2>&1
touch build/confirm2.done
