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
  <a href="#사용법">사용법</a> ·
  <a href="#문제-해결">문제 해결</a>
</p>

<p align="center">
  <a href="https://nobadwordss.github.io/auto-hangul-en/">
    <img src="assets/demo.webp" width="572" alt="브라우저 데모 녹화. 한영 전환 없이 ‘Claude Code 하고 Codex’와 ‘GitHub에 올려요!’를 입력하고, go 뒤에 공백과 F2를 눌러 ‘해 볼까요?’를 완성합니다.">
  </a>
</p>

## 다운로드

**[v1.0.2 정식 릴리스][release] · x86_64 (amd64)**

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
sudo dnf install ./ibus-auto-hangul-en-1.0.2-1.fc45.x86_64.rpm
```

**Ubuntu 24.04 / 26.04 또는 Debian 13** · 아래 명령은 현재 배포판에 맞는 파일명을 선택합니다.

```sh
. /etc/os-release
sudo apt install "./ibus-auto-hangul-en_1.0.2-1${ID}${VERSION_ID}_amd64.deb"
```

1. 로그아웃한 뒤 다시 로그인합니다.
2. **설정 → 키보드 → 입력 소스 → 한국어**에서 **한영 자동 입력기**를 추가합니다.
3. <kbd>Super</kbd>+<kbd>Space</kbd>로 **한A**를 선택합니다. 상단 표시줄이 **A**라면 <kbd>한/영</kbd>을 눌러 자동 입력을 켭니다.

키 입력을 그대로 보낼 때 쓸 **한영 원문 입력**도 같은 메뉴에서 추가할 수 있습니다. 입력 소스 표시가 **원**이면 자동 변환이 꺼져 있습니다.

### KDE Plasma

**Fedora 45**

```sh
sudo dnf install ./fcitx5-auto-hangul-en-1.0.2-1.fc45.x86_64.rpm fcitx5-configtool fcitx5-qt fcitx5-gtk
```

**Ubuntu 24.04 / 26.04 또는 Debian 13** · 아래 명령은 현재 배포판에 맞는 파일명을 선택합니다.

```sh
. /etc/os-release
sudo apt install "./fcitx5-auto-hangul-en_1.0.2-1${ID}${VERSION_ID}_amd64.deb" fcitx5-config-qt
```

1. **시스템 설정 → 가상 키보드**에서 **Fcitx 5**를 선택하고 다시 로그인합니다.
2. **Fcitx 설정**에서 **한영 자동 입력기**를 추가합니다. 목록에 없으면 **현재 언어만 표시**를 끄고 `Auto Hangul`로도 검색해 보세요.
3. <kbd>Ctrl</kbd>+<kbd>Space</kbd> 또는 Fcitx에 지정한 전환 키로 일반 키보드와 자동 입력기를 오갑니다.

### Kime

[서명 확인](#설치-전-서명-확인)을 마친 폴더에서 배포판에 맞는 명령을 실행하세요.

**Fedora 45**

```sh
sudo dnf install ./kime-auto-hangul-en-1.0.2-1.fc45.x86_64.rpm
```

**Ubuntu 24.04·26.04 또는 Debian 13**

```sh
. /etc/os-release
sudo apt install "./kime-auto-hangul-en_1.0.2-1${ID}${VERSION_ID}_amd64.deb"
```

1. 앱 메뉴에서 **Kime 한영 자동 입력 테스트**를 열거나 터미널에서 `kime-auto-hangul-en`을 실행하세요. 로그아웃은 필요 없습니다.
2. 입력창에 `gksrmf hello`를 직접 치고 공백을 누르세요. **한글 hello**가 보이면 성공입니다.
3. 사용할 앱을 실행 도구로 여세요. 예를 들어 GNOME 텍스트 편집기는 `kime-auto-hangul-en gtk4 gnome-text-editor --standalone`으로 실행합니다.

기존 Kime를 덮어쓰거나 기본 입력기를 변경하지 않습니다. 공백을 누르기 **전**까지 F2로 교정할 수 있습니다. [GTK 3·4 및 Qt 6 앱별 실행, 제한과 제거 방법](linux/kime/README.md)

### IBus와 Fcitx 5 설치 확인

일반 텍스트 편집기에서 `gksrmf`을 **직접 타이핑**하고 <kbd>Space</kbd>를 누르세요. **한글**이 입력되면 준비가 끝났습니다. 터미널에서는 영문 입력으로 시작할 수 있습니다.

> [!IMPORTANT]
> SSH로 접속한 원격 서버나 일부 앱의 숨김 입력란에서는 비밀번호가 조합창에 보일 수 있습니다. 입력하기 **전에** GNOME에서는 **한영 원문 입력(원)**, KDE에서는 **일반 키보드**, Kime에서는 **Latin 모드**로 전환하세요. [비밀번호와 입력 기록](#비밀번호와-입력-기록)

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
- **문맥 판정**에는 같은 입력란에서 공백으로 이어진 최근 다섯 어절의 분류를 사용합니다. 문장 부호, 방향키, 입력란 전환 등으로 조합이 끊기면 문맥을 지웁니다. 공백 직후 F2 교정을 위해 직전 단어를 잠시 기억합니다. 입력 기록을 파일에 저장하거나 문서 내용으로 학습하지 않습니다.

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
node --test dubeolsik.test.js
node tests/accuracy.js
```

