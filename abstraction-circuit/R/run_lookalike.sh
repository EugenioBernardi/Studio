#!/bin/bash
# Resumable; never two copies at once.
cd "$(dirname "$0")/.."; exec 9>build/lookalike.lock; flock -n 9 || exit 0
Rscript R/lookalike.R results/lookalike "rbind(expand.grid(kind=c('look80','look50'),s=61:80,stringsAsFactors=FALSE),expand.grid(kind=c('random','blocked'),s=61:100,stringsAsFactors=FALSE))" > build/lookalike.log 2>&1 && touch build/lookalike.done
