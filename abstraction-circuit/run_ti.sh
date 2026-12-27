#!/bin/sh
# AMENDMENT-13, 20 seeds, then the fixed analysis. Finished steps are skipped, so this can be restarted at any time.
cd "$(dirname "$0")" && Rscript R/ti_confirm.R 201:220 > build/ti_confirm.log 2>&1 && Rscript R/ti_confirm_summary.R > results/ti_confirm.txt 2>&1 && touch build/ti_confirm.done
