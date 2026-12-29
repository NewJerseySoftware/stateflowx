#!/bin/sh
set -eu
cd "$(dirname "$0")/../../../.."
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
for package in runtime client; do
  (cd packages/"$package" && npm pack --ignore-scripts --silent --pack-destination "$scratch")
done
mkdir "$scratch/consumer"
cp -R packages/runtime/test/runtime-host/* "$scratch/consumer/"
cd "$scratch/consumer"
npm install --ignore-scripts --no-audit --no-fund ../*.tgz typescript@6.0.3 @types/node@22.20.8 @types/ws@8.18.2 dotenv@16.6.1 ws@8.23.4
node run.mjs
./node_modules/.bin/tsc --strict --module NodeNext --moduleResolution NodeNext --types node --noEmit strict.mts
