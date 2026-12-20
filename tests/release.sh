#!/usr/bin/env bash
# Exercise release metadata and asset selection without signing or publishing.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
source "$root/packaging/version.sh"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
export GITHUB_REPOSITORY=nobadwordss/auto-hangul-en
current=$(awk '/^Version:/ {print $2}' "$root/packaging/auto-hangul-en.spec")
grep -Fq "<version>$current</version>" "$root/linux/auto-hangul-en.xml"
grep -Fxq "Version=$current" "$root/linux/fcitx5/addon.conf"
grep -Fq "<key>CFBundleShortVersionString</key><string>$current</string>" "$root/macos/Info.plist"

check_release() {
    local input=$1 expected=$2 kind=$3 flags=$4
    release_version "$input"
    [[ $package_version == "$expected" && ${release_flags[*]} == "$flags" ]]
    mkdir -p "$work/$input/dist"
    cd "$work/$input"
    touch "dist/auto-hangul-en-$expected-1.fc45.src.rpm"
    for engine in ibus fcitx5 kime; do
        touch "dist/$engine-auto-hangul-en-$expected-1.fc45.x86_64.rpm"
        for distro in ubuntu24.04 ubuntu26.04 debian13; do
            touch "dist/$engine-auto-hangul-en_${expected}-1${distro}_amd64.deb"
        done
    done
    bash "$root/packaging/release.sh" "$input" >/dev/null
    grep -Fq "v$input $kind" notes.md
    if [[ $input == 1.1.0 || $input == 1.1.1 ]]; then
        test -s "$root/assets/typing-$input.png"
        grep -Fq "https://raw.githubusercontent.com/$GITHUB_REPOSITORY/v$input/assets/typing-$input.png" notes.md
        grep -Fq "/blob/v$input/docs/accuracy.ko.md" notes.md
        [[ $(grep -c '^## v' notes.md) == 1 ]]
        grep -Fq "## v${input}에서 달라진 점" notes.md
    fi
    if [[ $input == "$current" ]]; then
        for file in dist/*.deb dist/*.rpm; do
            grep -Fq "/download/v$input/${file#dist/}" "$root/README.md"
            if [[ $file == dist/kime-* ]]; then
                grep -Fq "/download/v$input/${file#dist/}" "$root/linux/kime/README.md"
            fi
        done
    fi
    if [[ $channel == stable ]]; then
        grep -Fq "kime-auto-hangul-en" notes.md
        grep -Fq "Shift+F2" notes.md
        grep -Fq "/blob/v$input/linux/kime/README.md" notes.md
        grep -Fq "/blob/v$input/docs/security-audit.ko.md" notes.md
    fi
    [[ $(wc -l < dist/SHA256SUMS) == 13 ]]
    for file in dist/*.deb dist/*.x86_64.rpm; do
        grep -Fq "/download/v$input/${file#dist/})" notes.md
    done
}

check_release 1.1.1 1.1.1 '정식 릴리스' '--latest'
grep -Fq '46.5%' notes.md
grep -Fq '96.24%' notes.md
check_release 1.1.0 1.1.0 '정식 릴리스' '--latest'
grep -Fq '95.93%' notes.md
check_release 1.0.2 1.0.2 '정식 릴리스' '--latest'
check_release 1.1.0-beta.1 '1.1.0~beta.1' '베타 버전' '--prerelease --latest=false'
check_release 1.1.0-rc.2 '1.1.0~rc.2' '출시 후보' '--prerelease --latest=false'
for invalid in 1.0 1.0.0-rc 1.0.0-alpha.1 1.0.0-rc.01 01.0.0 1.0.0/other; do
    if release_version "$invalid" 2>/dev/null; then
        echo "Unexpected version accepted: $invalid" >&2
        exit 1
    fi
done
echo "Stable, beta and release candidate checks passed"
