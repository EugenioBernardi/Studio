#!/bin/sh
# Remaining 20-seed runs, in order. Finished runs are skipped, so this can be restarted at any time.
cd "$(dirname "$0")" && mkdir -p build
for s in lesions_test2 map_shift lesions_learn sensitivity; do Rscript R/$s.R > build/$s.log 2>&1; done
