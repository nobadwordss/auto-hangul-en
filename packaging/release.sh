#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/version.sh"
release_version "${1:?expected version}"
repo="https://github.com/${GITHUB_REPOSITORY:?}"
base="$repo/releases/download/v$version"
rpm="auto-hangul-en-$package_version-1.fc45"
case "$channel" in
    stable) kind='정식 릴리스' ;;
    beta)   kind='베타 버전' ;;
    rc)     kind='출시 후보' ;;
esac
cat > notes.md <<NOTES
한영 자동 입력기 **v$version ${kind}**입니다. 두벌식 한글과 QWERTY 영문을 한/영 키로 전환하지 않고 이어서 입력할 수 있습니다.

NOTES
readme="$(dirname "$0")/../README.md"
if [[ $channel == stable ]] && grep -Fxq "<!-- typing-$version-start -->" "$readme"; then
    awk -v start="<!-- typing-$version-start -->" -v end="<!-- typing-$version-end -->" '
        $0 == start { emit = 1; next }
        emit && $0 == end { done = 1; exit }
        emit { print }
        END { if (!done) exit 1 }
    ' "$readme" |
        sed -e "s|(assets/|(https://raw.githubusercontent.com/$GITHUB_REPOSITORY/v$version/assets/|g" \
            -e "s|(docs/|($repo/blob/v$version/docs/|g" >> notes.md
    grep -Fq "/assets/typing-$version.png)" notes.md
    printf '\n### 자주 쓰는 키\n\n' >> notes.md
fi
cat >> notes.md <<NOTES
- \`Claude Code gkrh Codex\`를 입력하면 **Claude Code 하고 Codex**가 됩니다.
- IBus와 Fcitx 5에서는 입력 중이나 공백을 한 번 누른 직후 **F2**로 다른 후보를 선택할 수 있습니다.
- **Shift+Space**로 공백 없이 현재 구간을 확정할 수 있습니다.
- **Shift+F2**로 조합 중 한영 경계나 자모 조합을 고를 수 있습니다.

### Kime 앱별 입력기

Kime 3.2.0 기반 실험판입니다. 설치 후 앱 메뉴에서 **Kime 한영 자동 입력 테스트**를 열거나 터미널에서 \`kime-auto-hangul-en\`을 실행하세요. GTK 3·4와 Qt 6 앱에서 사용할 수 있습니다. 기존 Kime와 시스템 기본 입력기 설정은 바뀌지 않습니다. Kime의 F2 교정은 공백을 누르기 전까지 지원합니다.

[Kime 설치와 사용법]($repo/blob/v$version/linux/kime/README.md) · [소스 RPM과 Rust 의존 소스]($base/$rpm.src.rpm) · [입력 보호 안내]($repo/blob/v$version/docs/security-audit.ko.md)

**x86_64(amd64)** 환경에서 배포판과 데스크톱에 맞는 파일 하나를 선택하세요.

| 배포판 | GNOME · IBus | KDE Plasma · Fcitx 5 | Kime · 앱별 실행 |
| --- | --- | --- | --- |
NOTES
files=("$rpm.src.rpm")
for distro in fedora45 ubuntu24.04 ubuntu26.04 debian13; do
    case "$distro" in
        fedora45) name='Fedora 45'; suffix="$rpm.x86_64.rpm" ;;
        ubuntu*) name="Ubuntu ${distro#ubuntu} LTS" ;;
        debian*) name="Debian ${distro#debian}" ;;
    esac
    if [[ $distro != fedora45 ]]; then
        suffix="auto-hangul-en_${package_version}-1${distro}_amd64.deb"
    fi
    files+=("ibus-$suffix" "fcitx5-$suffix" "kime-$suffix")
    echo "| $name | [IBus](${base}/ibus-$suffix) | [Fcitx 5](${base}/fcitx5-$suffix) | [Kime](${base}/kime-$suffix) |" >> notes.md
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

각 배포판의 새 컨테이너에서 설치와 IBus·Fcitx 5·Kime 입력을 검사했습니다. KDE Plasma는 가상 Wayland 세션에서 확인했습니다. [데스크톱 검증 범위]($repo/blob/v$version/README.md#검증-범위)

SSH 원격 프롬프트나 숨김 상태를 알리지 않는 앱에서는 비밀번호를 입력하기 전에 원문 입력 또는 일반 키보드를 선택하세요.
NOTES
