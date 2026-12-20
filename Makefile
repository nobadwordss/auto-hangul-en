# All backends use the same candidate function as the browser demo.
.PHONY: install install-light install-gjs install-fcitx5
# Packages pass INSTALL_STRIP= and strip with their own tools.
INSTALL_STRIP ?= -s
QJS_LIBS ?= -lqjs
CORE_DIR ?= .
install:
	@if pkg-config --exists ibus-1.0 && printf '\043include <quickjs.h>\n' | $(CC) $(CPPFLAGS) -E -x c - >/dev/null 2>&1; then \
		$(MAKE) install-light; \
	else \
		echo "Using GJS (install ibus-devel and quickjs-ng-devel for the lightweight engine)"; \
		$(MAKE) install-gjs; \
	fi

# Binary packages co-install one provider per backend via alternatives.
.PHONY: install-tools
install-tools:
	install -Dm755 linux/auto-hangul-en "$(DESTDIR)/usr/bin/auto-hangul-en$(TOOL_SUFFIX)"

install-light: install-tools
	@set -eu; build=$$(mktemp -d); trap 'rm -rf -- "$$build"' EXIT; \
	glib-compile-resources --sourcedir="$(CORE_DIR)" --generate-source --target="$$build/core.c" linux/core.gresource.xml; \
	$(CC) -Os $(CPPFLAGS) $(CFLAGS) $$(pkg-config --cflags ibus-1.0) linux/engine.c "$$build/core.c" \
		$(LDFLAGS) $$(pkg-config --libs ibus-1.0) $(QJS_LIBS) -o "$$build/engine"; \
	install -D $(INSTALL_STRIP) -m755 "$$build/engine" "$(DESTDIR)/usr/libexec/auto-hangul-en"; \
	sed 's|/usr/share/auto-hangul-en/engine.js|/usr/libexec/auto-hangul-en|' linux/auto-hangul-en.xml > "$$build/engine.xml"; \
	install -Dm644 "$$build/engine.xml" "$(DESTDIR)/usr/share/ibus/component/auto-hangul-en.xml"

install-gjs: install-tools
	install -Dm644 "$(CORE_DIR)/dubeolsik.js" "$(DESTDIR)/usr/share/auto-hangul-en/dubeolsik.js"
	install -Dm755 linux/engine.js "$(DESTDIR)/usr/share/auto-hangul-en/engine.js"
	install -Dm644 linux/auto-hangul-en.xml "$(DESTDIR)/usr/share/ibus/component/auto-hangul-en.xml"

FCITX5_LIBDIR ?= $(shell pkg-config --variable=libdir Fcitx5Core)/fcitx5
build/libautohangul.so: linux/fcitx5/engine.cpp linux/session.h linux/preferences.h linux/core.gresource.xml $(CORE_DIR)/dubeolsik.js
	pkg-config --exists --print-errors Fcitx5Core gio-2.0
	mkdir -p build
	glib-compile-resources --sourcedir="$(CORE_DIR)" --generate-source --target=build/core.c linux/core.gresource.xml
	$(CC) -Os -fPIC $(CPPFLAGS) $(CFLAGS) $$(pkg-config --cflags gio-2.0) -c build/core.c -o build/core.o
	$(CXX) -std=c++20 -Os -fPIC -shared $(CPPFLAGS) $(CXXFLAGS) $$(pkg-config --cflags Fcitx5Core gio-2.0) \
		linux/fcitx5/engine.cpp build/core.o \
		$(LDFLAGS) $$(pkg-config --libs Fcitx5Core gio-2.0) $(QJS_LIBS) -o $@

install-fcitx5: build/libautohangul.so install-tools
	install -D $(INSTALL_STRIP) -m755 $< "$(DESTDIR)$(FCITX5_LIBDIR)/libautohangul.so"
	install -Dm644 linux/fcitx5/addon.conf "$(DESTDIR)/usr/share/fcitx5/addon/autohangul.conf"
	install -Dm644 linux/fcitx5/inputmethod.conf "$(DESTDIR)/usr/share/fcitx5/inputmethod/auto-hangul-en.conf"

# Only release builds need npm. Test the exact standalone file we ship.
.PHONY: compact
compact: build/compact/.installed
	cp packaging/compact/build.js build/compact/
	node build/compact/build.js
	mkdir -p build/compact/tests
	cp dubeolsik.test.js editor.js build/compact/
	cp tests/editor.js tests/replay-keys.js build/compact/tests/
	node --test build/compact/dubeolsik.test.js build/compact/tests/editor.js
	node tests/compact.js

build/compact/.installed: packaging/compact/package.json packaging/compact/package-lock.json
	mkdir -p build/compact
	cp $^ build/compact/
	npm ci --prefix build/compact --ignore-scripts --no-audit --no-fund --include=dev
	touch $@

# Optional Kime source build, kept separate from the IBus and Fcitx packages.
.PHONY: kime test-kime test-kime-gtk test-kime-xim
kime:
	bash linux/kime/build.sh build

test-kime:
	bash linux/kime/build.sh test

test-kime-gtk: kime
	bash tests/kime-gtk.sh

test-kime-xim: kime
	bash tests/kime-xim.sh

.PHONY: test-kime-wayland test-kime-sway test-kime-xwayland
test-kime-wayland: kime
	bash tests/kime-wayland.sh

test-kime-sway: kime
	bash tests/kime-wayland.sh sway

# Kime uses a different popup policy when debug assertions are disabled.
test-kime-xwayland:
	bash linux/kime/build.sh xim-release
	KIME_XIM="$(CURDIR)/build/kime/target/release/kime-xim" bash tests/kime-xim.sh xwayland
