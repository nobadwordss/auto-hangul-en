#!/usr/bin/env bash
# Generate the source archive and build the Debian-family static engine with
# a recent Rust compiler on an older glibc. Fedora rebuilds it from source.
set -euo pipefail
runtime=${CONTAINER_ENGINE:-docker}
mkdir -p "$1"
out=$(realpath "$1")
src=$(mktemp -d)
trap 'rm -rf -- "$src"' EXIT
cp "${CORE_DIR:-.}/dubeolsik.js" "$src/"
if [[ -n ${CORE_DIR:-} ]]; then
    sha256sum -c "$CORE_DIR/core.sha256"
    cp "$CORE_DIR/core.sha256" "$src/"
fi
cp --parents LICENSE linux/kime/{auto_hangul.rs,kime-3.2.0.patch} packaging/kime/{source,engine}.sh "$src/"
"$runtime" run --rm -v "$src:/src:ro,Z" -v "$out:/out:Z" \
    docker.io/library/rust@sha256:544d4010f765adba2f996d292a7c7e17ba6e980e9e55752568d861fa292bd601 \
    bash -ec 'export RUSTUP_TOOLCHAIN=$(rustup show active-toolchain | cut -d" " -f1)
              cd /src && bash packaging/kime/source.sh /out
              cd /tmp && tar xzf /out/kime-3.2.0.tar.gz
              cd kime-3.2.0 && bash /src/packaging/kime/engine.sh /out'
