#!/bin/bash
# Resumable; never two copies at once.
cd "$(dirname "$0")/.."; exec 9>build/use_code.lock; flock -n 9 || exit 0
Rscript R/use_code.R 61:100 results/use_code > build/use_code.log 2>&1 && touch build/use_code.done
