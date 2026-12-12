# Linux 패키지 빌드와 배포

[Linux packages 워크플로](../.github/workflows/packages.yml)는 Fedora 45, Ubuntu 24.04 LTS, Ubuntu 26.04 LTS, Debian 13에서 각각 IBus와 Fcitx 5 패키지를 빌드합니다. 대상 CPU는 x86_64(amd64)입니다.

## 공개하지 않고 검증하기

GitHub에서 [Actions → Linux packages](https://github.com/nobadwordss/auto-hangul-en/actions/workflows/packages.yml)로 이동해 **Run workflow**를 선택합니다. 수동 실행에서는 서명 키에 접근하지 않습니다. 브랜치 실행은 [RPM spec](auto-hangul-en.spec)의 버전을 사용합니다. 각 배포판의 설치 파일은 실행 결과의 **Artifacts**에서 받을 수 있습니다.

로컬에서는 Git과 Docker가 있는 x86_64 환경에서 저장소 루트로 이동합니다. 아래 명령 중 필요한 배포판만 실행해도 됩니다. 작업 중인 파일은 먼저 커밋하세요. 빌드 대상은 `HEAD`입니다.

```sh
version=$(awk '/^Version:/ {print $2}' packaging/auto-hangul-en.spec)
bash packaging/container.sh fedora:45 "$version"
bash packaging/container.sh ubuntu:24.04 "$version"
bash packaging/container.sh ubuntu:26.04 "$version"
bash packaging/container.sh debian:13 "$version"
```

빌드가 끝나면 두 번째 컨테이너에서 DNF 또는 APT로 설치합니다. [설치 검사](../tests/installed.sh)는 전용 D-Bus에서 IBus가 확정한 문자열과 종료 상태, Fcitx 5의 한영 혼용·문맥·Shift·F2 동작을 확인합니다. 통과한 패키지만 `build/packages/`에 복사합니다.

## 새 버전 공개하기

1. [RPM spec](auto-hangul-en.spec)의 버전과 변경 기록, [README](../README.md)의 다운로드 링크와 설치 파일명을 새 버전에 맞춰 커밋합니다.
2. 공개할 커밋에서 `v숫자.숫자.숫자` 태그를 만들어 원격 저장소에 푸시합니다. 아래 예시에서는 spec에서 버전을 읽습니다.

```sh
version=$(awk '/^Version:/ {print $2}' packaging/auto-hangul-en.spec)
git tag -a "v$version" -m "한영 자동 입력기 v$version"
git push origin "refs/tags/v$version"
```

3. Actions에서 네 배포판의 결과를 확인합니다. 태그 푸시가 발생하면 해당 커밋과 태그의 버전으로 다시 빌드합니다. 입력기 단위 테스트, 정확도 회귀 검사, 네 배포판의 설치·입력 검사와 [파일 목록 검증](release.sh)을 모두 통과해야 GitHub Releases에 **사전 릴리스**가 공개됩니다.

설치 파일 8개와 소스 RPM에 서명한 뒤 체크섬 목록을 다시 만들고 목록에도 서명합니다. GitHub Releases에는 패키지 9개, DEB 분리 서명 6개, 공개키, `SHA256SUMS`, `SHA256SUMS.asc`가 올라갑니다. Actions의 중간 빌드 파일은 서명 전 파일일 수 있습니다. 설치할 때는 [공개 릴리스](https://github.com/nobadwordss/auto-hangul-en/releases)를 사용하세요.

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
  rpmkeys --dbpath "$db" --define '_pkgverify_level all' --checksig --verbose ibus-auto-hangul-en-0.1.2-1.fc45.x86_64.rpm
)
```

**DEB**는 해당 설치 파일과 파일명 뒤에 `.asc`가 붙은 분리 서명을 같은 폴더에 저장합니다.

```sh
(
  set -e
  file=ibus-auto-hangul-en_0.1.2-1ubuntu24.04_amd64.deb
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

- RPM은 Fedora의 `quickjs-ng-devel`로 빌드하고 시스템의 공유 라이브러리를 사용합니다.
- DEB는 [QuickJS-NG](https://github.com/quickjs-ng/quickjs) 소스를 SHA-256으로 확인한 뒤 정적으로 링크합니다. 버전을 바꿀 때는 [deb.sh](deb.sh)의 버전, 체크섬, 소스 목록과 라이선스 표기를 함께 확인하세요. 런타임 수정은 DEB를 다시 빌드해 배포해야 적용됩니다.
- DEB의 공유 라이브러리 의존성은 각 배포판에서 `dpkg-shlibdeps`로 계산합니다. 서로 다른 배포판의 파일을 바꿔 설치하지 마세요.
