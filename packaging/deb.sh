#!/usr/bin/env bash
# Run from a clean source tree inside a Debian or Ubuntu build container.
set -euo pipefail
source "$(dirname "$0")/version.sh"
release_version "${1:?expected upstream version}"
out=${2:?expected output directory}
source /etc/os-release
arch=$(dpkg --print-architecture)
revision="$package_version-1$ID$VERSION_ID"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT

# These releases do not all package the same QuickJS implementation.
# Link a private copy so no additional APT repository or system library is needed.
curl --retry 3 -fsSL https://github.com/quickjs-ng/quickjs/archive/refs/tags/v0.18.0.tar.gz -o "$work/qjs.tar.gz"
echo "28bcd89aa3683fd2a946537e5ce3f11cc46b5cbf3383c7561aaef3df5ff9f1dd  $work/qjs.tar.gz" | sha256sum -c -
tar -xzf "$work/qjs.tar.gz" -C "$work" --strip-components=1
export DEB_BUILD_MAINT_OPTIONS="hardening=+all optimize=-lto"
eval "$(dpkg-buildflags --export=sh)"
export CFLAGS CXXFLAGS CPPFLAGS LDFLAGS
(
    cd "$work"
    cc $CPPFLAGS $CFLAGS -Os -D_GNU_SOURCE -fPIC -c quickjs.c libregexp.c libunicode.c dtoa.c
    ar rcs libqjs.a quickjs.o libregexp.o libunicode.o dtoa.o
)
# Build the Kime modules before setting the separate QuickJS flags for IBus/Fcitx.
mkdir "$work/kime-engine"
cp /kime/{kime_engine.h,kime_engine.hpp,libkime_engine.a} "$work/kime-engine/"
tar -xzf /kime/kime-3.2.0.tar.gz -C "$work"
export CXXFLAGS
bash packaging/kime/install.sh "$work/kime" "$work/kime-3.2.0" "$work/kime-engine"
if [[ -f "$work/kime-3.2.0/core.sha256" ]]; then
    sha256sum -c "$work/kime-3.2.0/core.sha256"
    export CORE_DIR="$work/kime-3.2.0/src/engine/core/src"
fi
export CPPFLAGS="$CPPFLAGS -I$work"
export QJS_LIBS="$work/libqjs.a -Wl,--exclude-libs,libqjs.a -lm -ldl -pthread"
make -B install-tools TOOL_SUFFIX=-kime DESTDIR="$work/kime"
make -B install-light TOOL_SUFFIX=-ibus DESTDIR="$work/ibus"
make -B install-fcitx5 TOOL_SUFFIX=-fcitx5 DESTDIR="$work/fcitx5"

# Generate shared library dependencies from the actual binaries in this suite.
mkdir -p "$work/debian" "$out"
echo 'Source: auto-hangul-en' > "$work/debian/control"
for engine in ibus fcitx5 kime; do
    pkg="$engine-auto-hangul-en"
    root="$work/$engine"
    mkdir -p "$root/DEBIAN"
    extra="$engine"
    if [[ $engine == kime ]]; then
        extra="zenity (>= 4)"
        binaries=("$root"/usr/libexec/kime-auto-hangul-en/{gtk3,gtk4,qt6/platforminputcontexts}/*.so)
        strip --strip-unneeded "${binaries[@]}"
    else
        binaries=("$root/usr/libexec/auto-hangul-en")
        if [[ $engine == fcitx5 ]]; then
            binaries=("$root$(pkg-config --variable=libdir Fcitx5Core)/fcitx5/libautohangul.so")
        fi
        doc="$root/usr/share/doc/$pkg"
        mkdir -p "$doc"
        install -m644 README.md "$doc/"
        { cat LICENSE; printf '\nQuickJS-NG 0.18.0 (https://github.com/quickjs-ng/quickjs)\n'; cat "$work/LICENSE"; } > "$doc/copyright"
    fi
    deps=$(cd "$work" && dpkg-shlibdeps -O "${binaries[@]}")
    [[ $deps == shlibs:Depends=* ]]
    case "$engine" in ibus) priority=30 ;; fcitx5) priority=20 ;; kime) priority=10 ;; esac
    cat > "$root/DEBIAN/postinst" <<POST
#!/bin/sh
set -e
if [ "\$1" = configure ]; then
    update-alternatives --install /usr/bin/auto-hangul-en auto-hangul-en /usr/bin/auto-hangul-en-$engine $priority
fi
POST
    cat > "$root/DEBIAN/prerm" <<PRE
#!/bin/sh
set -e
if [ "\$1" = remove ]; then
    update-alternatives --remove auto-hangul-en /usr/bin/auto-hangul-en-$engine
fi
PRE
    chmod 755 "$root/DEBIAN/postinst" "$root/DEBIAN/prerm"
    cat > "$root/DEBIAN/control" <<CONTROL
Package: $pkg
Version: $revision
Section: utils
Priority: optional
Architecture: $arch
Maintainer: nobadwordss <nobadwordss@users.noreply.github.com>
Homepage: https://github.com/nobadwordss/auto-hangul-en
Depends: python3, python3-gi, gir1.2-gtk-4.0, $extra, ${deps#shlibs:Depends=}
Description: Automatic Dubeolsik Hangul and English input for $engine
 Type Korean and English without switching layouts. Press F2 to correct a word.
CONTROL
    dpkg-deb --root-owner-group --build "$root" "$out/"
done
