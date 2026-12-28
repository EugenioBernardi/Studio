#!/bin/bash
# Resumable: finished files are skipped. Never two copies at once.
cd "$(dirname "$0")/.."; exec 9>build/newrules.lock; flock -n 9 || exit 0
Rscript R/newrules.R 1:20 results/newrules > build/newrules.log 2>&1 && touch build/newrules.done
