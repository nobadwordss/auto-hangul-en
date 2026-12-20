#!/usr/bin/env bash
# Make a self-contained source tree for just the packaged Kime modules.
set -euo pipefail
root=$PWD
out=$(realpath "$1")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
src="$work/kime-3.2.0"
if [[ -n ${KIME_TARBALL:-} ]]; then
    cp "$KIME_TARBALL" "$work/kime.tar.gz"
else
    curl -fLsS --retry 3 https://codeload.github.com/Riey/kime/tar.gz/refs/tags/v3.2.0 -o "$work/kime.tar.gz"
fi
echo "be0c10830761833eb5b7573beef5065c0e0b77e32c9330ad185ce086332de170  $work/kime.tar.gz" | sha256sum -c -
tar xzf "$work/kime.tar.gz" -C "$work"
cd "$src"
patch --batch --fuzz=0 -p1 < "$root/linux/kime/kime-3.2.0.patch"
cp "$root/dubeolsik.js" "$root/linux/kime/auto_hangul.rs" src/engine/core/src/
if [[ -f "$root/core.sha256" ]]; then cp "$root/core.sha256" .; fi
# Do not package a daemon, startup files or a global engine library. The C
# API only generates headers with cbindgen. It does not call bindgen.
sed -i '/^members = \[/,/^\]/c members = ["src/engine/capi"]' Cargo.toml
sed -i '/^bindgen = /d;s/"cdylib"/"staticlib"/' src/engine/capi/Cargo.toml
sed -i '/^\[dev-dependencies\]/,/^\[\[bench\]\]/{ /^\[\[bench\]\]/!d; }' src/engine/core/Cargo.toml
# Give the opt-in modules their own IDs even when stock Kime is installed.
sed -i 's/"kime"/"kime-auto"/g' src/frontends/{gtk3/src/gtk.c,gtk4/src/gtk4.c,qt5/src/kime.json}
sed -i 's/"KimeIMContext"/"KimeAutoIMContext"/g' src/frontends/gtk3/src/immodule.c
# Prune unused workspace dependencies, retaining only checksums from the
# patched lockfile. Build offline from the sources shipped in the SRPM.
cp Cargo.lock "$work/full.lock"
cargo tree -p kime-engine-capi > /dev/null
while read -r sum; do
    grep -Fqx "$sum" "$work/full.lock"
done < <(grep '^checksum = ' Cargo.lock)
mkdir -p .cargo
cargo vendor --locked --versioned-dirs vendor >.cargo/config.toml
{
    echo 'Kime 3.2.0, modified by nobadwordss (2026-12-12) for Auto Hangul and English input.'
    cat NOTICE.md "$root/LICENSE"
    for file in vendor/*/{LICENSE*,COPYING*,UNLICENSE*} vendor/rquickjs-sys-*/quickjs/LICENSE; do
        if [[ -f $file ]]; then
            printf '\n--- %s ---\n' "$file"
            cat "$file"
        fi
    done
} > THIRD-PARTY
tar -C "$work" -czf "$out/kime-3.2.0.tar.gz" kime-3.2.0