| 명령 | 검사 대상과 준비물 |
| --- | --- |
| `make test-kime` · `make test-kime-gtk` · `make test-kime-xim` | Kime 엔진과 X11의 GTK 3·4, xterm, Xlib 입력을 검사합니다. [준비물과 지원 범위](linux/kime/README.md#검증과-제한) |
| `make test-kime-wayland` · `make test-kime-sway` · `make test-kime-xwayland` | KWin·Sway의 Wayland 입력, Qt 5·6 플러그인, XWayland의 XIM을 검사합니다. [준비물과 지원 범위](linux/kime/README.md#검증과-제한) |
| `bash tests/desktop.sh light` · `bash tests/desktop.sh gjs` | 격리된 X11에서 IBus의 비밀번호·PIN·비공개·숨김 전환과 GTK 3·4 입력란 검사. 선택한 엔진의 빌드 도구, IBus와 IBus 타입 정보, Python 3, PyGObject, Xvfb, xvfb-run, xdotool, YAD, Zenity, dbus-run-session 필요 |
| `bash tests/wayland.sh` | 별도의 GNOME Shell에서 입력, 포커스 이동, 비밀번호, 터미널과 단축키 검사. [실행 방법](docs/accuracy.ko.md#wayland) |
| `bash tests/kde.sh` | 격리된 KWin에서 Qt 6, GTK 3·4, Konsole과 GTK 터미널 검사. KWin, Fcitx 5, Konsole, libei, python3-pyqt6, python3-gobject, gobject-introspection, vte291-gtk4, YAD, Zenity 필요 |

시스템에 설치하지 않고 KDE판을 검사하려면 임시 폴더를 지정합니다.

```sh
stage=$(mktemp -d)
make install-fcitx5 DESTDIR="$stage"
bash tests/kde.sh "$stage"
```

</details>

- [정확도와 단어표 생성 방법](docs/accuracy.ko.md)
- [일본어·중국어 입력 방식 비교와 설계 근거](docs/ime-design.ko.md)
- 이전 버전 측정 기록 · [메모리와 속도](docs/lightweight-holdout.ko.md) · [뉴스와 쇼핑평](docs/unseen-accuracy.ko.md) · [Wayland와 조사 분리](docs/wayland-accuracy.ko.md)

## 라이선스

- **Kime 실험판**의 모듈과 수정된 엔진은 [Kime 원본 라이선스](https://github.com/Riey/kime/blob/v3.2.0/LICENSE)를 따릅니다. [소스 RPM][srpm]에 수정한 Kime 원본, 의존 소스와 빌드 스크립트가 포함됩니다.
- **공통 판별 코드**는 [MIT](LICENSE) 라이선스를 따릅니다. IBus·Fcitx 5 DEB에는 [QuickJS-NG 0.18.0](https://github.com/quickjs-ng/quickjs/tree/v0.18.0)을 정적으로 링크하고 해당 MIT 라이선스를 포함합니다.
- **생성 단어표**인 `dubeolsik.js`의 `additionalSyllables`와 `ambiguousEnglish`는 [wordfreq](https://github.com/rspeer/wordfreq) 3.1.1(Robyn Speer)과 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)(Hermit Dave)의 빈도 데이터로 만들었으며 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 따릅니다. 한국어 한 음절이 사전 표제어인지 확인할 때 hunspell-ko 사전도 참고합니다.
- **평가 문장**의 출처와 라이선스(CC0 1.0, CC BY-SA 4.0)는 [평가 자료 설명](tests/data/README.md)에 있습니다.

[demo]: https://nobadwordss.github.io/auto-hangul-en/
[release]: https://github.com/nobadwordss/auto-hangul-en/releases/tag/v1.0.2
[ibus-rpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/ibus-auto-hangul-en-1.0.2-1.fc45.x86_64.rpm
[fcitx-rpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/fcitx5-auto-hangul-en-1.0.2-1.fc45.x86_64.rpm
[ibus-ubuntu24.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/ibus-auto-hangul-en_1.0.2-1ubuntu24.04_amd64.deb
[fcitx-ubuntu24.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/fcitx5-auto-hangul-en_1.0.2-1ubuntu24.04_amd64.deb
[ibus-ubuntu26.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/ibus-auto-hangul-en_1.0.2-1ubuntu26.04_amd64.deb
[fcitx-ubuntu26.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/fcitx5-auto-hangul-en_1.0.2-1ubuntu26.04_amd64.deb
[ibus-debian13]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/ibus-auto-hangul-en_1.0.2-1debian13_amd64.deb
[fcitx-debian13]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/fcitx5-auto-hangul-en_1.0.2-1debian13_amd64.deb
[kime-rpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/kime-auto-hangul-en-1.0.2-1.fc45.x86_64.rpm
[kime-ubuntu24.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/kime-auto-hangul-en_1.0.2-1ubuntu24.04_amd64.deb
[kime-ubuntu26.04]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/kime-auto-hangul-en_1.0.2-1ubuntu26.04_amd64.deb
[kime-debian13]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/kime-auto-hangul-en_1.0.2-1debian13_amd64.deb
[key]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/auto-hangul-en.asc
[signature]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/SHA256SUMS.asc
[checksums]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/SHA256SUMS
[srpm]: https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.0.2/auto-hangul-en-1.0.2-1.fc45.src.rpm
[zip]: https://github.com/nobadwordss/auto-hangul-en/archive/refs/tags/v1.0.2.zip
[issues]: https://github.com/nobadwordss/auto-hangul-en/issues
