#!/usr/bin/env bash
# Build the committed tree, then test the packages in a second, clean container.
set -euo pipefail
image=${1:?expected container image}
source "$(dirname "$0")/version.sh"
release_version "${2:?expected version}"
runtime=${CONTAINER_ENGINE:-docker}
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work/src" "$work/out"
git archive --prefix="auto-hangul-en-$version/" -o "$work/source.tar.gz" HEAD
tar -xzf "$work/source.tar.gz" --strip-components=1 -C "$work/src"
"$runtime" run --rm -v "$work/source.tar.gz:/source.tar.gz:ro,Z" -v "$work/src:/src:ro,Z" \
    -v "$work/out:/out:Z" -w /build "$image" bash -ec 'cp -r /src/. .; bash packaging/build.sh "$1"' bash "$version"
"$runtime" run --rm -v "$work/src:/src:ro,Z" -v "$work/out:/out:ro,Z" \
    -w /src "$image" bash packaging/test.sh
mkdir -p build/packages
cp "$work"/out/* build/packages/
