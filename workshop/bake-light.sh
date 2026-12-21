#!/bin/sh
set -eu
mkdir -p .run
node workshop/light-scene.mjs
${CXX:-c++} -O3 -std=c++17 -fopenmp -o .run/bounce workshop/bounce.cpp -l:libembree4.so.4
OMP_NUM_THREADS=${OMP_NUM_THREADS:-4} .run/bounce
for layer in bounce probes
do
  convert .run/$layer.ppm -quality 97 public/assets/$layer.webp
done
