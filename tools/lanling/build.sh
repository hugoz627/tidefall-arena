#!/bin/sh
set -eu
cd "$(dirname "$0")"
clang++ -std=c++17 -O3 -I/opt/homebrew/include -L/opt/homebrew/lib -lwebp bake.cpp -o "${1:-/tmp/lanling-bake}"
