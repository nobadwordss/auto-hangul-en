#!/usr/bin/env bash
# Build the optional Kime flavor locally. Do not install files into the host.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
core=$(realpath "${CORE_DIR:-$root}/dubeolsik.js")
base="$root/build/kime"
version=3.2.0
digest=be0c10830761833eb5b7573beef5065c0e0b77e32c9330ad185ce086332de170
mkdir -p "$base/target"
cd "$base"
exec 9>build.lock
flock 9
tmp=$(mktemp -d "$base/build.XXXXXX")
trap 'rm -rf -- "$tmp"' EXIT

if [[ ! -f kime.tar.gz ]]; then
    curl -fLsS --retry 3 "https://codeload.github.com/Riey/kime/tar.gz/refs/tags/v$version" -o "$tmp/kime.tar.gz"
    echo "$digest  $tmp/kime.tar.gz" | sha256sum -c -
    mv "$tmp/kime.tar.gz" kime.tar.gz
fi
echo "$digest  kime.tar.gz" | sha256sum -c -
tar -xzf kime.tar.gz -C "$tmp"
cd "$tmp/kime-$version"
patch --batch --fuzz=0 -p1 < "$root/linux/kime/kime-$version.patch"
cp "$core" "$root/linux/kime/auto_hangul.rs" src/engine/core/src/
cp "$root/tests/kime.rs" src/engine/core/tests/auto_hangul.rs
# Meson uses the workspace's target/ directory for linking and installation.
export CARGO_TARGET_DIR="$base/target"
ln -s "$CARGO_TARGET_DIR" target
case "$1" in
    test)
        cargo test --locked -p kime-engine-core -p kime-xim --tests
        ;;
    xim-release)
        cargo build --locked --release -p kime-xim
        ;;
    build)
        meson setup out --prefix=/usr -Dcargo_profile="${KIME_PROFILE:-release}"
        meson compile -C out
        DESTDIR="$tmp/stage" meson install --no-rebuild -C out
        gtk4=$(find "$tmp/stage" -name libkime-gtk4.so -printf '%h\n' -quit)
        if [[ -n $gtk4 ]]; then
            query=$(command -v gio-querymodules || command -v gio-querymodules-64 || pkg-config --variable=gio_querymodules gio-2.0)
            LD_LIBRARY_PATH="$(find "$tmp/stage" -name libkime_engine.so -printf '%h' -quit)${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}" "$query" "$gtk4"
        fi
        if [[ -d $base/stage ]]; then
            mv "$base/stage" "$tmp/previous"
        fi
        mv "$tmp/stage" "$base/stage"
        echo "Built Kime $version in $base/stage"
        ;;
    *) exit 2 ;;
esac
