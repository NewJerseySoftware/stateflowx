#!/bin/sh
set -eu

cd "$(dirname "$0")/../.."
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
npm pack --offline --ignore-scripts --silent --pack-destination "$scratch"
mkdir "$scratch/consumer"
cp test/public-module/*.mts "$scratch/consumer/"
cp test/public-module/host.test.mjs "$scratch/consumer/"
cd "$scratch/consumer"
npm install --ignore-scripts --no-audit --no-fund ../*.tgz typescript@6.0.3 @types/node@22.20.8 @types/ws@8.18.2
compile() {
  ./node_modules/.bin/tsc --strict --module NodeNext --moduleResolution NodeNext \
    --types node --declaration --noEmitOnError "$1.mts"
}
for fixture in inferred named contracts full-config optional-config; do
  compile "$fixture"
done
if compile invalid-config > diagnostics.txt 2>&1; then
  echo 'Invalid runtime configurations compiled unexpectedly' >&2
  exit 1
fi
for line in $(awk '/^createRuntime\(/ {print NR}' invalid-config.mts); do
  grep -q "^invalid-config.mts($line,.*error TS" diagnostics.txt || {
    cat diagnostics.txt >&2
    exit 1
  }
done
node --test host.test.mjs
