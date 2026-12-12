# Linux 패키지 빌드와 배포

[Linux packages 워크플로](../.github/workflows/packages.yml)는 Fedora 45, Ubuntu 24.04 LTS, Ubuntu 26.04 LTS, Debian 13에서 각각 IBus와 Fcitx 5 패키지를 빌드합니다. 대상 CPU는 x86_64(amd64)입니다.

## 공개하지 않고 검증하기

GitHub에서 [Actions → Linux packages](https://github.com/nobadwordss/auto-hangul-en/actions/workflows/packages.yml)로 이동해 **Run workflow**를 선택합니다. 브랜치 실행은 [RPM spec](auto-hangul-en.spec)의 버전을 사용합니다. 각 배포판의 설치 파일은 실행 결과의 **Artifacts**에서 받을 수 있습니다.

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

공개 파일은 바이너리 RPM 2개, 소스 RPM 1개, DEB 6개, `SHA256SUMS`입니다. 체크섬은 다운로드 무결성 확인용입니다. 패키지에 전자 서명은 하지 않습니다. 게시 단계만 GitHub가 제공하는 `GITHUB_TOKEN`을 사용하며 기존 릴리스를 덮어쓰지 않습니다.

일시적인 네트워크 오류라면 실패한 태그 실행에서 **Re-run failed jobs**를 선택하세요. 소스 수정이 필요하면 수정 커밋에 새 버전 태그를 붙입니다.

## 런타임 의존성

- RPM은 Fedora의 `quickjs-ng-devel`로 빌드하고 시스템의 공유 라이브러리를 사용합니다.
- DEB는 [QuickJS-NG](https://github.com/quickjs-ng/quickjs) 소스를 SHA-256으로 확인한 뒤 정적으로 링크합니다. 버전을 바꿀 때는 [deb.sh](deb.sh)의 버전, 체크섬, 소스 목록과 라이선스 표기를 함께 확인하세요. 런타임 수정은 DEB를 다시 빌드해 배포해야 적용됩니다.
- DEB의 공유 라이브러리 의존성은 각 배포판에서 `dpkg-shlibdeps`로 계산합니다. 서로 다른 배포판의 파일을 바꿔 설치하지 마세요.
