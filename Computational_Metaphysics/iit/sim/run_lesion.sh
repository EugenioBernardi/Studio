#!/bin/sh
# run_lesion.sh PYTHON N : four parallel jobs, ~0.5 s per network
cd "$(dirname "$0")"; P=$1; N=$2; mkdir -p ../results
for j in "IIT_4_0_2023 1" "IIT_4_0_2023 2" "IIT_4_0_2023 3" "IIT_4_0_2026 1"; do
  set -- $j; $P lesion.py $1 $2 $N ../results/lesion_$1_s$2.csv &
done; wait
