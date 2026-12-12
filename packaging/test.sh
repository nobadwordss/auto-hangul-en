#!/usr/bin/env bash
# Install the resulting files in a clean runtime image, separate from the compiler.
set -euo pipefail
source /etc/os-release
case "$ID" in
    fedora)
        dnf -y install /out/*.x86_64.rpm dbus-daemon python3-gobject
        ;;
    ubuntu|debian)
        export DEBIAN_FRONTEND=noninteractive
        apt-get update -qq
        apt-get install -y --no-install-recommends /out/*.deb dbus-daemon python3-gi gir1.2-ibus-1.0
        ;;
    *) exit 1 ;;
esac
bash tests/installed.sh
