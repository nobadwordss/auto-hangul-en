# Kime 한영 자동 입력 설치하기

**v1.0.2부터 패키지 하나만 설치하면 됩니다.** [Kime 3.2.0](https://github.com/Riey/kime/releases/tag/v3.2.0) 기반 실험판입니다. 기존 Kime가 있어도 되고 없어도 됩니다. 별도 빌드, 설정 파일 편집, 로그아웃이 필요 없습니다.

이 패키지는 실행 도구로 연 GTK 3·4 또는 Qt 6 앱과 그 자식 프로세스에만 적용됩니다. 기존 Kime를 덮어쓰거나 로그인 시 데몬을 시작하지 않습니다. 데스크톱 전체의 기본 입력기로 사용하려면 [IBus 또는 Fcitx 5 설치 안내](../../README.md#설치)를 확인하세요.

## 1. 설치 파일 하나 받기

[정식 릴리스](https://github.com/nobadwordss/auto-hangul-en/releases/tag/v1.1.1)에서 `kime-auto-hangul-en`으로 시작하는 파일을 고르세요. 아래 링크는 모두 x86_64(amd64)용입니다.

| 배포판 | 다운로드 |
| --- | --- |
| Fedora 45 | [Kime RPM](https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm) |
| Ubuntu 24.04 LTS | [Kime DEB](https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en_1.1.1-1ubuntu24.04_amd64.deb) |
| Ubuntu 26.04 LTS | [Kime DEB](https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en_1.1.1-1ubuntu26.04_amd64.deb) |
| Debian 13 | [Kime DEB](https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en_1.1.1-1debian13_amd64.deb) |

## 2. 설치하기

파일을 받은 폴더에서 터미널을 열고 [서명과 체크섬](../../README.md#설치-전-서명-확인)을 확인한 뒤 해당 명령을 실행하세요. `.asc`는 검증용 서명입니다.

**Fedora 45**

```sh
sudo dnf install ./kime-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm
```

**Ubuntu 24.04·26.04 또는 Debian 13**

```sh
. /etc/os-release
sudo apt install "./kime-auto-hangul-en_1.1.1-1${ID}${VERSION_ID}_amd64.deb"
```

## 3. 첫 입력 확인하기

앱 메뉴에서 **Kime 한영 자동 입력 테스트**를 열거나 터미널에서 다음 명령을 실행하세요.

```sh
kime-auto-hangul-en
```

1. 창에 `gksrmf hello`를 붙여넣지 말고 **직접 타이핑**하세요.
2. 마지막에 **Space**를 한 번 더 누르세요. **한글 hello**가 보이면 성공입니다.
3. 이어서 `gpt`를 치면 영문이 유지됩니다. 공백을 누르기 전에 **F2**를 누르면 ‘헷’으로 바뀝니다.

이 창은 입력 확인용입니다. 확인을 눌러도 작성한 내용을 파일에 저장하거나 터미널에 출력하지 않습니다.

## 4. 원하는 앱에서 사용하기

`kime-auto-hangul-en` 뒤에 앱에 맞는 `gtk3`, `gtk4`, `qt6` 중 하나와 실행 명령을 붙입니다. 예시 앱은 별도로 설치돼 있어야 합니다.

| 설치된 앱 | 실행 명령 |
| --- | --- |
| GNOME 텍스트 편집기 · GTK 4 | `kime-auto-hangul-en gtk4 gnome-text-editor --standalone` |
| YAD 입력창 · GTK 3 | `kime-auto-hangul-en gtk3 yad --entry` |
| Kate · Qt 6 | `kime-auto-hangul-en qt6 kate --new` |

이미 열린 앱이 재사용되면 새 설정이 적용되지 않을 수 있습니다. 작업을 저장한 뒤 앱을 완전히 닫고 다시 시도하세요. 일반 앱 메뉴에서 평소처럼 실행하면 원래 입력기를 사용합니다. 데스크톱 전체의 Wayland 입력기, XIM 서버와 Qt 5 플러그인은 이 패키지에 포함되지 않습니다.

> SSH, 자체 입력창 등에서는 비밀번호 입력을 감지하지 못할 수 있습니다. 민감한 값을 입력하기 전에 Latin 모드 또는 일반 키보드로 바꾸세요.

## 제거하기

실행 도구로 연 앱을 종료한 뒤 Fedora에서는 `sudo dnf remove kime-auto-hangul-en`, Ubuntu·Debian에서는 `sudo apt remove kime-auto-hangul-en`을 실행하세요. 기존 Kime 설정 파일은 삭제할 필요가 없습니다.

## 단축키

| 키 | 동작 |
| --- | --- |
| Space | 단어를 확정하고 공백을 입력합니다. |
| Shift+Space | 공백 없이 확정합니다. `Codex` 뒤에 이어서 `dptj`를 치면 `Codex에서`가 됩니다. |
| Shift+F2 | 조합 중에 한영 경계와 자모 조합을 다시 고릅니다. `gksrmfabcfmf` 뒤에 한 번 누르면 ‘한글abc를’, `dkz` 뒤에 한 번 누르면 ‘앜’이 됩니다. |
| F2 | 조합 중인 단어의 한글·영문 해석을 바꿉니다. 확정 뒤에는 앱에 F2를 전달합니다. |
| Esc | 조합 중인 단어를 취소합니다. 조합 중인 글자가 없으면 Kime의 기본 단축키 설정을 따릅니다. |
| 한/영 | Kime 기본 설정에서 자동 판별과 Latin 모드를 전환합니다. |

Kime는 이미 확정된 단어를 공백 뒤에 F2로 교체할 수 없습니다. v1.1.1부터 `rm -rf`, `cp -r`, `du -sh`처럼 옵션을 보고 판별하는 짧은 명령어를 공백 뒤에도 잠시 조합 상태로 유지합니다. 자동 판별 모드는 두벌식과 QWERTY 기준입니다.

## 잘 안 될 때

| 증상 | 확인할 내용 |
| --- | --- |
| `kime-auto-hangul-en: command not found` | 다운로드한 패키지를 2단계에서 설치했는지 확인하세요. 실행 파일은 `/usr/bin/kime-auto-hangul-en`입니다. |
| 소스 빌드 중 `make: *** No rule to make target 'kime'` | 이 프로젝트의 `Makefile`이 있는 폴더인지 확인하세요. Kime 원본 저장소에는 이 빌드 대상이 없습니다. |
| `Unable to find libclang` 또는 Rust 버전 오류 | [소스 빌드 준비](#준비하기)에 나온 Clang 개발 패키지와 최신 Rust 안정판을 확인한 뒤 `make kime`을 다시 실행하세요. |
| `Build Kime first` 또는 `Install GTK … development headers` | 소스 빌드용 실행 도구를 사용한 경우입니다. 해당 GTK 개발 패키지를 설치한 뒤 같은 폴더에서 다시 빌드하세요. |
| `gksrmf`가 그대로 나옴 | 입력창에 커서를 놓고 한/영 키로 Hangul 모드인지 확인하세요. |
| Esc를 누른 뒤 영어만 입력됨 | [Kime 기본 설정](https://github.com/Riey/kime/blob/v3.2.0/res/default_config.yaml)에서는 조합 중인 글자가 없을 때 Esc가 Latin 모드로 바꿉니다. 한/영 키 또는 오른쪽 Alt를 한 번 누르면 다시 자동 판별합니다. 단축키를 바꿨다면 직접 지정한 전환 키를 쓰세요. |
| 테스트 창에서는 되지만 다른 앱에서는 안 됨 | 앱이 기존 프로세스를 재사용하면 새 설정이 전달되지 않습니다. 작업을 저장하고 앱을 완전히 종료한 뒤 실행 도구로 다시 여세요. Flatpak·Snap 등 격리된 앱은 호스트의 외부 모듈을 불러오지 못할 수 있습니다. |

## 개발자용 소스 빌드

패키지 설치를 마쳤다면 이 절은 건너뛰세요. Kime 소스를 수정하거나 별도 백엔드를 검사하는 경우에만 필요합니다.

### 준비하기

터미널에서 **사용 중인 배포판에 해당하는 명령만** 실행하세요. 관리자 권한은 아래 준비 도구를 설치할 때만 씁니다.

**Fedora 45**

```sh
sudo dnf install rust cargo gcc gcc-c++ make meson ninja-build pkgconf-pkg-config \
  clang-devel clang-libs libxkbcommon-devel gtk4-devel gtk3-devel \
  curl unzip patch tar gzip util-linux zenity
```

**Ubuntu 24.04·26.04 또는 Debian 13**

```sh
sudo apt update
sudo apt install build-essential meson ninja-build pkg-config libclang-dev \
  libxkbcommon-dev libgtk-4-dev libgtk-3-dev libglib2.0-bin libgtk-3-bin \
  curl unzip patch tar gzip util-linux zenity
```

Ubuntu·Debian에서는 Rust와 Cargo도 필요합니다. 설치하지 않았거나 배포판 버전이 오래됐다면 [Rust 공식 안내](https://rust-lang.org/tools/install/)에 따라 최신 안정판을 설치하고 터미널을 다시 여세요. 이미 rustup을 사용한다면 `rustup update stable`로 갱신할 수 있습니다.

**준비 확인** · 다음 명령이 각각 버전을 출력해야 합니다. Meson은 1.1 이상이 필요합니다.

```sh
rustc --version
cargo --version
meson --version
pkg-config --modversion gtk4
zenity --version
```

### 소스 받기와 빌드

아래 명령은 홈 폴더에 소스 ZIP을 내려받고 압축을 풉니다. 이미 [소스 ZIP](https://github.com/nobadwordss/auto-hangul-en/archive/refs/tags/v1.1.1.zip)을 풀었다면 `Makefile`과 `linux`가 보이는 폴더에서 `make kime`만 실행하세요.

```sh
cd "$HOME" &&
curl -fL https://github.com/nobadwordss/auto-hangul-en/archive/refs/tags/v1.1.1.zip -o auto-hangul-en-1.1.1.zip &&
unzip -q auto-hangul-en-1.1.1.zip &&
cd auto-hangul-en-1.1.1 &&
make kime
```

첫 빌드에는 인터넷 연결이 필요합니다. [빌드 도구](build.sh)가 Kime 원본의 SHA-256을 확인하고 [패치](kime-3.2.0.patch)를 적용한 다음 Rust 의존성을 내려받아 컴파일합니다. 마지막에 **`Built Kime 3.2.0 in …/build/kime/stage`**가 나오면 준비가 끝났습니다. 소스 폴더는 계속 보관하세요.

> `sudo make install`을 실행하지 마세요. 이 저장소의 기본 설치 대상은 IBus입니다. Kime 실험판은 `make kime`으로 만든 폴더에서 바로 실행합니다.

소스에서 빌드한 GTK 모듈은 프로젝트 폴더에서 다음과 같이 확인하세요.

```sh
linux/kime/run-gtk 4 zenity --entry --title="Kime test" --text="gksrmf hello"
```

GTK 3용 YAD가 설치돼 있다면 `linux/kime/run-gtk 3 yad --entry`로도 확인할 수 있습니다.

### 직접 빌드한 Kime 설정

**위 실행 도구를 사용하는 경우 이 단계는 건너뛰세요.** 정식 Kime에는 이 설정이 없습니다. 패치한 Kime를 직접 실행하는 경우에만 적용됩니다. Qt 모듈을 빌드하려면 해당 버전의 개발 파일과 비공개 헤더도 필요합니다. [Kime 원본 빌드 안내](https://github.com/Riey/kime/blob/v3.2.0/README.ko.md#소스에서-빌드하기)를 참고하세요.

기본값은 꺼짐입니다. `~/.config/kime/config.yaml`의 기존 `engine` 항목에 아래 설정을 합친 뒤 패치한 Kime와 앱을 다시 시작하세요. `default_category`는 한글 모드로 시작하려는 경우에만 필요합니다.

```yaml
engine:
  auto_hangul_en: true
  default_category: Hangul
```

기존 한글 조합 방식으로 돌아가려면 `auto_hangul_en`을 `false`로 바꾸고 앱별 실행 도구 없이 실행하세요. 정식 Kime의 엔진 라이브러리와 이 빌드의 입력 모듈을 섞지 마세요.

## 검증과 제한

[보안 감사 보고서](../../docs/security-audit.ko.md)에 민감 입력과 로그 검증 범위를 정리했습니다. 이 패치의 XIM·Wayland 서버는 상세 로그를 요청해도 최대 INFO 수준으로 기록합니다. 별도로 켠 `WAYLAND_DEBUG`에는 입력 정보가 포함될 수 있으므로 모의 입력으로만 검사하세요.

- `make test-kime`은 Kime 기본 엔진 테스트와 자동 판별, 취소, 단축키, 입력란 간 상태 분리 테스트를 실행합니다.
- `make test-kime-gtk`는 빌드 후 격리된 X11에서 GTK 3·4 입력란과 비밀번호 입력을 검사합니다. 두 버전의 GTK 개발 파일, Python 3과 PyGObject, GTK 타입 정보, Xvfb, xvfb-run, xauth, xdotool, dbus-run-session이 필요합니다.
- `make test-kime-xim`은 별도 Xvfb에서 Kime XIM 서버를 실행하고 xterm과 Xlib 클라이언트에 키를 보냅니다. Xvfb, xvfb-run, xauth, xdotool, xprop, xterm, libX11 개발 파일, `ko_KR.UTF-8` 로캘, 한글 글꼴 Noto Sans CJK KR이 필요합니다.
- `make test-kime-xwayland`는 XIM 서버를 릴리스 설정으로 빌드하고 KWin이 띄운 XWayland에서 같은 검사를 반복합니다. 위 XIM 준비물 중 Xvfb 대신 KWin, XWayland, xrandr, dbus-run-session, libei, Python 3과 PyGObject가 필요합니다.
- `make test-kime-wayland`는 별도 D-Bus와 가상 KWin에서 Wayland 입력과 Qt 플러그인을 따로 검사합니다. KWin, libei, dbus-run-session, PyGObject, GTK 4 타입 정보, PyQt5·PyQt6, Qt 5·6 개발 파일과 비공개 헤더, 두 버전의 Qt Wayland 플러그인이 필요합니다.
- `make test-kime-sway`는 Xvfb 안에 별도 Sway를 띄워 GTK 4와 Qt 6의 Wayland 입력을 검사합니다. Sway의 X11 백엔드, Xvfb, xvfb-run, xauth, xdotool, dbus-run-session, PyGObject, GTK 4 타입 정보, PyQt6, Qt 6 Wayland 플러그인이 필요합니다.
- Fedora 45의 가상 KWin 6.8.4에서 Qt 5.15.18·Qt 6.11.2·GTK 4가 Wayland의 `input-method-v1`으로 동작했습니다. Sway 1.12에서는 GTK 4와 Qt 6가 `input-method-v2`로 동작했습니다. Qt 5·6은 각 버전의 Kime 플러그인을 직접 로드하는 방식도 확인했습니다. 한영 혼용, F2, Shift+Space, Backspace, Esc, Tab으로 입력란 이동, 비밀번호 원문 입력을 검사했습니다. Qt에서는 조합 중인 한글이 앱에 전달되고 비밀번호는 조합되지 않는 것도 확인했습니다.
- X11에서는 Xvfb로 GTK 3·4 모듈을 검사했습니다. xterm 411에서 Kime XIM 조합창이 단어 길이에 맞춰 늘어나는지, 한영 혼용과 F2 교정이 되는지, 터미널 에코를 껐다 켜면 원문 입력과 자동 판별이 전환되는지 확인했습니다. 별도 Xlib 클라이언트에서는 `한글`이 조합 중에 전달되고 Enter를 누르면 한 번만 확정됐습니다. 가상 KWin 6.8.4의 XWayland 24.1.15에서도 xterm의 Root·OverTheSpot 방식과 Xlib 콜백 방식이 모두 통과했습니다. 기존 Kime 릴리스의 XWayland 조합창 숨김 설정은 자동 판별을 켠 경우에만 해제합니다.
- 앱이 비밀번호나 PIN 입력란으로 표시하면 자동 판별을 건너뜁니다. 로컬 터미널에서 줄 편집이 켜져 있고 에코가 꺼져 있어도 변환을 중지합니다. XIM, SSH, 입력 목적을 알리지 않는 앱에서는 비밀번호를 입력하기 전에 Latin 모드로 바꾸세요.

Kime 원본과 패치가 포함된 빌드에는 [Kime의 GPL 라이선스](https://github.com/Riey/kime/blob/v3.2.0/LICENSE)가 적용됩니다. 공통 판별 코드와 생성 단어표의 출처는 [프로젝트 라이선스 안내](../../README.md#라이선스)에 있습니다.
