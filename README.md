<img src="assets/icon.svg" width="64" height="64" alt="">

# 한영 자동 입력기

## Fedora 데스크톱 입력기

두벌식·영문 자동 입력기입니다. GNOME에서는 IBus, KDE Plasma에서는 [Fcitx 5](#kde-plasma-fcitx-5)로 사용합니다. 모든 판은 브라우저 데모와 같은 한영 판정 코드를 실행합니다.

| 조합 중 누르는 키 | 동작 |
| --- | --- |
| F2 | 현재 단어의 한글·영문 후보 교체. 한영 혼용 후보에서는 전체 영문 → 전체 한글 → 자동 후보 순환. 고른 결과는 기억 |
| Tab | 현재 단어 확정 후 앱의 Tab 동작 실행 |
| Backspace | 마지막 물리 키 입력 한 개 삭제 |
| Esc | 현재 조합 취소. 조합 중이 아니면 앱에 전달 |
| Space, 문장 부호 | 현재 단어 확정 후 해당 키 입력 |
| Shift+Space | 공백 없이 현재 구간 확정. `Codex` → Shift+Space → `dptj` → Space를 누르면 ‘Codex에서 ’ 입력 |
| 한/영 | 자동 변환과 영문 입력 전환. GNOME 상단 표시줄에 **한A** 또는 **A**로 표시 |

**터미널은 영문으로 시작합니다.** 셸 명령은 짧은 영문이라 `dnf`가 ‘울’로 읽히는 식으로 한글과 겹치기 쉽습니다. Ptyxis·GNOME 터미널처럼 자신을 터미널로 알리는 앱에서는 키를 그대로 보내고, 한/영 키를 누르면 자동 변환을 씁니다. 이 선택은 다시 바꿀 때까지 터미널 전체에 유지됩니다. T3 Code 같은 Electron 앱의 내장 터미널은 터미널로 알리지 않아 자동 변환으로 시작합니다.

한/영 키가 없는 US 키보드에서는 오른쪽 Alt를 한/영 키로 바꿀 수 있습니다. `gsettings set org.gnome.desktop.input-sources xkb-options "['korean:ralt_hangul']"`를 실행하세요. 이미 다른 옵션을 쓰고 있다면 목록에 추가합니다. 상단 표시줄의 입력 소스 메뉴에서도 전환할 수 있습니다.

**비밀번호 프롬프트에서는 변환하지 않습니다.** sudo·ssh·passwd가 비밀번호를 받는 동안 터미널은 줄 단위 입력을 유지한 채 화면 표시를 끕니다. 내 계정의 터미널 중 하나가 이 상태면 조합 중인 글자를 화면에 보이지 않고 키를 그대로 보냅니다. 입력기는 어느 터미널에 포커스가 있는지 알 수 없으므로, 그동안에는 다른 앱에서도 변환이 멈춥니다. **ssh로 접속한 원격 서버의 프롬프트는 감지하지 못합니다.** 원격에서 sudo를 쓰기 전에는 한/영 키로 영문 입력을 선택하세요.

**입력한 키를 그대로 보내려면** GNOME 설정 → 키보드 → 입력 소스에서 한국어의 **한영 원문 입력**도 추가하세요. 입력하기 전에 Super+Space 또는 상단 입력 소스 메뉴로 **원**을 선택하고, 자동 변환을 다시 쓰려면 **한A**로 돌아옵니다. 비밀번호·PIN으로 표시된 입력란은 자동 소스에서도 변환을 건너뜁니다. YAD·Zenity처럼 숨김 입력란을 일반 필드로 알리는 앱에서는 원문 소스를 직접 선택해야 합니다.

영문 뒤의 조사와 자주 붙는 명사·접미사를 자동으로 구분합니다. `Brmq`는 ‘B급’, `Enterzlfmf`는 ‘Enter키를’, `Codexdptjsms`는 ‘Codex에서는’이 됩니다. 자동 판정이 어려운 조합에는 Shift+Space로 경계를 지정할 수 있습니다.

반대 방향도 인식합니다. `cosjfA`는 ‘채널A’, `cosjfAdptj`는 ‘채널A에서’, `roffjrtlS`는 ‘갤럭시S’가 됩니다. 쌍자음·ㅒ·ㅖ를 입력하는 Shift 키와 영문 대문자가 겹칠 때는 자연스럽게 조합되는 한글을 우선합니다.

‘몇m이나’, ‘수십km’, ‘올레tv에서’, ‘찬성vs반대’처럼 짧은 소문자가 붙으면 앞의 수량 표현이나 약어 양쪽의 한글을 이용해 나눕니다. ‘많이’와 ‘만g이’는 같은 키로 입력되므로 이 경우에는 ‘많이’를 표시합니다. ‘만g’을 입력하려면 ‘만’ 다음에 Shift+Space로 경계를 확정한 뒤 `g`를 입력합니다.

판정은 조합 중인 한 어절만 봅니다. 같은 키가 한글로도 영어로도 읽히면 일반 빈도 사전에서 더 흔한 쪽을 표시합니다. 그래서 `work`는 영어로, `vlt`는 ‘핏’으로 나옵니다. `xl`은 ‘티’가 기본이므로 크기를 쓸 때는 F2를 누릅니다. ‘m사이즈’처럼 붙여 쓰면 자동으로 구분합니다.

**고친 단어는 기억합니다.** ‘울’에서 F2를 눌러 `dnf`로 확정하면, 그다음부터 `dnf`는 영어로 나옵니다. `deb` 다음에 Shift+Space를 누르고 ‘패키지’를 입력하면, 그다음부터 `debvozlwl`은 ‘deb패키지’가 됩니다. 기억한 단어를 F2로 다시 한글로 확정하면 잊습니다. 기억하는 것은 직접 고친 영문 키열뿐이며 `~/.local/share/auto-hangul-en/learned.txt`에 본인만 읽을 수 있게 저장합니다. 이 파일에서 줄을 지우면 그 단어를 잊고, 다음 로그인부터 반영됩니다. 비밀번호 입력란과 비밀번호 프롬프트에서는 아무것도 기억하지 않습니다. 브라우저 데모는 같은 내용을 브라우저 저장소에 둡니다.

[정확도, 단어표를 만드는 방법, Wayland 검증](docs/accuracy.ko.md)

**검증**은 프로젝트 루트에서 `bash tests/desktop.sh`로 실행합니다. 임시 디렉터리에 설치 파일을 만들고, 전용 D-Bus·IBus·Xvfb 세션에서 YAD(GTK 3)와 Zenity(GTK 4)의 실제 입력란을 검사합니다. 실행에는 선택한 엔진과 make, ibus, Xvfb와 xvfb-run, xdotool, yad, zenity, dbus-run-session이 필요합니다.

**Fedora 패키지로 설치**하려면 COPR 저장소를 켜고 데스크톱에 맞는 패키지를 설치한 뒤 다시 로그인합니다. 설정 방법은 아래 GNOME과 KDE 항목과 같습니다.

```sh
sudo dnf copr enable nobadwordss/auto-hangul-en
sudo dnf install ibus-auto-hangul-en     # GNOME
sudo dnf install fcitx5-auto-hangul-en   # KDE Plasma
```

**GNOME에서 소스로 설치**할 때는 Fedora의 `gcc`, `pkgconf-pkg-config`, `glib2-devel`, `ibus-devel`, `quickjs-ng-devel`을 준비하고 `sudo make install-light`를 실행하면 경량판이 설치됩니다. 실행 시에는 IBus와 `quickjs-ng-libs`가 필요합니다. 기존 GJS판을 선택하려면 `sudo make install-gjs`를 사용합니다. `make install`은 개발 헤더 유무에 따라 판을 선택합니다. 설치 후 다시 로그인합니다. GNOME 설정 → 키보드 → 입력 소스에서 한국어의 **한영 자동 입력기**를 추가하고 선택합니다. 운영체제와 앱이 입력 방법을 지원하는 범위에 따라 동작합니다.

### KDE Plasma (Fcitx 5)

```sh
sudo dnf install fcitx5 fcitx5-configtool fcitx5-qt fcitx5-gtk \
    gcc-c++ make pkgconf-pkg-config glib2-devel fcitx5-devel quickjs-ng-devel
make build/libautohangul.so
sudo make install-fcitx5
```

1. 시스템 설정의 가상 키보드 항목에서 **Fcitx 5**를 선택하고 다시 로그인합니다.
2. Fcitx 설정에서 **한영 자동 입력기**를 추가합니다. 목록에 없으면 ‘현재 언어만 표시’를 끕니다.
3. Ctrl+Space 또는 한/영 키로 자동 입력기와 일반 키보드를 오갑니다. 입력한 키를 그대로 보내려면 일반 키보드를 선택합니다.

KDE판은 격리한 KWin 6.8과 Fcitx 5.1.23 세션에서 검사했고, 실제 Plasma 데스크톱에서는 아직 확인하지 않았습니다. 문제가 있으면 이슈로 알려 주세요.

GTK 터미널은 처음 입력할 때 일반 키보드로 바뀝니다. Konsole은 터미널로 알리지 않아 자동 입력기로 시작합니다. 비밀번호 프롬프트에서 변환하지 않는 동작은 두 터미널 모두 같습니다. 단, GTK 앱에 `GTK_IM_MODULE=fcitx`를 설정하면 GTK 터미널도 터미널로 인식되지 않습니다.

조합 중에 쓰는 키는 위 표와 같습니다. `bash tests/kde.sh`는 격리된 KWin 세션에서 KWin이 실행한 Fcitx로 Qt 6, GTK 3, GTK 4 입력란과 Konsole, GTK 터미널을 검사합니다. 설치하지 않은 빌드는 `make install-fcitx5 DESTDIR=<폴더>` 후 `bash tests/kde.sh <폴더>`로 검사합니다. 실행에는 kwin, konsole, libei, python3-pyqt6, python3-gobject, vte291-gtk4, yad, zenity도 필요합니다.

[일본어·중국어 입력 방식 비교와 설계 근거](docs/ime-design.ko.md)

이전 버전의 측정 기록: [메모리와 속도](docs/lightweight-holdout.ko.md) · [뉴스와 쇼핑평](docs/unseen-accuracy.ko.md) · [Wayland와 조사 분리](docs/wayland-accuracy.ko.md)

## 브라우저 데모

PC 브라우저에서 `index.html`을 열고 키보드를 영문 QWERTY로 설정하세요. 서버나 패키지 설치 없이 페이지의 입력란에서 동작합니다.

- `Claude Code gkrh Codex`를 입력하면 `Claude Code 하고 Codex`가 됩니다.
- 공백과 문장 부호는 현재 단어를 확정합니다. 확정 전에는 F2 또는 **현재 단어 전환** 버튼으로 다른 해석을 선택할 수 있습니다. 백스페이스는 원래 키 입력 하나를 지웁니다.
- `go`와 ‘해’처럼 두 해석이 모두 가능한 경우에는 F2로 고릅니다.
- 물리 키보드에서 직접 입력한 영문자에 적용됩니다. 붙여넣기와 운영체제 IME 조합 입력은 브라우저가 처리합니다.

두벌식 조합과 언어 판정은 `dubeolsik.js`, 입력란의 편집 처리는 `editor.js`에 있습니다. 조합 및 판정 검사는 `node --test dubeolsik.test.js`, 고정 문장의 정확도 검사는 `node tests/accuracy.js`로 실행합니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. 다음은 각 출처의 라이선스를 따릅니다.

- `dubeolsik.js`의 생성 단어표 `additionalSyllables`, `ambiguousEnglish`: [wordfreq](https://github.com/rspeer/wordfreq) 3.1.1(Robyn Speer)과 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)(Hermit Dave)의 빈도 데이터로 만들었습니다. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 따릅니다. 생성할 때 한국어 한 음절이 사전 표제어인지 확인하려고 hunspell-ko 사전도 참고합니다. 만드는 방법은 [정확도 문서](docs/accuracy.ko.md)에 있습니다.
- `tests/data`의 평가 문장: 출처와 라이선스(CC0 1.0, CC BY-SA 4.0)는 [tests/data/README.md](tests/data/README.md)에 있습니다.
