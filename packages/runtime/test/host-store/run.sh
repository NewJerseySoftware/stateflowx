#!/bin/sh
set -eu
cd "$(dirname "$0")/../../../.."
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
for package in runtime client; do
  (cd packages/"$package" && npm pack --ignore-scripts --silent --pack-destination "$scratch")
done
mkdir "$scratch/consumer"
cp packages/runtime/test/host-store/* "$scratch/consumer/"
cd "$scratch/consumer"
npm install --ignore-scripts --no-audit --no-fund ../*.tgz typescript@6.0.3 @types/node@22.20.8 @types/ws@8.18.2
./node_modules/.bin/tsc --strict --module NodeNext --moduleResolution NodeNext --types node --noEmit strict.mts
node --test store.test.mjs
