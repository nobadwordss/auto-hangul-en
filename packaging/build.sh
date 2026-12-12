#!/usr/bin/env bash
# Container entry point. /source.tar.gz is a git archive with a versioned prefix.
set -euo pipefail
version=${1:?expected version}
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
source /etc/os-release
export DEBIAN_FRONTEND=noninteractive
case "$ID" in
    fedora)
        dnf -y install rpm-build redhat-rpm-config gcc gcc-c++ make pkgconf-pkg-config \
            glib2-devel ibus-devel fcitx5-devel quickjs-ng-devel tar gzip
        top=$(mktemp -d)
        mkdir "$top/SOURCES"
        cp /source.tar.gz "$top/SOURCES/auto-hangul-en-$version.tar.gz"
        sed "s/^Version:.*/Version:        $version/" packaging/auto-hangul-en.spec > "$top/auto-hangul-en.spec"
        rpmbuild -ba --define "_topdir $top" "$top/auto-hangul-en.spec"
        cp "$top"/RPMS/x86_64/{ibus,fcitx5}-auto-hangul-en-"$version"-*.rpm "$top"/SRPMS/*.src.rpm /out/
        ;;
    ubuntu|debian)
        apt-get update -qq
        apt-get install -y --no-install-recommends build-essential pkg-config libglib2.0-dev \
            libfcitx5core-dev libibus-1.0-dev ca-certificates curl
        bash packaging/deb.sh "$version" /out
        ;;
    *) exit 1 ;;
esac
