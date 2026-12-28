#!/bin/sh
set -eu

cd "$(dirname "$0")/../.."
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
npm pack --offline --ignore-scripts --silent --pack-destination "$scratch"
mkdir "$scratch/consumer"
cp test/public-module/*.mts "$scratch/consumer/"
cd "$scratch/consumer"
npm install --ignore-scripts --no-audit --no-fund ../*.tgz typescript@6.0.3 @types/node@22.20.8 @types/ws@8.18.2
for fixture in inferred named contracts; do
  ./node_modules/.bin/tsc --strict --module NodeNext --moduleResolution NodeNext \
    --types node --declaration --noEmitOnError "$fixture.mts"
done
