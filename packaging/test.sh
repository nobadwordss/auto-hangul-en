#!/usr/bin/env bash
# Install the resulting files in a clean runtime image, separate from the compiler.
set -euo pipefail
source /etc/os-release
case "$ID" in
    fedora)
        dnf -y install /out/*.x86_64.rpm dbus-daemon python3-gobject gobject-introspection python3-pyqt6-base \
            xorg-x11-server-Xvfb xorg-x11-xauth xdotool dejavu-sans-fonts
        ;;
    ubuntu|debian)
        export DEBIAN_FRONTEND=noninteractive
        apt-get update -qq
        apt-get install -y --no-install-recommends /out/*.deb dbus-daemon python3-gi gir1.2-ibus-1.0 \
            gir1.2-gtk-3.0 gir1.2-gtk-4.0 xvfb xauth xdotool python3-pyqt6 qt6-qpa-plugins fonts-dejavu-core
        ;;
    *) exit 1 ;;
esac
dbus-run-session -- xvfb-run -a timeout 20 python3 tests/settings.py
bash tests/installed.sh
bash tests/kime-installed.sh
