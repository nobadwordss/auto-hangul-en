<img src="assets/icon.svg" width="64" height="64" alt="">

# 한영 자동 입력기

## Fedora 데스크톱 입력기

GNOME의 IBus 입력 소스로 쓰는 두벌식·영문 자동 입력기입니다. QuickJS-ng 경량판과 GJS판은 브라우저 데모와 같은 한영 판정 코드를 실행합니다. IBus로 텍스트를 입력하는 앱에서 사용할 수 있습니다.

| 조합 중 누르는 키 | 동작 |
| --- | --- |
| F2 | 현재 단어의 한글·영문 후보 교체. 한영 혼용 후보에서는 전체 영문 → 전체 한글 → 자동 후보 순환 |
| Tab | 현재 단어 확정 후 앱의 Tab 동작 실행 |
| Backspace | 마지막 물리 키 입력 한 개 삭제 |
| Esc | 현재 조합 취소. 공백 직후 보류한 후보도 취소하며, 조합이 끝나면 다음 Esc는 앱에 전달 |
| Space | 단어를 구분. 모호한 크기 표기는 다음 단어까지 조합. ‘잘’, ‘안’ 같은 부사나 띄어 쓴 조사 뒤에서는 한 단어 더 확인 |
| 문장 부호 | 현재 조합 확정 후 해당 키 입력 |
| Shift+Space | 공백 없이 현재 구간 확정. `Codex` → Shift+Space → `dptj` → Space를 누르면 ‘Codex에서 ’ 입력 |

**입력한 키를 그대로 보내려면** GNOME 설정 → 키보드 → 입력 소스에서 한국어의 **한영 원문 입력**도 추가하세요. 입력하기 전에 Super+Space 또는 상단 입력 소스 메뉴로 **원**을 선택하고, 자동 변환을 다시 쓰려면 **한A**로 돌아옵니다. 비밀번호·PIN으로 표시된 입력란은 자동 소스에서도 변환을 건너뜁니다. YAD·Zenity처럼 숨김 입력란을 일반 필드로 알리는 앱에서는 원문 소스를 직접 선택해야 합니다.

영문 뒤의 조사와 자주 붙는 명사·접미사를 자동으로 구분합니다. `Brmq`는 ‘B급’, `Enterzlfmf`는 ‘Enter키를’, `Codexdptjsms`는 ‘Codex에서는’이 됩니다. 자동 판정이 어려운 조합에는 Shift+Space로 경계를 지정할 수 있습니다.

반대 방향도 인식합니다. `cosjfA`는 ‘채널A’, `cosjfAdptj`는 ‘채널A에서’, `roffjrtlS`는 ‘갤럭시S’가 됩니다. 쌍자음·ㅒ·ㅖ를 입력하는 Shift 키와 영문 대문자가 겹칠 때는 자연스럽게 조합되는 한글을 우선합니다.

‘몇m이나’, ‘수십km’, ‘올레tv에서’, ‘찬성vs반대’처럼 짧은 소문자가 붙으면 앞의 수량 표현이나 약어 양쪽의 한글을 이용해 나눕니다. ‘많이’와 ‘만g이’는 같은 키로 입력되므로 이 경우에는 ‘많이’를 표시합니다. ‘만g’을 입력하려면 ‘만’ 다음에 Shift+Space로 경계를 확정한 뒤 `g`를 입력합니다.

‘m사이즈를’은 한 어절 안에서 구분합니다. `xl`과 ‘티’는 같은 키를 쓰므로 ‘사이즈는 xl’, ‘xl 주문했어요’, ‘흰 티 한장’처럼 앞뒤 어휘를 활용합니다. ‘보통 티 잘 안나요’와 ‘보통 xl 잘 맞아요’는 뒤의 동사까지 조합해 구분합니다. 최근 40자에 있는 치수·구분자도 살펴 ‘183/76 xl’, ‘2xl’과 ‘레이어드 티 사이즈’를 구분합니다. 공백 직후 Backspace를 누르면 보류한 단어로 돌아가 F2로 고칠 수 있습니다. Tab이나 문장 부호를 누르면 현재 표시된 조합을 확정합니다.

[리뷰 수정 후 Wayland와 한국어 전용 후기 평가](docs/review-wayland.ko.md)

[남은 xl·티 134건의 분석과 미사용 후기 8,757개 검증](docs/xl-tee-context.ko.md)

[xl·티 오류 분석과 새 의류 후기 19,090개 검증](docs/xl-errors.ko.md)

[새 의류 후기에서 문맥 유무에 따른 측정 결과](docs/context-accuracy.ko.md)

**검증**은 프로젝트 루트에서 `bash tests/desktop.sh`로 실행합니다. 임시 디렉터리에 설치 파일을 만들고, 전용 D-Bus·IBus·Xvfb 세션에서 YAD(GTK 3)와 Zenity(GTK 4)의 실제 입력란을 검사합니다. 실행에는 선택한 엔진과 make, ibus, Xvfb와 xvfb-run, xdotool, yad, zenity, dbus-run-session이 필요합니다.

**설치** 시 Fedora의 `gcc`, `pkgconf-pkg-config`, `glib2-devel`, `ibus-devel`, `quickjs-ng-devel`을 준비하고 `sudo make install-light`를 실행하면 경량판이 설치됩니다. 실행 시에는 IBus와 `quickjs-ng-libs`가 필요합니다. 기존 GJS판을 선택하려면 `sudo make install-gjs`를 사용합니다. `make install`은 개발 헤더 유무에 따라 판을 선택합니다. 설치 후 다시 로그인합니다. GNOME 설정 → 키보드 → 입력 소스에서 한국어의 **한영 자동 입력기**를 추가하고 선택합니다. 운영체제와 앱이 입력 방법을 지원하는 범위에 따라 동작합니다.

[일본어·중국어 입력 방식 비교와 설계 근거](docs/ime-design.ko.md)

[경량판의 메모리·속도와 새 자료 정확도](docs/lightweight-holdout.ko.md)

[미사용 뉴스·쇼핑평 15,449개의 판별 정확도와 남은 오류](docs/unseen-accuracy.ko.md)

[Wayland 호환성과 공개 혼용 문장 정확도](docs/wayland-accuracy.ko.md)

## 브라우저 데모

PC 브라우저에서 `index.html`을 열고 키보드를 영문 QWERTY로 설정하세요. 서버나 패키지 설치 없이 페이지의 입력란에서 동작합니다.

- `Claude Code gkrh Codex`를 입력하면 `Claude Code 하고 Codex`가 됩니다.
- 공백과 문장 부호는 현재 단어를 확정합니다. 확정 전에는 F2 또는 **현재 단어 전환** 버튼으로 다른 해석을 선택할 수 있습니다. 백스페이스는 원래 키 입력 하나를 지웁니다.
- 영문 단어 목록, 한글 단어·음절 목록, 연속해서 조합되는 음절 수로 언어를 추정합니다. `go`와 `해`처럼 두 해석이 모두 가능한 경우가 있습니다.
- 물리 키보드에서 직접 입력한 영문자에 적용됩니다. 붙여넣기와 운영체제 IME 조합 입력은 브라우저가 처리합니다.

두벌식 조합과 언어 판정은 `dubeolsik.js`, 입력란의 편집 처리는 `editor.js`에 있습니다. 조합 및 판정 검사는 `node --test dubeolsik.test.js`로 실행합니다.
