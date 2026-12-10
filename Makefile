# Both backends use the same candidate function as the browser demo.
.PHONY: install install-light install-gjs
install:
	@if pkg-config --exists ibus-1.0 && printf '\043include <quickjs.h>\n' | $(CC) $(CPPFLAGS) -E -x c - >/dev/null 2>&1; then \
		$(MAKE) install-light; \
	else \
		echo "Using GJS (install ibus-devel and quickjs-ng-devel for the lightweight engine)"; \
		$(MAKE) install-gjs; \
	fi

install-light:
	@set -eu; build=$$(mktemp -d); trap 'rm -rf -- "$$build"' EXIT; \
	glib-compile-resources --sourcedir=. --generate-source --target="$$build/core.c" linux/core.gresource.xml; \
	$(CC) -Os $(CPPFLAGS) $(CFLAGS) $$(pkg-config --cflags ibus-1.0) linux/engine.c "$$build/core.c" \
		$(LDFLAGS) $$(pkg-config --libs ibus-1.0) -lqjs -o "$$build/engine"; \
	install -Dsm755 "$$build/engine" "$(DESTDIR)/usr/libexec/auto-hangul-en"; \
	sed 's|/usr/share/auto-hangul-en/engine.js|/usr/libexec/auto-hangul-en|' linux/auto-hangul-en.xml > "$$build/engine.xml"; \
	install -Dm644 "$$build/engine.xml" "$(DESTDIR)/usr/share/ibus/component/auto-hangul-en.xml"

install-gjs:
	install -Dm644 dubeolsik.js "$(DESTDIR)/usr/share/auto-hangul-en/dubeolsik.js"
	install -Dm755 linux/engine.js "$(DESTDIR)/usr/share/auto-hangul-en/engine.js"
	install -Dm644 linux/auto-hangul-en.xml "$(DESTDIR)/usr/share/ibus/component/auto-hangul-en.xml"
