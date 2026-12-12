#!/usr/bin/env bash
set -euo pipefail
version=${1:?expected version}
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
repo="https://github.com/${GITHUB_REPOSITORY:?}"
base="$repo/releases/download/v$version"
rpm="auto-hangul-en-$version-1.fc45"
cat > notes.md <<NOTES
두벌식 한글과 QWERTY 영문을 한/영 전환 없이 입력할 수 있는 Linux용 사전 릴리스입니다.
**x86_64(amd64)** 환경에서 배포판과 데스크톱에 맞는 파일 하나를 선택하세요.

| 배포판 | GNOME · IBus | KDE Plasma · Fcitx 5 |
| --- | --- | --- |
NOTES
files=("$rpm.src.rpm")
for distro in fedora45 ubuntu24.04 ubuntu26.04 debian13; do
    case "$distro" in
        fedora45) name='Fedora 45'; suffix="$rpm.x86_64.rpm" ;;
        ubuntu*) name="Ubuntu ${distro#ubuntu} LTS" ;;
        debian*) name="Debian ${distro#debian}" ;;
    esac
    if [[ $distro != fedora45 ]]; then
        suffix="auto-hangul-en_${version}-1${distro}_amd64.deb"
    fi
    files+=("ibus-$suffix" "fcitx5-$suffix")
    echo "| $name | [IBus](${base}/ibus-$suffix) | [Fcitx 5](${base}/fcitx5-$suffix) |" >> notes.md
done
(
    cd dist
    [[ $(find . -type f | wc -l) == ${#files[@]} ]]
    sha256sum "${files[@]}" > SHA256SUMS
    sha256sum --check SHA256SUMS
)
cat >> notes.md <<NOTES

[설치 및 설정 방법]($repo/blob/v$version/README.md#설치) · [SHA256SUMS]($base/SHA256SUMS) · [브라우저 데모](https://nobadwordss.github.io/auto-hangul-en/)

[OpenPGP 공개키]($base/auto-hangul-en.asc) · [체크섬 서명]($base/SHA256SUMS.asc)

주 키 지문은 \`0422 459E D2A8 351C 2D38 095D AABE D867 AAF2 2000\`입니다.
RPM에는 서명이 내장되어 있고 DEB에는 파일별로 분리 서명(\`.deb.asc\`)을 제공합니다. 설치 전 위 안내에 따라 체크섬 서명과 파일을 확인하세요. 소스 RPM은 재빌드용입니다.

각 배포판의 새 컨테이너에서 설치와 IBus·Fcitx 5 입력을 검사했습니다. 실제 Plasma 데스크톱은 아직 검증하지 못했습니다. SSH 원격 프롬프트나 숨김 상태를 알리지 않는 앱에서는 비밀번호를 입력하기 전에 원문 입력 또는 일반 키보드를 선택하세요.
NOTES
