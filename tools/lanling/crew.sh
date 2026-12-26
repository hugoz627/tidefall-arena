#!/bin/sh
# 非澜翎角色沿用十六向，普攻与走砍复用同一上身。
set -eu
cd "$(dirname "$0")/../.."
baker=${BAKER:-/tmp/tide-bake}
tools/lanling/build.sh "$baker"
for hero in 1 2 3 4 5; do
  TIDE_HERO=$hero "$baker" "art/crew/$hero"
done
