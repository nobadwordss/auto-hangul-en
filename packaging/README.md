# Linux 패키지 빌드와 배포

[Linux packages 워크플로](../.github/workflows/packages.yml)는 Fedora 45, Ubuntu 24.04 LTS, Ubuntu 26.04 LTS, Debian 13에서 각각 IBus, Fcitx 5와 Kime 패키지를 빌드합니다. 대상 CPU는 x86_64(amd64)입니다.

## 공개하지 않고 검증하기

GitHub Actions는 `make compact`로 배포용 엔진을 만듭니다. Node.js와 npm이 필요합니다. 잠금 파일에 고정한 빌드 도구를 `build/compact/`에만 설치합니다. 정렬된 영문 사전은 앞 단어와 겹치는 글자 수를, 한글 음절은 앞 음절과의 코드값 차이를 저장합니다. 원래 목록으로 복원되는지 검사하고 Terser로 축소한 뒤, 단위 테스트와 5,508개 문장의 키별 비교를 실행합니다. 결과물은 `build/compact/dubeolsik.js`입니다.

웹 데모와 macOS 앱은 이 파일을 직접 사용합니다. Linux 패키지는 Kime 소스 묶음에 같은 파일과 원본의 SHA-256을 함께 넣고, RPM·DEB 빌드에서 원본이 일치할 때만 IBus와 Fcitx 5에 포함합니다. 일반 소스 설치는 npm 없이 동작합니다. 축소본을 로컬에서 확인하려면 `make compact` 후 `CORE_DIR=build/compact bash tests/desktop.sh light` 또는 `make test-kime CORE_DIR=build/compact`를 실행하세요.

