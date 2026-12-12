#!/usr/bin/env bash
# Called in the vendored source tree. Keep all Rust symbols private to each plugin.
set -euo pipefail
out=$(realpath "$1")
export CARGO_NET_OFFLINE=true CARGO_TARGET_DIR="$PWD/target"
export CFLAGS="${CFLAGS:-} -fPIC" RUSTFLAGS="${RUSTFLAGS:-} -C relocation-model=pic"
cargo build --frozen --release -p kime-engine-capi
cp target/release/libkime_engine.a src/engine/capi/kime_engine.{h,hpp} "$out/"
