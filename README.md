<p align="center">
  <img src="assets/icon.svg" width="64" height="64" alt="">
</p>

<h1 align="center">한영 자동 입력기</h1>

<p align="center">
  한/영 키를 누르지 않고 두벌식 한글과 QWERTY 영문을 이어서 입력하세요.<br>
  <code>Claude Code gkrh Codex</code> → <strong>Claude Code 하고 Codex</strong>
</p>

<p align="center">
  <strong><a href="https://nobadwordss.github.io/auto-hangul-en/">브라우저에서 바로 체험하기</a></strong> ·
  <a href="#다운로드">다운로드</a> ·
  <a href="#설치">설치</a> ·
  <a href="linux/kime/README.md">Kime 시작하기</a> ·
  <a href="#macos-시험판">macOS 시험판</a> ·
  <a href="#사용법">사용법</a> ·
  <a href="#터미널에서-한글-쓰기">터미널 한글 입력</a> ·
  <a href="#설정과-개인-사전">설정과 개인 사전</a> ·
  <a href="#문제-해결">문제 해결</a>
</p>

<p align="center">
  <a href="https://nobadwordss.github.io/auto-hangul-en/">
    <img src="assets/demo.webp" width="572" alt="브라우저 데모 녹화. 한영 전환 없이 ‘Claude Code 하고 Codex’와 ‘GitHub에 올려요!’를 입력하고, go 뒤에 공백과 F2를 눌러 ‘해 볼까요?’를 완성합니다.">
  </a>
</p>

<!-- typing-1.1.1-start -->
## v1.1.1에서 달라진 점

**`du -sh`는 영문으로, ‘어미 -면’은 한글로 입력됩니다.** 자동 입력을 켜면 `rm`, `cp`, `du`처럼 한글로도 읽히는 짧은 명령어를 공백 뒤에 잠시 더 조합합니다. 이어지는 옵션을 보고 영문으로 바꾸고, ‘그 - 사람’처럼 한글을 쓰면 그대로 둡니다. 셸에서 실행하기 전에는 입력 결과를 확인하세요.

채팅 초성, 주소에 포함된 이름과 개발 용어의 한영 판정도 개선했습니다. 배포용 JavaScript 엔진은 v1.1.0보다 **46.5%** 작아졌습니다.

![명령어와 한글 표현 19개 중 원문과 일치한 사례가 7개에서 19개로 늘었습니다. 배포용 엔진은 130,458바이트에서 69,774바이트로 줄었습니다.](assets/typing-1.1.1.png)

