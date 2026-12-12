# Kime에서 한영 자동 입력 사용하기

[Riey/kime 3.2.0](https://github.com/Riey/kime/releases/tag/v3.2.0)에 한영 자동 판별 기능을 추가한 **실험용 소스 빌드**입니다. Kime의 한글 모드에서 이 프로젝트의 [공통 판별 엔진](../../dubeolsik.js)을 사용합니다. 기존 Kime 정식판은 이 설정을 지원하지 않습니다.

## 앱 하나에서 먼저 사용하기

이 저장소의 최상위 폴더에서 실행합니다. 이미 실행 중인 앱이 창을 재사용하면 새 환경 변수가 적용되지 않을 수 있습니다. 새 프로세스로 실행되는 GTK 앱을 사용하세요.

```sh
make kime
linux/kime/run-gtk 4 zenity --entry --text="gksrmf hello 입력 후 공백"
```

GTK 3 앱에서는 아래처럼 첫 인자를 바꿉니다.

```sh
linux/kime/run-gtk 3 yad --entry --text="gksrmf hello 입력 후 공백"
```

`gksrmf hello`를 입력하고 공백을 누르면 **한글 hello**가 됩니다. 실행 도구는 해당 프로세스와 그 자식 프로세스에만 Kime 모듈과 자동 판별을 지정합니다. 창을 닫으면 기존 앱과 데스크톱 입력 설정은 그대로 유지됩니다. Kime 데몬을 따로 실행할 필요가 없습니다.

| 키 | 동작 |
| --- | --- |
| Space | 단어를 확정하고 공백을 입력합니다. |
| Shift+Space | 공백 없이 확정합니다. `Codex` 뒤에 이어서 `dptj`를 치면 `Codex에서`가 됩니다. |
| Shift+F2 | 조합 중에 한영 경계와 자모 조합을 다시 고릅니다. `gksrmfabcfmf` 뒤에 한 번 누르면 ‘한글abc를’, `dkz` 뒤에 한 번 누르면 ‘앜’이 됩니다. |
| F2 | 조합 중인 단어의 한글·영문 해석을 바꿉니다. 확정 뒤에는 앱에 F2를 전달합니다. |
| Esc | 조합 중인 단어를 취소합니다. 조합 중인 글자가 없으면 Kime의 기본 단축키 설정을 따릅니다. |
| 한/영 | Kime 기본 설정에서 자동 판별과 Latin 모드를 전환합니다. |

Kime 엔진에서 커서 앞의 단어를 확인해 교체할 수 없어 공백 뒤 F2 교정은 지원하지 않습니다. 자동 판별 모드는 두벌식과 QWERTY 기준입니다.

## 빌드 준비

Linux에서 최근 버전의 Rust와 Cargo, C/C++ 컴파일러, libclang, Make, Meson 1.1 이상, Ninja, pkg-config, curl, patch, tar, sha256sum, flock, libxkbcommon 개발 파일, 사용할 GTK 버전의 개발 파일과 모듈 캐시 도구가 필요합니다. Qt 플러그인을 빌드하려면 해당 Qt 버전의 개발 파일과 비공개 헤더도 필요합니다. [Kime의 빌드 안내](https://github.com/Riey/kime/blob/v3.2.0/README.ko.md#소스에서-빌드하기)도 참고하세요.

첫 빌드에서 Kime 소스와 Cargo 의존성을 내려받습니다. [빌드 스크립트](build.sh)는 소스의 SHA-256을 확인하고 [패치](kime-3.2.0.patch)를 적용한 뒤 잠금 파일에 지정된 버전으로 빌드합니다. 결과는 `build/kime/stage/`에만 설치합니다. 빠른 개발 빌드는 `KIME_PROFILE=debug make kime`으로 실행합니다.

## Kime 설정으로 켜기

이 패치를 포함해 빌드한 Kime를 직접 실행할 때는 기본값이 꺼져 있습니다. `~/.config/kime/config.yaml`의 기존 `engine` 항목에 아래 설정을 합친 뒤 앱과 Kime를 다시 시작하세요. `default_category`는 한글 모드로 시작하려는 경우에만 필요합니다. 위의 앱별 실행 도구는 이 단계를 생략할 수 있습니다.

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
