#!/usr/bin/env bash
# Container entry point. /source.tar.gz is a git archive with a versioned prefix.
set -euo pipefail
source "$(dirname "$0")/version.sh"
release_version "${1:?expected version}"
source /etc/os-release
export DEBIAN_FRONTEND=noninteractive
case "$ID" in
    fedora)
        dnf -y install rpm-build redhat-rpm-config gcc gcc-c++ make pkgconf-pkg-config \
            gtk3-devel gtk4-devel qt6-qtbase-private-devel qt6-qtbase-devel cargo rust \
            glib2-devel ibus-devel fcitx5-devel quickjs-ng-devel tar gzip
        top=$(mktemp -d)
        mkdir "$top/SOURCES"
        cp /kime/kime-3.2.0.tar.gz "$top/SOURCES/"
        cp /source.tar.gz "$top/SOURCES/auto-hangul-en-$version.tar.gz"
        sed -e "s/^Version:.*/Version:        $package_version/" \
            -e "/^Source0:/s/%{version}/$version/g" \
            -e "s/^%autosetup /%autosetup -n %{name}-$version /" \
            packaging/auto-hangul-en.spec > "$top/auto-hangul-en.spec"
        rpmbuild -ba --define "_topdir $top" "$top/auto-hangul-en.spec"
        cp "$top"/RPMS/x86_64/{ibus,fcitx5,kime}-auto-hangul-en-"$package_version"-*.rpm "$top"/SRPMS/*.src.rpm /out/
        ;;
    ubuntu|debian)
        apt-get update -qq
        apt-get install -y --no-install-recommends build-essential pkg-config libglib2.0-dev \
            libgtk-3-dev libgtk-4-dev qt6-base-dev qt6-base-private-dev qt6-base-dev-tools \
            libfcitx5core-dev libibus-1.0-dev ca-certificates curl
        bash packaging/deb.sh "$version" /out
        ;;
    *) exit 1 ;;
esac