19개는 명령어와 하이픈 처리를 확인하기 위해 고른 사례입니다. 별도로 고정 문장 5,508개를 조합 모드에서 입력했을 때 문장 일치율은 96.17%에서 96.24%로 올랐습니다. [측정 조건과 한계](docs/accuracy.ko.md#명령어와-한글-입력-비교)

**업데이트** · 사용 중인 입력기의 새 패키지를 설치하세요. IBus와 Fcitx 5는 로그아웃 후 다시 로그인하고, Kime는 실행 도구로 연 앱을 완전히 종료한 뒤 다시 여세요.
<!-- typing-1.1.1-end -->

<details>
<summary>이전 버전 v1.1.0의 변경 사항</summary>

<!-- typing-1.1.0-start -->
## v1.1.0에서 달라진 점

**`1kg과 1kg을 들었다. 500mL를 마셨다.`** 이제 `kg`이나 `mL` 뒤에서 한/영 키를 누르지 않고 바로 조사를 이어 치세요. 단위의 대소문자와 직접 입력한 조사를 그대로 유지합니다.

| 이렇게 입력하면 | 이렇게 보입니다 |
| --- | --- |
| `500mLfmf` | **500mL를** |
| `GitHubfkrh` | **GitHub라고** |
| `so vhs` | **내 폰** · IBus·Fcitx 5의 문맥 교정 지원 입력란과 브라우저 데모에서 |

입력 도중 한글과 영문이 번갈아 표시되는 경우도 줄었습니다. 자주 쓰는 이름은 `auto-hangul-en settings`에서 개인 사전에 등록하세요. 교정한 단어를 이 컴퓨터에 기억하는 기능은 기본으로 꺼져 있습니다.

![기본 입력의 문장 오답은 300개에서 224개로 25.3% 감소했고, 표시 언어가 두 번 이상 바뀐 구간은 12,773개에서 2,567개로 79.9% 감소했습니다.](assets/typing-1.1.0.png)

| 입력한 문장 전체가 원문과 일치한 비율 | v1.0.2 | v1.1.0 |
| --- | ---: | ---: |
| 한국어 2,000개 | 96.80% | **97.60%** |
| 영어 1,508개 | 97.48% | **98.54%** |
| 한영 혼용 2,000개 | 90.10% | **92.30%** |
| 전체 5,508개 | 94.55% | **95.93%** |

두 버전에서 같은 문장을 F2 교정 없이 기본 입력으로 비교했습니다. 82개를 새로 맞혔고, 이전에 맞았던 혼용 문장 6개는 틀렸습니다. 공백을 누를 때 표시 언어가 바뀐 구간은 48개에서 63개로 늘었습니다. [측정 방법과 한계](docs/accuracy.ko.md#두-공개-버전-비교)

**기존 사용자**는 현재 쓰는 입력기의 새 패키지를 설치하세요. IBus와 Fcitx 5는 로그아웃 후 다시 로그인하면 새 버전이 적용됩니다. Kime는 실행 도구로 연 앱을 완전히 종료한 뒤 다시 실행하세요.
<!-- typing-1.1.0-end -->

</details>

## 한/영 키 없이 얼마나 정확한가요?

**한/영 키를 한 번도 누르지 않고 새로운 한영 혼용 문장의 약 95%를 원문 그대로 입력했습니다.** 같은 문장을 한/영 키로 전환하며 치면 문장마다 평균 2.6번 눌러야 합니다. 나머지 약 5%는 한 군데 이상 틀려 <kbd>F2</kbd> 등으로 고쳐야 합니다.

자동 한영 교정 기능이 있는 입력기 [UNIM](https://github.com/from104/unim) 0.5.1과 같은 문장으로 비교했습니다. UNIM은 한/영 키를 쓰다가 전환을 잊었을 때 고쳐 주는 입력기이므로, 필요한 곳마다 한/영 키를 누른 조건으로 측정했습니다.

| 문장 전체가 원문과 일치한 비율 | 한영 자동 입력기<br>한/영 키 0번 | UNIM 0.5.1<br>한/영 키 직접 전환 |
| --- | ---: | ---: |
| 일상 한국어 | 99.7% | **100.0%** |
| 웹 한국어 | 99.2% | **99.9%** |
| 일상 영어 | **99.9%** | 88.4% |
| 웹 한영 혼용 | 95.1% | **95.8%** · 문장당 2.6번 |
| 개발 문서 한영 혼용 | 94.3% | **97.2%** · 문장당 2.6번 |

**측정 조건** · 2026년 12월 17일, 개발에 쓰지 않은 공개 문장을 종류별로 1,000개씩 골라 v1.1.0과 UNIM의 엔진에 두벌식·QWERTY 키를 하나씩 재생했습니다. F2 교정과 개인 사전, 학습은 쓰지 않았습니다. UNIM은 자동 교정을 켠 기본 설정에서 교정 학습만 껐습니다. 이 입력기의 수치는 커서 위치를 알려 주는 IBus·Fcitx 5 입력란에 해당하며, 실제 앱 화면에서 친 결과는 아닙니다. [자료와 자세한 측정 조건](docs/accuracy.ko.md#unim과-비교)

## 다운로드

**[v1.1.1 정식 릴리스][release] · x86_64 (amd64)**

**사용할 입력기와 배포판에 맞는 설치 파일 하나**를 선택하세요. 검증용 파일 세 개도 같은 폴더에 저장한 뒤 [서명을 확인하세요](#설치).

- 데스크톱 전체에서 사용하려면 GNOME은 IBus, KDE Plasma는 Fcitx 5를 권장합니다.
- **Kime**는 기존 입력기 설정을 유지하고 선택한 GTK 3·4 또는 Qt 6 앱에서 사용하는 실험판입니다. 별도 빌드나 기존 Kime 설치 없이 [패키지로 시작](#kime)할 수 있습니다.

[공개키][key] · [SHA256SUMS][checksums] · [SHA256SUMS.asc][signature]

| 배포판 | [GNOME](#gnome) · IBus | [KDE Plasma](#kde-plasma) · Fcitx 5 | [Kime](#kime) · 앱별 실행 |
| --- | --- | --- | --- |
| Fedora 45 | [IBus RPM][ibus-rpm] | [Fcitx 5 RPM][fcitx-rpm] | [Kime RPM][kime-rpm] |
| Ubuntu 24.04 LTS | [IBus DEB][ibus-ubuntu24.04] | [Fcitx 5 DEB][fcitx-ubuntu24.04] | [Kime DEB][kime-ubuntu24.04] |
| Ubuntu 26.04 LTS | [IBus DEB][ibus-ubuntu26.04] | [Fcitx 5 DEB][fcitx-ubuntu26.04] | [Kime DEB][kime-ubuntu26.04] |
| Debian 13 | [IBus DEB][ibus-debian13] | [Fcitx 5 DEB][fcitx-debian13] | [Kime DEB][kime-debian13] |

어느 파일을 받을지 모르겠다면 터미널에서 아래 명령으로 배포판, 데스크톱, CPU 종류를 확인하세요. 다른 환경에서는 [브라우저 데모][demo]로 먼저 체험할 수 있습니다.

```sh
. /etc/os-release
echo "$PRETTY_NAME / $XDG_CURRENT_DESKTOP / $(uname -m)"
```

> [!NOTE]
> GNOME Wayland와 X11에서 GTK 3·4 입력을 확인했습니다. KDE판은 가상 Wayland 세션에서 KWin과 Plasma Shell을 함께 실행해 검사했습니다. [검증 범위 보기](#검증-범위)

## 설치

### 설치 전 서명 확인

v0.1.2부터 OpenPGP로 서명합니다. 내려받은 폴더에서 GnuPG로 [공개키][key]의 지문을 확인하세요. **주 키**와 **서명용 하위 키**가 아래 두 개뿐이고 지문이 모두 일치해야 합니다. 처음에는 신뢰할 수 있는 경로로 받은 지문과 대조하세요.

```sh
gpg --show-keys --with-subkey-fingerprint auto-hangul-en.asc
```

| 키 | 지문 |
| --- | --- |
| 주 키 | `0422 459E D2A8 351C 2D38 095D AABE D867 AAF2 2000` |
| 서명용 하위 키 | `5642 BD8E 2C00 7F5D A3CE 9FA8 B806 62FE 5DB7 C549` |

다음 명령은 공개키를 임시 키링에 넣고 체크섬 목록의 서명과 다운로드한 패키지를 차례로 검사합니다. **서명 검증이 성공하고 선택한 설치 파일 이름 옆에 `OK` 또는 `성공`이 표시될 때만** 설치를 진행하세요.

```sh
(
  set -e
  keyring=$(mktemp)
  trap 'rm -f "$keyring"' EXIT
  gpg --dearmor < auto-hangul-en.asc > "$keyring"
  gpgv --keyring "$keyring" SHA256SUMS.asc SHA256SUMS
  sha256sum --check --ignore-missing SHA256SUMS
)
```

RPM에는 서명을 내장했습니다. DEB는 [릴리스][release]에서 같은 이름의 `.deb.asc`를 받아 개별 검증할 수도 있습니다. 로컬 DEB를 설치할 때 APT가 이 분리 서명을 자동으로 검사하지 않으므로 위 검증을 먼저 마치세요. [개별 패키지 확인 방법](packaging/README.md#개별-패키지-확인)

### GNOME

**Fedora 45**

```sh
sudo dnf install ./ibus-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm
```

**Ubuntu 24.04 / 26.04 또는 Debian 13** · 아래 명령은 현재 배포판에 맞는 파일명을 선택합니다.

```sh
. /etc/os-release
sudo apt install "./ibus-auto-hangul-en_1.1.1-1${ID}${VERSION_ID}_amd64.deb"
```

1. 로그아웃한 뒤 다시 로그인합니다.
2. **설정 → 키보드 → 입력 소스 → 한국어**에서 **한영 자동 입력기**를 추가합니다.
3. <kbd>Super</kbd>+<kbd>Space</kbd>로 **한A**를 선택합니다. 상단 표시줄이 **A**라면 <kbd>한/영</kbd>을 눌러 자동 입력을 켭니다.

키 입력을 그대로 보낼 때 쓸 **한영 원문 입력**도 같은 메뉴에서 추가할 수 있습니다. 입력 소스 표시가 **원**이면 자동 변환이 꺼져 있습니다.

### KDE Plasma

**Fedora 45**

```sh
sudo dnf install ./fcitx5-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm fcitx5-configtool fcitx5-qt fcitx5-gtk
```

**Ubuntu 24.04 / 26.04 또는 Debian 13** · 아래 명령은 현재 배포판에 맞는 파일명을 선택합니다.

```sh
. /etc/os-release
sudo apt install "./fcitx5-auto-hangul-en_1.1.1-1${ID}${VERSION_ID}_amd64.deb" fcitx5-config-qt
```

1. **시스템 설정 → 가상 키보드**에서 **Fcitx 5**를 선택하고 다시 로그인합니다.
2. **Fcitx 설정**에서 **한영 자동 입력기**를 추가합니다. 목록에 없으면 **현재 언어만 표시**를 끄고 `Auto Hangul`로도 검색해 보세요.
3. <kbd>Ctrl</kbd>+<kbd>Space</kbd> 또는 Fcitx에 지정한 전환 키로 일반 키보드와 자동 입력기를 오갑니다.

### Kime

[서명 확인](#설치-전-서명-확인)을 마친 폴더에서 배포판에 맞는 명령을 실행하세요.

**Fedora 45**

```sh
sudo dnf install ./kime-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm
```

**Ubuntu 24.04·26.04 또는 Debian 13**

```sh
. /etc/os-release
sudo apt install "./kime-auto-hangul-en_1.1.1-1${ID}${VERSION_ID}_amd64.deb"
```

1. 앱 메뉴에서 **Kime 한영 자동 입력 테스트**를 열거나 터미널에서 `kime-auto-hangul-en`을 실행하세요. 로그아웃은 필요 없습니다.
2. 입력창에 `gksrmf hello`를 직접 치고 공백을 누르세요. **한글 hello**가 보이면 성공입니다.
3. 사용할 앱을 실행 도구로 여세요. 예를 들어 GNOME 텍스트 편집기는 `kime-auto-hangul-en gtk4 gnome-text-editor --standalone`으로 실행합니다.

기존 Kime를 덮어쓰거나 기본 입력기를 변경하지 않습니다. 공백을 누르기 **전**까지 F2로 교정할 수 있습니다. [GTK 3·4 및 Qt 6 앱별 실행, 제한과 제거 방법](linux/kime/README.md)

### IBus와 Fcitx 5 설치 확인

일반 텍스트 편집기에서 `gksrmf`을 **직접 타이핑**하고 <kbd>Space</kbd>를 누르세요. **한글**이 입력되면 준비가 끝났습니다. 터미널에서는 영문 입력으로 시작할 수 있습니다.

> [!IMPORTANT]
> SSH로 접속한 원격 서버나 일부 앱의 숨김 입력란에서는 비밀번호가 조합창에 보일 수 있습니다. 입력하기 **전에** GNOME에서는 **한영 원문 입력(원)**, KDE에서는 **일반 키보드**, Kime에서는 **Latin 모드**로 전환하세요. [비밀번호와 입력 기록](#비밀번호와-입력-기록)

### macOS 시험판

아직 설치 파일은 없습니다. Xcode 명령줄 도구(`xcode-select --install`)를 설치하고 소스 폴더에서 직접 빌드하세요.

```sh
bash macos/build.sh /tmp/auto-hangul-en
app=/tmp/auto-hangul-en/AutoHangulEn.app
"$app/Contents/MacOS/AutoHangulEn" --self-test macos/cases.tsv
mkdir -p ~/Library/Input\ Methods
ditto "$app" ~/Library/Input\ Methods/AutoHangulEn.app
~/Library/Input\ Methods/AutoHangulEn.app/Contents/MacOS/AutoHangulEn --register
```

**시스템 설정 → 키보드 → 텍스트 입력 → 입력 소스 편집**에서 **한영 자동**을 추가한 뒤 상단 입력 메뉴에서 선택하세요. 항목이 회색이거나 특정 앱에서만 입력되지 않으면 그 앱을 다시 실행해 보세요. 그래도 안 되면 저장하지 않은 작업을 정리하고 Mac을 다시 시작하세요.

- Apple Silicon의 macOS 26.5.2에서 텍스트 편집기와 Codex 입력을 확인했습니다. macOS 15에서는 앱 빌드와 키 입력 33건을 자동 검사했습니다. 다른 앱에서의 동작은 아직 확인하지 못했습니다.
- 터미널 앱에서는 영문으로 시작합니다. 입력 메뉴의 **한영 자동 입력**으로 바꿀 수 있습니다.
- F2로 한글과 영문을 바꿀 수 있습니다. F2 후보 안내, 설정 창과 교정 학습은 아직 지원하지 않습니다.

제거하려면 입력 소스 목록에서 먼저 빼고 `~/Library/Input Methods/AutoHangulEn.app`을 지우세요.

## 터미널에서 한글 쓰기

**한/영 키는 입력 모드를 바꿉니다. F2는 입력 중인 단어 하나만 바꿉니다.**

1. 터미널 입력 줄에 커서를 두고 아래 표에 따라 자동 입력을 켭니다.
2. 영문 자판에서 `gksrmf`를 직접 치고 <kbd>Space</kbd>를 누릅니다. **한글**이 나오면 됩니다. 붙여넣기는 변환되지 않습니다.
3. `go`가 영문으로 보일 때 **공백을 누르기 전에** <kbd>F2</kbd>를 한 번 누르면 **해**로 바뀝니다. <kbd>Space</kbd>로 확정하세요.
4. 셸에서 연습한 내용은 <kbd>Ctrl</kbd>+<kbd>U</kbd>로 지우세요. <kbd>Enter</kbd>를 누르면 셸이 입력한 줄을 실행합니다.

| 환경 | 자동 입력 켜기 | 영문 명령어로 돌아가기 |
| --- | --- | --- |
| GNOME · IBus | 한영 자동 입력기를 선택하고 표시가 **A**이면 <kbd>한/영</kbd>을 한 번 눌러 **한A**로 전환 | <kbd>한/영</kbd>으로 **A** 선택 |
| KDE · Fcitx 5 | 일반 키보드 상태에서 <kbd>Ctrl</kbd>+<kbd>Space</kbd>로 한영 자동 입력기 선택 | 같은 단축키로 일반 키보드 선택 |
| Kime 실험판 | 실행 도구로 연 앱에서 <kbd>한/영</kbd>으로 Hangul 모드 선택 | <kbd>한/영</kbd>으로 Latin 모드 선택 |

T3 Code에서 <kbd>Ctrl</kbd>+<kbd>J</kbd>는 터미널을 엽니다. 내장 터미널은 처음부터 자동 입력일 수 있으니 먼저 `gksrmf`를 쳐 보세요. 이미 **한글**이 나오면 전환하지 않아도 됩니다. 조합 중에만 글자가 안 보이면 공백 후 결과를 확인하세요. 앱이 F2를 먼저 처리하거나 커서 주변 글자를 제공하지 않으면 공백 뒤 교정은 동작하지 않을 수 있습니다.

## 설정과 개인 사전

설정 도구는 앱 메뉴에 등록하지 않습니다. 터미널에서 `auto-hangul-en settings`를 실행하면 설정 창이 열립니다. 기본 모드, 개인 사전, 앱별 규칙과 로컬 학습을 변경하고 **저장**을 누르세요. 입력 중인 단어를 마치면 다음 단어부터 적용됩니다.

### 명령으로 모드 바꾸기

```sh
auto-hangul-en status    # 저장한 기본 모드와 학습 여부, 단어·규칙 수
auto-hangul-en on        # 자동 입력
auto-hangul-en off       # 영문 그대로 입력
auto-hangul-en toggle    # on ↔ off 전환. default에서는 on으로
auto-hangul-en default   # 앱에 맞게 시작
```

모드 변경 명령은 이 계정의 기본값을 저장합니다. 먼저 위 표에서 해당 입력기를 선택하세요. 일반 키보드나 Kime Latin 모드에서는 `on`만으로 입력기가 활성화되지 않습니다. `status`는 현재 앱의 한/영 키 상태나 운영체제가 선택한 입력 소스를 조회하지 않습니다.

```sh
auto-hangul-en app @terminal on    # 인식된 터미널에서 자동 입력으로 시작
auto-hangul-en app firefox off     # firefox에서는 영문으로 시작
auto-hangul-en app                 # 저장된 앱 규칙 보기
auto-hangul-en app firefox -       # firefox 규칙 삭제
auto-hangul-en app @terminal -     # 터미널 규칙 삭제
```

**앱 이름 → 터미널 규칙 → 기본 모드** 순으로 적용합니다. 앱 규칙이 있으면 기본 모드를 바꿔도 해당 규칙이 우선합니다. IBus·Fcitx 5에서 프로그램 이름 또는 터미널 유형을 전달해야 해당 규칙을 적용할 수 있습니다. GNOME Wayland에서 여러 앱이 `gnome-shell` 하나로 보이거나 내장 터미널이 일반 입력란으로 보일 수 있습니다. Kime는 실행 파일 이름만 사용합니다.

### 자주 고치는 단어 기억하기

```sh
auto-hangul-en word cmd cmd    # cmd를 항상 영문으로
auto-hangul-en word so 내      # so를 ‘내’로
auto-hangul-en word            # 목록 보기
auto-hangul-en word so -       # ‘내’ 규칙 삭제
auto-hangul-en learn on        # F2 교정과 반복한 재입력 교정 기억
auto-hangul-en learn list      # 학습 목록 보기
auto-hangul-en learn off       # 사용과 추가 저장 중지
auto-hangul-en learn forget go # go의 학습 기록만 모든 문맥에서 삭제
auto-hangul-en learn clear     # 학습 목록 삭제
```

학습을 켜면 조합 중인 단어를 Backspace로 전부 지운 뒤 같은 키를 바로 다시 입력할 때 반대 언어를 제안합니다. 예를 들어 `go` → Backspace 두 번 → `go`로 ‘해’를 제안합니다. F2로 원래 표기로 돌아갈 수 있습니다. 같은 입력기 세션에서 앞 문맥 분류와 교정 방향이 같은 경우에 두 번 각각 Space로 확정하면 저장합니다. 중간에 같은 문맥에서 원래 표기를 Space로 확정하거나 재입력 제안을 F2로 취소하면 첫 교정도 취소됩니다. 첫 교정은 메모리에만 최대 64건 남습니다. 입력란을 바꾸거나 앱이 민감한 입력란임을 알리면 이 임시 기록을 지웁니다. 조합 중 F2로 직접 고른 뒤 바로 Space를 누르면 한 번에 저장합니다.

학습은 입력 시작, 한글 뒤(`ko`), 영문 뒤(`en`), 기타(`other`)로 나눕니다. 앞 단어 원문은 저장하지 않습니다. 분류가 없는 이전 기록은 입력 시작에 적용합니다. 숫자, ‘몇’ 같은 수량 표현, `git`, `sudo` 바로 뒤와 주소로 인식한 구간에서는 학습 기록을 사용하거나 추가하지 않습니다. 개인 사전은 모든 문맥에서 우선합니다.

재입력은 영문 키 2~32자로 완성된 한글 음절과 영문 원문 사이에서만 동작합니다. 일부만 지우거나 철자를 바꾸면 적용하지 않습니다. 공백 뒤에는 앱이 커서 위치와 직전 단어를 확인해 줄 때만 감지합니다. 개인 사전의 표기는 그대로 유지합니다.

사전은 **실제 영문 키 입력**의 대소문자를 구분합니다. 키는 영문, 결과는 한글·영문으로 각각 64자까지입니다. 개인 사전이 학습 기록보다 우선합니다. 로컬 학습은 기본으로 꺼져 있고, 켜면 영문 키 32자 이하의 선택을 최대 256개 기억합니다. 설정과 학습 파일은 기본적으로 `~/.config/auto-hangul-en/` 아래의 `settings.tsv`와 `learned.tsv`에 평문으로 저장합니다. 민감한 값은 등록하지 마세요.

두 파일은 각각 64 KiB까지 읽습니다. 읽을 수 없거나 널 문자, 잘못된 UTF-8이 들어 있는 파일과 심볼릭 링크에는 새 교정을 저장하지 않습니다. 설정 파일이 정상이고 학습 기록만 손상됐다면 설정 창에서 다른 설정은 계속 바꿀 수 있습니다. 기록을 지워도 될 때만 **저장할 때 학습 기록 모두 삭제**를 선택하세요.

### 뒤 단어와 개발 용어

커서 주변 글자를 확인할 수 있는 입력란과 브라우저 데모에서는 다음 단어를 입력하는 동안 **직전 한 단어**를 다시 판단합니다. `so vh`까지는 **so 포**로 보이다가 마지막 `s`를 누르는 순간 **내 폰**으로 바뀝니다. <kbd>Backspace</kbd>로 마지막 글쇠를 지우면 **so 포**로 돌아갑니다.

예를 들어 `so`는 ‘내 작업’에서는 한글로, ‘이거 so good’에서는 영문으로 확정합니다. ‘해 볼게요’와 ‘이거 go test’, ‘gh pr list’, ‘db 연결’도 다음 단어를 보고 구분합니다. ‘해’를 학습했어도 `go test`에서는 영문으로 다시 판단할 수 있습니다. 개인 사전과 그 자리에서 F2로 고정한 표기는 유지합니다.

앞 단어가 모호할 때는 공백 뒤에도 잠시 조합 상태로 유지하고 다음 단어와 함께 한 번만 확정합니다. 터미널로 인식된 입력란과 Kime에서는 공백 전에 F2로 선택하세요.

`git diff에서`, `src에`, `tmux로`처럼 개발 용어 뒤에 조사를 붙일 수 있습니다. `sudo rm`, `git mv`처럼 앞 명령이 분명할 때는 짧은 명령어를 영문으로 우선합니다.

**명령어 옵션 처리** · `rm`을 입력하면 처음에는 ‘그’로 보입니다. 공백과 하이픈을 누른 뒤 `r`을 입력하면 `rm -r`로 바뀝니다. `cp -r`, `du -sh`, `sh -c`, `dnf -y`, `dd --help`도 같은 방식으로 입력할 수 있습니다. 터미널과 Kime에서도 조합 중인 부분만 바꾸며 이미 확정한 글자는 지우지 않습니다. ‘그 - 사람’, ‘어미 -면’, ‘어미 -데’, ‘어미 -네’는 한글로 유지합니다. 모든 옵션을 인식하지는 않으므로 셸에서 명령을 실행하기 전에 결과를 확인하세요.

## 브라우저 데모

1. PC에서 **[브라우저 데모 열기][demo]**를 클릭하세요. 다운로드나 설치 없이 바로 입력할 수 있습니다.
2. 시스템 키보드를 **영문 QWERTY**로 설정합니다.
3. 입력란에 `Codexdptjsms`를 치고 <kbd>Space</kbd>를 누르면 **Codex에서는**이 됩니다. <kbd>F2</kbd>나 **현재 단어 전환** 버튼으로 다른 후보를 고를 수 있습니다.

데모는 데스크톱판과 같은 한영 판정 코드를 사용합니다. 직접 누른 키에만 적용되며 붙여넣기와 운영체제 입력기의 조합은 브라우저가 처리합니다.

온라인 데모는 `main`의 최신 입력기 코드를 사용합니다. 정식 버전을 오프라인에서 체험하려면 [소스 ZIP][zip]을 풀고 `index.html`을 여세요.

## 사용법

한글은 평소 두벌식으로, 영어는 철자 그대로 입력하세요. 같은 키라도 앞 단어에 따라 결과가 달라집니다. 원하는 단어가 나오지 않으면 **F2**로 바꾸세요.

| 누른 키 | 확정 결과 | 동작 |
| --- | --- | --- |
| `gpt` → `gptrk` → `gptrkffudy` | gpt → gpt가 → 헷갈려요 | 소문자 약어와 한국어가 이어질 때 다시 판별 |
| `Codexdptjsms` | Codex에서는 | 영문 뒤에 조사 붙이기 |
| `cosjfAdptj` | 채널A에서 | 한글 사이에 대문자 넣기 |
| `dhsmfdms rmaks go` | 오늘은 그만 해 | 앞 단어에 맞춰 `go`를 한글로 입력 |
| `Let's go` | Let's go | 영어 문맥에서 `go` 유지 |
| `zzdkssud` | ㅋㅋ안녕 | 자음과 한글 이어 쓰기 |
| `EKqnsgo` | 따분해 | 쌍자음 뒤에 Shift를 한 키 늦게 놓아도 한글로 조합 |

**v1.0.1**은 `gpt`의 철자를 유지하고, `한글API와SDK를`처럼 한 어절에서 한영이 여러 번 바뀌어도 각 구간을 구분합니다. ‘헷’만 입력하려면 조합 중 F2를 누르세요. [기술 용어와 한영 혼용 검사 결과](docs/short-terms.ko.md)

### 자주 쓰는 키

| 키 | 동작 |
| --- | --- |
| <kbd>F2</kbd> | 입력 중인 단어의 다른 후보 선택. 혼용 단어는 전체 영문 → 전체 한글 → 자동 후보 순으로 전환 |
| <kbd>Shift</kbd>+<kbd>F2</kbd> | 조합 중 한영 경계나 자모와 받침의 다른 조합을 차례로 선택. 마지막 후보 다음에는 자동 판정으로 복귀 |
| <kbd>Space</kbd> | 단어를 확정하고 공백 추가. IBus·Fcitx 5에서 바로 <kbd>F2</kbd>를 누르면 공백을 남기고 직전 단어만 교체 |
| <kbd>Shift</kbd>+<kbd>Space</kbd> | 공백 없이 현재 구간 확정. 예를 들어 `TK`를 영문으로 확정한 다음 ‘의원’을 붙여 **TK의원** 입력 |
| <kbd>Backspace</kbd> | 마지막으로 누른 키 하나 삭제 |
| <kbd>Esc</kbd> | 조합 중이면 취소하고, 아니면 앱에 전달 |
| <kbd>Tab</kbd> · 문장 부호 | 현재 단어를 확정하고 원래 키 동작 실행 |

**한영 경계를 고치려면** 공백을 누르기 전에 <kbd>Shift</kbd>+<kbd>F2</kbd>를 누르세요. 예를 들어 `gksrmfabcfmf`를 치면 ‘한글뮻를’로 보입니다. Shift+F2를 한 번 눌러 ‘한글abc를’을 고르고 Space로 확정하세요. 글자를 더 치거나 지우면 다시 자동 판정합니다. 후보에 없다면 원하는 구간마다 Shift+Space로 끊어 입력할 수 있습니다.

**채팅 자모**도 붙여 쓸 수 있습니다. `영화ㅋ`, `응ㅇㅇ`, `ㅇㅇ맞아`, `ㅋㅋㅠㅠ`, `미안ㅠ`, `gptㅋㅋ`를 그대로 입력해 보세요. `dkz`는 ‘아ㅋ’로 보입니다. ‘앜’이 필요하면 공백을 누르기 전에 <kbd>Shift</kbd>+<kbd>F2</kbd>를 한 번 누르세요. [자모 입력 검사 결과](docs/short-terms.ko.md#채팅-자모-개선-결과)

**공백을 누른 뒤에도 고칠 수 있습니다.** 빈 입력란에서 `go` → <kbd>Space</kbd> → <kbd>F2</kbd>를 누르면 ‘해 ’가 됩니다. 앱이 알려 준 커서 위치와 직전 단어, 공백이 일치할 때만 교체합니다. 다른 키를 누르거나 입력란을 바꾸면 직전 단어를 잊습니다.

<details>
<summary><strong>입력 중에 보이는 글자와 확정 결과가 다를 때</strong></summary>

아직 단어가 끝나지 않았을 때는 입력 중인 철자를 유지하면서 보조창에 선택지를 표시합니다. 안내 문구는 문서에 들어가지 않습니다.

- `claud` 아래 **Space 치명 · F2 고정**이 보이면 Space는 ‘치명’을 확정하고 F2는 `claud`를 유지합니다. 그대로 `e`를 이어 치면 `claude`가 됩니다.
- ‘한글’ 아래 **F2 gksrmf**가 보이면 F2로 영문 철자를 선택할 수 있습니다.
- `zi`는 Space를 누르면 ‘캬’가 됩니다. 영문으로 쓰려면 F2를 누르세요. `zip`, `Zi`, `ZI`, `vi`는 그대로 입력됩니다.
- `chrome`을 치다가 `ch`에서 Space를 누르면 ‘초’가 됩니다. `ch`를 유지하려면 F2를 누르세요.

</details>

<details>
<summary><strong>제품명, 단위, 약어를 한글과 붙여 쓸 때</strong></summary>

- `Brmq` → ‘B급’, `Enterzlfmf` → ‘Enter키를’, `cosjfA` → ‘채널A’, `roffjrtlS` → ‘갤럭시S’처럼 한 단어 안에서도 한영 경계를 찾습니다.
- `1kgrhk 1kgdmf emfdjTek.`을 치면 **1kg과 1kg을 들었다.**가 됩니다. `kg` 다음에 한/영 키를 누르지 않고 이어서 ‘과’, ‘을’을 두벌식으로 치세요. 숫자 키패드의 숫자와 나눗셈 키도 사용할 수 있습니다.
- `250mL를`, `5mg씩`, `10cm로`, `2.5 kg에서`처럼 숫자와 단위 사이에 공백을 하나 넣거나 붙여 쓸 수 있습니다. `100g에`, `1L씩`, `220V를`, `5kWh당`, `3GHz로`, `4GiB로`, `120mg/dL를`, `80km/h까지`, `2kg정도면`도 같은 방식입니다. 단위의 대소문자와 조사는 입력한 대로 유지합니다.
- 숫자 없이 단위를 설명할 때도 `mg을 kg으로`, `MHz와 GHz`, `mmHg를`처럼 입력할 수 있습니다. ‘이’와 데시리터는 `dl`과 `dL`, ‘유’와 데시벨은 `db`와 `dB`로 구분합니다. 숫자 뒤에서 ‘조’는 `wh`, 와트시는 `Wh` 또는 `WH`로 입력하세요.
- 같은 키가 두 가지로 읽히면 공백 전에 <kbd>Shift</kbd>+<kbd>F2</kbd>로 경계를 바꿀 수 있습니다. 예를 들어 `1g미만`을 `1gal만`으로, `1유로`를 `1db로`로 바꿀 수 있습니다.
- ‘몇m이나’, ‘수십km’, ‘올레tv에서’, ‘찬성vs반대’는 수량 표현이나 약어 양쪽의 한글을 단서로 구분합니다. ‘많이’와 ‘만g이’는 누르는 키가 같아 ‘많이’를 우선합니다. ‘만g’을 쓰려면 ‘만’ 뒤에 Shift+Space를 누르고 `g`를 입력하세요.
- `xl`은 ‘티’가 기본입니다. 옷 크기를 쓸 때는 F2로 바꾸세요. ‘m사이즈’, ‘옵션 b’, ‘비타민 b’, ‘32gb’, ‘5th’처럼 단서가 있으면 자동으로 구분합니다.

</details>

<details>
<summary><strong>Shift를 늦게 놓거나 채팅 초성을 입력할 때</strong></summary>

- Shift를 누른 채 E와 K를 치면 ‘따’가 보입니다. 여기서 Space를 누르면 ‘EK’, F2를 누르면 ‘따’를 선택합니다. 쌍자음 바로 뒤에서는 Shift+P와 Shift+O도 각각 ㅔ와 ㅐ로 읽을 수 있습니다. `dP`와 `dO`는 ‘예’와 ‘얘’입니다. Caps Lock만 켠 경우에는 이 보정을 적용하지 않습니다.
- ‘아ㅋㅋ맞네’, ‘ㅎㅎ하하’, ‘ㅠㅠ맞아’, ‘ㅜㅜ힘내’처럼 반복 자모 앞뒤에 한글을 붙일 수 있습니다. `bb`는 ‘ㅠㅠ’와 겹칩니다. 소문자를 유지하려면 `bb` 뒤에 F2와 Shift+Space를 차례로 누르세요.
- `dd` → ‘ㅇㅇ’, `ss` → ‘ㄴㄴ’, `rr` → ‘ㄱㄱ’, `dz` → ‘ㅇㅋ’, `rt` → ‘ㄱㅅ’ 등 자주 쓰는 초성은 직접 정한 목록을 따릅니다. `re`, `dr`처럼 영어로 더 흔한 조합은 영문을 우선합니다.

</details>

## 비밀번호와 입력 기록

**v1.0.1에서 수정했습니다.** Fcitx 5에서 민감 입력으로 전환할 때 조합 중이던 글자와 F2 교정 기록을 지웁니다. v1.0.0에서는 일반 입력으로 돌아온 뒤 이전 글자가 뒤늦게 확정될 수 있었습니다. [보안 감사 보고서](docs/security-audit.ko.md)에서 검사 결과와 제한을 확인할 수 있습니다.

- **비밀번호 입력란**으로 앱이 알려 주면 변환을 건너뜁니다. YAD·Zenity처럼 숨김 입력란을 일반 입력란으로 알리는 앱이나 SSH 원격 프롬프트는 구별하지 못할 수 있습니다. 이때는 입력 전에 원문 입력이나 일반 키보드를 선택하세요.
- **로컬 터미널**에서 `sudo`, `ssh`, `passwd` 등이 입력을 숨기는 상태를 감지하면 변환을 멈춥니다. 어느 터미널에 포커스가 있는지 알 수 없어 같은 계정의 다른 앱에서도 일시적으로 변환이 중단됩니다.
- **문맥 판정**에는 같은 입력란에서 공백으로 이어진 최근 다섯 어절의 분류를 사용합니다. 방향키로 이동하거나 입력란을 바꾸면 조합 문맥을 지웁니다. 문장 부호 뒤에는 채팅 자모, 파일 확장자, 주소, 명령어 옵션을 구분하는 짧은 표시가 남을 수 있습니다. 직전 단어를 교정할 때만 그 단어와 공백을 확인합니다. 문서 전체를 학습하지 않습니다. 직접 등록한 단어와 선택적으로 저장하는 F2·재입력 교정은 [설정과 개인 사전](#설정과-개인-사전)을 참고하세요.

## 문제 해결

### 터미널에서만 영어로 입력됩니다

셸 명령인 `dnf`가 ‘울’로 바뀌는 일을 줄이기 위해 터미널로 인식한 입력란은 영문으로 시작합니다.

- **GNOME**에서는 Ptyxis나 GNOME 터미널에서 <kbd>한/영</kbd>으로 자동 입력을 켜세요. 이 선택은 다시 바꿀 때까지 터미널끼리 공유합니다. T3 Code 같은 Electron 앱의 내장 터미널은 자동 입력으로 시작할 수 있습니다.
- **KDE**에서는 GTK 터미널이 일반 키보드로 바뀌면 <kbd>Ctrl</kbd>+<kbd>Space</kbd>로 전환하세요. Konsole이나 `GTK_IM_MODULE=fcitx`를 지정한 GTK 앱은 터미널로 인식되지 않아 자동 입력으로 시작할 수 있습니다.

### 공백 뒤에 F2가 작동하지 않습니다

Kime, 터미널 또는 커서 주변의 텍스트를 제공하지 않는 앱에서는 공백을 누르기 **전에** F2로 선택하세요. 이미 커서를 옮겼거나 다른 키를 누른 경우에도 직전 단어를 바꿀 수 없습니다.

### GNOME에서 한/영 키가 없습니다

상단 표시줄의 입력 소스 메뉴에서 모드를 바꿀 수 있습니다. US 키보드의 오른쪽 Alt를 한/영 키로 쓰려면 먼저 현재 설정을 확인하세요.

```sh
gsettings get org.gnome.desktop.input-sources xkb-options
```

목록이 비어 있을 때만 아래 명령을 그대로 실행하세요. 기존 옵션이 있다면 **기존 목록을 유지한 채** `'korean:ralt_hangul'`을 추가하세요.

```sh
gsettings set org.gnome.desktop.input-sources xkb-options "['korean:ralt_hangul']"
```

### 설치한 패키지를 제거하고 싶습니다

Kime는 실행 도구로 연 앱을 먼저 닫으세요. IBus·Fcitx 5는 다른 입력 소스로 전환하고 설정에서 이 입력기를 제거하세요. 그런 다음 설치했던 패키지에 해당하는 명령만 실행하세요.

| 배포판 | GNOME | KDE Plasma | Kime |
| --- | --- | --- | --- |
| Fedora | `sudo dnf remove ibus-auto-hangul-en` | `sudo dnf remove fcitx5-auto-hangul-en` | `sudo dnf remove kime-auto-hangul-en` |
| Ubuntu · Debian | `sudo apt remove ibus-auto-hangul-en` | `sudo apt remove fcitx5-auto-hangul-en` | `sudo apt remove kime-auto-hangul-en` |

해결되지 않으면 [이슈를 등록해 주세요][issues]. 배포판과 버전, 데스크톱, 앱 이름, 재현할 수 있는 키 입력과 기대한 결과, 실제 결과를 적어 주세요. 비밀번호나 개인 정보는 예시에서 빼 주세요.

## 개발과 검증

[소스 ZIP][zip] · [소스 RPM][srpm] · [전체 릴리스](https://github.com/nobadwordss/auto-hangul-en/releases)

<details>
<summary><strong>Fedora에서 소스로 설치하기</strong></summary>

아래 명령은 소스 폴더에서 실행합니다. RPM과 직접 설치한 파일의 경로가 겹치므로 설치 방식은 하나만 선택하세요.

개발 소스에서 설정 도구를 사용하려면 Fedora에서 `sudo dnf install python3 python3-gobject gtk4`를 실행하세요. 설치 전에도 `./linux/auto-hangul-en settings`로 창을 열 수 있습니다. 입력에 적용하려면 해당 기능이 포함된 엔진이 필요합니다.

**GNOME · IBus 경량판**

```sh
sudo dnf install ibus gcc make pkgconf-pkg-config glib2-devel ibus-devel quickjs-ng-devel
sudo make install-light
```

실행에는 IBus와 `quickjs-ng-libs`가 필요합니다. GJS판은 `ibus`, `make`, `gjs`를 설치하고 `sudo make install-gjs`를 실행합니다. `make install`은 개발 헤더 유무에 따라 판을 선택합니다.

**KDE Plasma · Fcitx 5**

```sh
sudo dnf install fcitx5 fcitx5-configtool fcitx5-qt fcitx5-gtk \
    gcc-c++ make pkgconf-pkg-config glib2-devel fcitx5-devel quickjs-ng-devel
make build/libautohangul.so
sudo make install-fcitx5
```

빌드 후에는 위의 [GNOME](#gnome) 또는 [KDE Plasma](#kde-plasma) 설정 단계부터 진행하세요.

</details>

### 패키지 빌드와 배포

[Linux packages](https://github.com/nobadwordss/auto-hangul-en/actions/workflows/packages.yml)에서 **Run workflow**를 선택하면 공개 없이 네 배포판의 설치 파일을 빌드하고 검사합니다. [로컬 빌드와 버전 태그 배포 방법](packaging/README.md)

### 검증 범위

각 배포판의 새 컨테이너에 패키지를 설치한 뒤 독립된 D-Bus 세션에서 IBus의 한영 혼용 입력과 Fcitx 5의 문맥 판정, Shift 보정, F2 교정을 검사합니다. Kime는 가상 X11 화면에서 GTK 3·4, Qt 6, 민감 입력과 앱 메뉴의 테스트 창을 검사합니다.

GNOME Wayland와 X11의 GTK 3·4 입력란에서 한영 혼용과 F2 교정을 확인했습니다.

KDE판은 Fedora 45의 가상 Wayland 세션에서 KWin 6.8.4, Plasma Shell 6.8.4, Fcitx 5.1.25로 검사했습니다. Qt 6, GTK 3·4, Konsole과 GTK 터미널에서 Wayland 방식과 Fcitx 모듈 방식을 모두 확인했습니다. 실제 PC에서 Plasma에 로그인해 사용하는 환경은 아직 검증하지 못했습니다.

<details>
<summary><strong>자동 테스트 실행하기</strong></summary>

[두벌식 조합과 한영 판정](dubeolsik.js)은 데스크톱판과 브라우저 데모가 공유합니다. [데모 편집기](editor.js)는 입력란의 선택 영역과 조합 중인 글자를 관리합니다.

```sh
node --test dubeolsik.test.js tests/editor.js
make compact                         # Node.js와 npm으로 배포용 엔진을 만들고 원본과 키별 결과 비교
python3 tests/preferences.py
node tests/stability.js
node tests/accuracy.js
node tests/accuracy.js --preedit      # IBus·Fcitx 5의 조합 상태에서 뒤 단어까지 확인
node tests/accuracy.js --surrounding   # 앞 단어 교정이 가능한 입력란
```

| 명령 | 검사 대상과 준비물 |
| --- | --- |
| `make test-kime` · `make test-kime-gtk` · `make test-kime-xim` | Kime 엔진과 X11의 GTK 3·4, xterm, Xlib 입력을 검사합니다. [준비물과 지원 범위](linux/kime/README.md#검증과-제한) |
| `make test-kime-wayland` · `make test-kime-sway` · `make test-kime-xwayland` | KWin·Sway의 Wayland 입력, Qt 5·6 플러그인, XWayland의 XIM을 검사합니다. [준비물과 지원 범위](linux/kime/README.md#검증과-제한) |
| `bash tests/desktop.sh light` · `bash tests/desktop.sh gjs` | 격리된 X11에서 IBus의 비밀번호·PIN·비공개·숨김 전환과 GTK 3·4 입력란 검사. 선택한 엔진의 빌드 도구, IBus와 IBus 타입 정보, Python 3, PyGObject, Xvfb, xvfb-run, xdotool, YAD, Zenity, dbus-run-session 필요 |
| `bash tests/wayland.sh` | 별도의 GNOME Shell에서 입력, 포커스 이동, 비밀번호, 터미널과 단축키 검사. [실행 방법](docs/accuracy.ko.md#wayland) |
| `bash tests/kde.sh` | 격리된 KWin에서 Qt 6, GTK 3·4, Konsole과 GTK 터미널 검사. KWin, Fcitx 5, Konsole, libei, python3-pyqt6, python3-gobject, gobject-introspection, vte291-gtk4, YAD, Zenity 필요 |

같은 계정과 가상 터미널을 공유하는 환경에서는 위 데스크톱 검사를 하나씩 실행하세요. 터미널의 비밀번호 입력을 시험하는 동안 다른 창에서도 한영 변환이 잠시 멈출 수 있습니다.

시스템에 설치하지 않고 KDE판을 검사하려면 임시 폴더를 지정합니다.

```sh
stage=$(mktemp -d)
make install-fcitx5 DESTDIR="$stage"
bash tests/kde.sh "$stage"
```

</details>

- [v1.1.0 개발 과정의 입력 품질과 검증 결과](docs/quality-2026-12-16.ko.md) · [정확도와 단어표 생성 방법](docs/accuracy.ko.md)
- [일본어·중국어 입력 방식 비교와 설계 근거](docs/ime-design.ko.md)
- 이전 버전 측정 기록 · [메모리와 속도](docs/lightweight-holdout.ko.md) · [뉴스와 쇼핑평](docs/unseen-accuracy.ko.md) · [Wayland와 조사 분리](docs/wayland-accuracy.ko.md)

## 라이선스

- **Kime 실험판**의 모듈과 수정된 엔진은 [Kime 원본 라이선스](https://github.com/Riey/kime/blob/v3.2.0/LICENSE)를 따릅니다. [소스 RPM][srpm]에 수정한 Kime 원본, 의존 소스와 빌드 스크립트가 포함됩니다.
- **공통 판별 코드**는 [MIT](LICENSE) 라이선스를 따릅니다. IBus·Fcitx 5 DEB에는 [QuickJS-NG 0.18.0](https://github.com/quickjs-ng/quickjs/tree/v0.18.0)을 정적으로 링크하고 해당 MIT 라이선스를 포함합니다.
- `dubeolsik.js`의 **생성 단어표와 조합 표시용 접두사, 연속 두 키의 점수표**는 [wordfreq](https://github.com/rspeer/wordfreq) 3.1.1(Robyn Speer)과 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)(Hermit Dave)의 빈도 데이터로 만들었으며 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 따릅니다. 한국어 한 음절이 사전 표제어인지 확인할 때 hunspell-ko 사전도 참고합니다.
- `dubeolsik.js`의 **채팅 초성 목록**은 [DC_inside_comments](https://huggingface.co/datasets/Dasool/DC_inside_comments)(Apache-2.0)와 [bab2min/corpus의 스팀 리뷰](https://github.com/bab2min/corpus/tree/master/sentiment)(Public Domain), 공개 방송 채팅에서 센 빈도를 참고했습니다. 원문은 포함하지 않습니다.
- **평가 문장**의 출처와 라이선스(CC0 1.0, CC BY-SA 4.0)는 [평가 자료 설명](tests/data/README.md)에 있습니다.

[demo]: https://nobadwordss.github.io/auto-hangul-en/
[release]: https://github.com/nobadwordss/auto-hangul-en/releases/tag/v1.1.1
[ibus-rpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/ibus-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm
[fcitx-rpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/fcitx5-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm
[ibus-ubuntu24.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/ibus-auto-hangul-en_1.1.1-1ubuntu24.04_amd64.deb
[fcitx-ubuntu24.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/fcitx5-auto-hangul-en_1.1.1-1ubuntu24.04_amd64.deb
[ibus-ubuntu26.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/ibus-auto-hangul-en_1.1.1-1ubuntu26.04_amd64.deb
[fcitx-ubuntu26.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/fcitx5-auto-hangul-en_1.1.1-1ubuntu26.04_amd64.deb
[ibus-debian13]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/ibus-auto-hangul-en_1.1.1-1debian13_amd64.deb
[fcitx-debian13]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/fcitx5-auto-hangul-en_1.1.1-1debian13_amd64.deb
[kime-rpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm
[kime-ubuntu24.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en_1.1.1-1ubuntu24.04_amd64.deb
[kime-ubuntu26.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en_1.1.1-1ubuntu26.04_amd64.deb
[kime-debian13]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/kime-auto-hangul-en_1.1.1-1debian13_amd64.deb
[key]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/auto-hangul-en.asc
[signature]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/SHA256SUMS.asc
[checksums]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/SHA256SUMS
[srpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/auto-hangul-en-1.1.1-1.fc45.src.rpm
[zip]: https://github.com/nobadwordss/auto-hangul-en/archive/refs/tags/v1.1.1.zip
[issues]: https://github.com/nobadwordss/auto-hangul-en/issues