GitHub에서 [Actions → Linux packages](https://github.com/nobadwordss/auto-hangul-en/actions/workflows/packages.yml)로 이동해 **Run workflow**를 선택합니다. 수동 실행에서는 서명 키에 접근하지 않습니다. 브랜치 실행은 [RPM spec](auto-hangul-en.spec)의 버전을 사용합니다. 각 배포판의 설치 파일은 실행 결과의 **Artifacts**에서 받을 수 있습니다.

로컬에서는 Git과 Docker가 있는 x86_64 환경에서 저장소 루트로 이동합니다. 아래 명령 중 필요한 배포판만 실행해도 됩니다. 작업 중인 파일은 먼저 커밋하세요. 빌드 대상은 `HEAD`입니다.

```sh
version=$(awk '/^Version:/ {print $2}' packaging/auto-hangul-en.spec)
bash packaging/container.sh fedora:45 "$version"
bash packaging/container.sh ubuntu:24.04 "$version"
bash packaging/container.sh ubuntu:26.04 "$version"
bash packaging/container.sh debian:13 "$version"
```

빌드가 끝나면 두 번째 컨테이너에서 DNF 또는 APT로 설치합니다. [설치 검사](../tests/installed.sh)는 전용 D-Bus에서 IBus가 확정한 문자열과 종료 상태, Fcitx 5의 한영 혼용·문맥·Shift·F2 동작을 확인합니다. [Kime 설치 검사](../tests/kime-installed.sh)는 GTK 3·4 및 Qt 6 입력과 비밀번호, 설정 유지, 테스트 창 실행을 확인합니다. 통과한 패키지만 `build/packages/`에 복사합니다.

## 새 버전 공개하기

| 태그 예시 | GitHub Releases | RPM·DEB 버전 |
| --- | --- | --- |
| `v1.1.1` | 정식 릴리스로 공개하고 **Latest**로 지정 | `1.1.1` |
| `v1.1.1-beta.1` | 베타 버전으로 공개하고 기존 Latest 유지 | `1.1.1~beta.1` |
| `v1.1.1-rc.1` | 출시 후보로 공개하고 기존 Latest 유지 | `1.1.1~rc.1` |

[버전 처리 코드](version.sh)는 위 세 가지 형식만 허용합니다. 패키지에서는 같은 버전의 베타, 출시 후보, 정식판 순으로 업그레이드할 수 있도록 `~`를 씁니다. `bash tests/release.sh`로 공개 유형과 다운로드 파일명을 확인할 수 있습니다.

1. [RPM spec](auto-hangul-en.spec)의 버전과 변경 기록, [IBus](../linux/auto-hangul-en.xml)와 [Fcitx 5](../linux/fcitx5/addon.conf)의 버전, [macOS 시험판](../macos/Info.plist)의 버전과 빌드 번호를 갱신합니다. [README](../README.md)와 [Kime 설치 안내](../linux/kime/README.md)의 다운로드 링크와 설치 파일명도 맞춥니다. README에서 새 버전의 변경 안내를 `<!-- typing-X.Y.Z-start -->`와 `<!-- typing-X.Y.Z-end -->`로 감싸면 정식 릴리스 본문에 포함됩니다.
2. 정식 출시할 커밋에서 아래 명령으로 버전 태그를 푸시합니다. 사전 테스트용 태그에는 `-beta.1` 또는 `-rc.1`과 같은 접미사를 붙입니다.

```sh
version=$(awk '/^Version:/ {print $2}' packaging/auto-hangul-en.spec)
git tag -a "v$version" -m "한영 자동 입력기 v$version"
git push origin "refs/tags/v$version"
```

3. Actions에서 네 배포판의 결과를 확인합니다. 태그 푸시가 발생하면 해당 커밋과 태그의 버전으로 다시 빌드합니다. 입력기 단위 테스트, 정확도 회귀 검사, 네 배포판의 설치·입력 검사와 [파일 목록 검증](release.sh)을 모두 통과해야 태그에 해당하는 유형으로 GitHub Releases에 공개됩니다.

설치 파일 12개와 소스 RPM에 서명한 뒤 체크섬 목록을 다시 만들고 목록에도 서명합니다. GitHub Releases에는 RPM·DEB와 소스 RPM 총 13개, DEB 분리 서명 9개, 공개키, `SHA256SUMS`, `SHA256SUMS.asc`가 올라갑니다. Actions의 중간 빌드 파일은 서명 전 파일일 수 있습니다. 설치할 때는 [공개 릴리스](https://github.com/nobadwordss/auto-hangul-en/releases)를 사용하세요.

일시적인 네트워크 오류라면 실패한 태그 실행에서 **Re-run failed jobs**를 선택하세요. 소스 수정이 필요하면 수정 커밋에 새 버전 태그를 붙입니다.

## 개별 패키지 확인

[설치 안내](../README.md#설치-전-서명-확인)에서 지문을 대조한 공개키를 사용합니다. 아래 예시는 Fedora 45와 Ubuntu 24.04의 IBus 패키지입니다. 다른 패키지를 검사할 때는 파일명을 바꿔 주세요.

**RPM**은 임시 RPM 데이터베이스에 공개키를 가져와 내장 서명을 확인합니다.

```sh
(
  set -e
  db=$(mktemp -d)
  trap 'rm -rf -- "$db"' EXIT
  rpmkeys --dbpath "$db" --import auto-hangul-en.asc
  rpmkeys --dbpath "$db" --define '_pkgverify_level all' --checksig --verbose ibus-auto-hangul-en-1.1.1-1.fc45.x86_64.rpm
)
```

**DEB**는 해당 설치 파일과 파일명 뒤에 `.asc`가 붙은 분리 서명을 같은 폴더에 저장합니다.

```sh
(
  set -e
  file=ibus-auto-hangul-en_1.1.1-1ubuntu24.04_amd64.deb
  keyring=$(mktemp)
  trap 'rm -f "$keyring"' EXIT
  gpg --dearmor < auto-hangul-en.asc > "$keyring"
  gpgv --keyring "$keyring" "$file.asc" "$file"
)
```

## 서명 키 관리

- 프로젝트 전용 인증 주 키는 릴리스 환경에 등록하지 않습니다. GitHub의 `release-signing` 환경에는 서명용 하위 키만 `PACKAGE_SIGNING_SUBKEY`로 저장합니다. 버전 태그에 대한 접근 제한과 태그 푸시 권한을 함께 관리하세요. 태그를 푸시할 수 있는 사람은 서명 워크플로도 바꿀 수 있습니다.
- [서명 단계](sign.sh)는 네트워크가 차단된 컨테이너에서 일회용 키링을 사용합니다. 지문이 다르거나 주 개인키가 포함된 경우 중단합니다. 게시 단계는 서명용 비밀 값에 접근하지 않고 공개키로 다시 검사합니다.
- 현재 서명 하위 키는 2028년 12월 11일에 만료됩니다. 갱신할 때는 공개키 파일, 서명 스크립트의 지문, 검증 문서와 환경 시크릿을 함께 확인하세요. 키를 교체했다면 이전 릴리스에 첨부된 키의 기록도 보관하세요.
- 하위 키가 유출되면 서명을 중단하고 해당 키를 폐기한 뒤 갱신한 공개키와 새 지문을 공지합니다. 주 키 폐기 인증서는 주 키 전체를 폐기할 때만 사용합니다.

## 런타임 의존성

- IBus·Fcitx 5 RPM은 Fedora의 `quickjs-ng-devel`로 빌드하고 시스템의 공유 라이브러리를 사용합니다.
- IBus·Fcitx 5 DEB는 [QuickJS-NG](https://github.com/quickjs-ng/quickjs) 소스를 SHA-256으로 확인한 뒤 정적으로 링크합니다. 버전을 바꿀 때는 [deb.sh](deb.sh)의 버전, 체크섬, 소스 목록과 라이선스 표기를 함께 확인하세요. 런타임 수정은 DEB를 다시 빌드해 배포해야 적용됩니다.
- DEB의 공유 라이브러리 의존성은 각 배포판에서 `dpkg-shlibdeps`로 계산합니다. 서로 다른 배포판의 파일을 바꿔 설치하지 마세요.

## Kime 패키지 재빌드

[준비 단계](kime/prepare.sh)는 고정한 Rust 컨테이너에서 Kime 3.2.0의 SHA-256을 확인하고 패치를 적용합니다. 앱 모듈에 필요한 Cargo 의존 소스를 묶어 오프라인으로 빌드합니다. 각 배포판에서 제공하는 GTK 및 Qt 헤더로 모듈을 컴파일합니다. Fedora에서는 Rust 엔진도 다시 빌드하며 DEB는 준비 단계의 정적 엔진을 사용합니다.

[소스 RPM](https://github.com/nobadwordss/auto-hangul-en/releases/download/v1.1.1/auto-hangul-en-1.1.1-1.fc45.src.rpm)에 전체 프로젝트와 의존 소스를 포함한 `kime-3.2.0.tar.gz`가 함께 들어 있습니다. 소스 RPM을 빈 폴더에서 `rpm2cpio 파일명.src.rpm | cpio -id`로 풀면 두 소스 압축 파일과 RPM spec을 얻습니다. `kime-3.2.0` 폴더에서 [engine.sh](kime/engine.sh)로 엔진을 빌드하고 프로젝트에서 [install.sh](kime/install.sh)로 모듈을 패키지용 임시 경로에 설치합니다. 빌드 전체를 재현하려면 위의 배포판별 컨테이너 명령을 사용하세요.
