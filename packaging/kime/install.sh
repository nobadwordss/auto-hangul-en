#!/usr/bin/env bash
# Build only private toolkit modules. No system IM caches, services or config.
set -euo pipefail
dest=$1
source_dir=$2
engine=$3
pkg=kime-auto-hangul-en
base=/usr/libexec/$pkg
out="$dest$base"
gtk="$source_dir/src/frontends/gtk3/src"
qt="$source_dir/src/frontends/qt5/src"
mkdir -p "$out"/{gtk3,gtk4,qt6/platforminputcontexts}
flags=(-fPIC -shared -fvisibility=hidden -I"$engine")
libs=("$engine/libkime_engine.a" -Wl,--exclude-libs,ALL -Wl,-z,defs -lm -ldl -pthread)
compile_gtk() {
    local module=$1 frontend=$2 file=$3
    gcc ${CPPFLAGS:-} ${CFLAGS:-} "${flags[@]}" $(pkg-config --cflags "$module") \
        "$frontend" "$gtk/immodule.c" "$gtk/str_buf.c" ${LDFLAGS:-} \
        "${libs[@]}" $(pkg-config --libs "$module") -o "$out/$file"
}
compile_gtk gtk+-3.0 "$gtk/gtk.c" gtk3/libim-kime-auto.so
compile_gtk gtk4 "$source_dir/src/frontends/gtk4/src/gtk4.c" gtk4/libkime-auto.so
printf '"%s/gtk3/libim-kime-auto.so"\n"kime-auto" "Kime Auto" "kime-auto" "/usr/share/locale" "ko:*"\n\n' "$base" > "$out/gtk3.cache"
echo 'libkime-auto.so: gtk-im-module' > "$out/gtk4/giomodule.cache"

# Qt uses a private input context API. Resolve the headers for this distro's ABI.
moc=$(pkg-config --variable=libexecdir Qt6Core)/moc
include=$(pkg-config --variable=includedir Qt6Core)
version=$(pkg-config --modversion Qt6Core)
iid='-DKIME_QT_IID="org.qt-project.Qt.QPlatformInputContextFactoryInterface.5.1"'
for name in input_context plugin; do
    "$moc" "$iid" "$qt/$name.hpp" -o "$engine/moc_$name.cpp"
done
g++ ${CPPFLAGS:-} ${CXXFLAGS:-} -std=c++20 "${flags[@]}" "$iid" \
    -I"$include/QtGui/$version" -I"$include/QtGui/$version/QtGui" \
    -I"$include/QtCore/$version" -I"$include/QtCore/$version/QtCore" \
    $(pkg-config --cflags Qt6Widgets) "$qt"/{plugin,input_context}.cc "$engine"/moc_{plugin,input_context}.cpp \
    ${LDFLAGS:-} "${libs[@]}" $(pkg-config --libs Qt6Widgets) -o "$out/qt6/platforminputcontexts/libkime-auto.so"

install -Dm755 packaging/kime/launcher "$dest/usr/bin/$pkg"
install -Dm644 "packaging/kime/$pkg.desktop" "$dest/usr/share/applications/$pkg.desktop"
doc="$dest/usr/share/doc/$pkg"
mkdir -p "$doc"
install -m644 linux/kime/README.md "$doc/"
cat "$source_dir/LICENSE" "$source_dir/THIRD-PARTY" > "$doc/copyright"
sed -n '/^## 라이선스/,/^\[demo\]/p' README.md | sed '$d' >> "$doc/copyright"
