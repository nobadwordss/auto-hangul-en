# 정확도와 단어표

`candidate()`는 한 어절의 키열을 판정한다. `TypingSession`은 직전 다섯 어절의 분류와 숫자 경계를 이용해 일부 후보를 바꾼다. 커서 위치를 확인할 수 있으면 일부 모호한 어절을 공백 뒤에도 조합 상태로 유지하고 바로 다음 어절로 다시 판정한다. 문서 본문은 예측에 쓰지 않는다. `xl`과 ‘티’의 기본 판정은 그대로다.

## 두 공개 버전 비교

[README](../README.md)의 그래프와 표는 v1.0.2와 v1.1.0의 공통 기능을 비교한다. 두 버전 모두 같은 고정 문장과 기본 입력을 사용하며 개인 사전, 학습, 뒤 단어 교정과 F2 선택은 적용하지 않는다. 한글은 두벌식 자판으로 풀고 영문은 철자대로 입력한다. 공백과 문장 부호까지 정확히 일치한 문장이 5,208개에서 5,284개로 늘었다. 오답 감소율은 (300 − 224) ÷ 300으로 계산했다.

조합 표시 검사는 한글과 영문이 이어지는 각 구간을 독립적으로 입력한다. 한글·영문·혼용 사이에서 두 번 이상 바뀐 구간을 센다. 필요한 전환도 포함되므로 실제 사용자가 누른 한/영 키 횟수나 오타 횟수로 해석할 수 없다. [개발 과정의 별도 평가](quality-2026-12-16.ko.md)는 일부 개선이 이미 들어간 작업본과 비교하므로 기준값이 다르다.

두 태그가 있는 저장소에서 다음과 같이 재현할 수 있다.

```sh
work=$(mktemp -d)
for v in v1.0.2 v1.1.0; do
  git show "$v:dubeolsik.js" > "$work/$v.js"
  node tests/accuracy.js "$work/$v.js"
  node tests/stability.js "$work/$v.js"
done
```

## 고정 문장

`node tests/accuracy.js`는 [고정 문장](../tests/data/README.md)을 F2 없이 한 키씩 입력하고, 원문과 완전히 같은 문장이 기록보다 줄면 실패한다. 문장을 고르기 전에 단어표의 기준값을 정했다.

| 문장 전체 일치 | `8c38c07` | 문맥 적용 전 | 문맥 적용 후 |
| --- | ---: | ---: | ---: |
| 한국어 2,000개 | 1,888 | 1,898 (94.90%) | 1,928 (96.40%) |
| 영어 1,508개 | 1,452 | 1,452 (96.29%) | 1,470 (97.48%) |
| 한영 혼용 2,000개 | 1,759 | 1,769 (88.45%) | 1,789 (89.45%) |

위 표는 문맥 판정을 도입한 시점의 기록이다. [2026년 12월 16일 개발 버전](quality-2026-12-16.ko.md)부터는 입력 환경별로 다음 기준을 따로 검사한다.

| `node tests/accuracy.js` | 한국어 | 영어 | 한영 혼용 | 전체 5,508개 |
| --- | ---: | ---: | ---: | ---: |
| 기본 | 1,952 | 1,486 | 1,846 | 5,284 |
| `--surrounding` | 1,958 | 1,487 | 1,851 | 5,296 |
| `--preedit` | 1,958 | 1,487 | 1,852 | 5,297 |

기본 검사는 이미 확정한 단어를 수정하지 않는다. `--surrounding`은 직전 어절과 커서를 확인해 교체할 수 있는 경우를 다룬다. `--preedit`는 IBus·Fcitx 5에서 모호한 단어를 다음 어절까지 조합 상태로 유지하는 경우를 재생한다. 앱의 지원 여부와 터미널 모드에 따라 사용 가능한 기능이 다르다.

고정 문장은 이전 작업부터 사용한 회귀 검사 자료다. 이번에는 오답을 보고 단어를 추가하지 않았고, 개발 중에 따로 남겨 둔 문장으로도 개선 폭을 확인했다.

## 문맥 규칙 도입 당시 별도 자료 평가

Universal Dependencies r2.16의 [Korean GSD](https://universaldependencies.org/treebanks/ko_gsd/), [Korean Kaist](https://universaldependencies.org/treebanks/ko_kaist/), [English GUM](https://universaldependencies.org/treebanks/en_gum/)에서 배포한 train 파일을 평가용으로만 사용했다. 문장마다 입력 상태를 초기화하고 두벌식 키를 순서대로 재생해 F2 없이 원문 전체가 일치해야 정답으로 셌다. 한글이 포함된 한국어 자료 중 영문자도 있으면 혼용으로 분류했다. 영어는 GUM에서 영문자가 있는 문장만 골랐다.

공백을 정리한 뒤 공백 기준 네 어절 이상이고 ASCII 인쇄 문자와 한글로만 이루어진 문장을 전부 사용했다. 기존 고정 문장과 키열이 같거나 새 자료 안에서 중복되는 문장은 제외했다. 채팅에 특화된 자료가 아니며, 혼용은 한 글자의 영문만 포함해도 해당한다. 따라서 고정 문장과 새 자료의 절대 정확도를 직접 비교하지 않는다.

| 문장 전체 일치 | 문맥 적용 전 | 문맥 적용 후 | 새 정답 | 새 오답 |
| --- | ---: | ---: | ---: | ---: |
| 한국어 24,445개 | 24,001 (98.18%) | 24,253 (99.21%) | 252 | 0 |
| 영어 7,404개 | 7,199 (97.23%) | 7,278 (98.30%) | 79 | 0 |
| 한영 혼용 928개 | 861 (92.78%) | 864 (93.10%) | 3 | 0 |

다음 명령으로 원본 체크섬을 확인하고 같은 평가를 재현한다. 기본 비교 대상은 문맥을 적용하지 않는 `candidate()`다. 디렉터리 뒤에 이전 엔진 JS 파일을 주면 이전 세션과 비교한다. 두 방식의 정답 수와 개선·손실 수는 같았다.

```bash
data=$(mktemp -d)
base=https://raw.githubusercontent.com/UniversalDependencies
curl -fsSL "$base/UD_Korean-GSD/r2.16/ko_gsd-ud-train.conllu" -o "$data/gsd.conllu"
curl -fsSL "$base/UD_Korean-Kaist/r2.16/ko_kaist-ud-train.conllu" -o "$data/kaist.conllu"
curl -fsSL "$base/UD_English-GUM/r2.16/en_gum-ud-train.conllu" -o "$data/gum.conllu"
node tests/context-eval.js "$data"
node tests/context-eval.js "$data" --wayland > "$data/cases.jsonl"
IME_WAYLAND_CASES="$data/cases.jsonl" bash tests/wayland.sh
```

Wayland에서 보낼 수 있는 짧은 문장을 자료별로 16개씩 고르게 뽑았다. 48개 모두 GTK 입력 결과가 엔진의 예측과 일치했고, 원문 기준으로는 한국어 16개, 영어 16개, 혼용 14개가 일치했다.

## Shift를 한 키 늦게 놓는 경우

이번 개발 버전에서 대문자를 실제 Shift 조합으로 재생한 결과는 한국어 1,951개, 영어 1,486개, 혼용 1,841개다. 아래는 Shift 보정을 도입한 시점의 기록이다.

기본 문장 평가에서는 대문자 키값만 재생한다. `node tests/shift.js`는 대문자를 Shift를 누른 키로 전달하고 두 가지 경우를 따로 측정한다. 이전 버전은 `git show 77f0421:dubeolsik.js`의 출력을 임시 JS 파일로 저장한 뒤 `node tests/shift.js <파일>`로 비교한다.

- 고정 자료에서 쌍자음 뒤에 소문자 모음 키가 있는 한글 어절 1,467개를 중복 없이 뽑았다. 해당 모음까지 Shift를 누른 것으로 바꾸고 F2 없이 확정하면, 원문 일치가 585개에서 1,455개로 늘었다. 남은 12개 중 11개는 키열 전체가 대문자라서 영문 확정을 유지한다. 이 수치는 Shift를 늦게 놓는 조건을 만들어 측정한 값이다.
- 원래 문장의 모든 대문자를 Shift로 입력하면 한국어 1,927/2,000개, 영어 1,470/1,508개, 혼용 1,785/2,000개가 일치했다. 이전보다 한국어 1개, 혼용 4개가 줄었다. ‘떄’가 ‘때’로 바뀐 경우와 `TK`, `WK` 같은 약어를 한글로 읽은 경우가 포함된다.
- Wayland GTK 3·4에서는 왼쪽 Shift를 누른 채 E와 K 또는 E와 P의 키코드를 보낸 뒤 Shift를 놓는다. ‘따분해’와 ‘떼어’, `EK`의 영문 확정과 F2 한글 선택을 검사한다.

## 어절을 독립적으로 입력할 때의 표시 변화

이 검사는 어절마다 세션을 비워 기본 조합 표시를 비교한다. 앞 어절의 영향은 위 문장 단위 평가에서 확인한다.

`node tests/stability.js`는 고정 문장에서 한글·영문이 이어진 구간을 각각 한 키씩 입력한다. 매 키의 표시를 한글, 영문, 혼용으로 나누고 한 구간 안에서 두 번 이상 바뀐 경우를 센다. 마지막 키 다음에는 Space로 끝냈을 때의 판정도 포함한다. 예를 들어 `c → 치 → … → claude`는 두 번, `g → 하 → 한 → 한ㄱ → 한그 → 한글`은 한 번이다. 혼용어에서 필요한 언어 전환도 집계될 수 있다. 실제 사용자의 오타나 불편을 직접 측정한 수치는 아니다.

| 평가 문장 | 전체 구간 | `e6796c3` | `8c38c07` | 이번 개선 전 | 개선 후 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 한국어 | 15,619 | 9,348 | 4,754 | 4,722 | 311 |
| 영어 | 20,420 | 4,334 | 2,484 | 2,286 | 1,461 |
| 한영 혼용 | 19,006 | 10,756 | 5,809 | 5,758 | 795 |
| 합계 | 55,045 | 24,438 | 13,047 | 12,766 | 2,567 |

기존 버전은 `git show 8c38c07:dubeolsik.js`의 출력을 임시 JS 파일로 저장한 뒤 `node tests/stability.js <파일>`로 비교할 수 있다. `spellingKept`는 영문만 있는 구간에서 매 키를 누른 직후 그때까지 친 철자가 그대로 보인 구간 수다. 이번 개선 전후로 영어 자료에서는 20,420개 중 18,085개에서 18,923개로, 혼용 자료에서는 1,588개 중 1,523개에서 1,532개로 늘었다.

**공백을 누를 때 표시 언어가 바뀌는 경우**는 한국어 21→22건, 영어 13→23건, 혼용 15→18건으로 늘었다. 예를 들어 영어 단어 다음에 `wh`를 입력하면 `when`으로 이어질 가능성을 고려해 영문을 유지한다. 그대로 Space를 누르면 ‘조’가 된다. 이때 보조창에 실제 Space 확정 결과를 안내한다. 기본 검사에서 반복 전환 또는 공백 전환이 위 기록보다 많아지면 실패한다.

## 단어표

`dubeolsik.js`의 `BEGIN GENERATED` 구간과 `keyPairs`는 일반 사전에서 만든다. 평가 문장과 개인 입력 기록은 생성에 쓰지 않는다.

- [생성 코드](../tests/build-key-pairs.js)는 두벌식과 영문 철자를 같은 키로 나타낸 다음 연속한 두 키의 상대 빈도를 계산한다. 영문 26자와 단어 경계를 포함한 27×27 점수는 혼용 후보를 고를 때 참고한다.
- `hangulPreview`와 `latinPreview`는 조합 중에 자주 등장할 접두사를, `afterHangul`과 `afterEnglish`는 앞 어절의 언어 단서가 있는 경우를 다룬다. 이 표로 확정할 철자를 바꾸지 않는다.
- 같은 키열이 영어 단어와 한국어로 모두 읽히면 빈도가 높은 쪽을 고른다. `work`(Zipf 5.96)는 ‘재가’(3.67)보다, ‘핏’(4.09)은 `vlt`(1.99)보다 흔하다.
- 한국어 빈도에는 ‘셔츠’의 ‘츠’ 같은 형태소도 들어 있다. 사전 표제어가 아닌 한 음절은 영어보다 10배 이상 흔할 때만 한글로 본다. `cm`이 ‘츠’가 되지 않는 이유다.
- 일반 영단어 표는 Zipf 2.5 이상에서 한영 판정이 겹치는 단어를 고른다. 이 값은 고정 문장과 겹치지 않는 UD EWT dev, 영화평, 쇼핑평과 파일 크기를 보고 정했다. 복합 이름의 끝이 조사와 겹치는 경우도 검사한다.
- `titleWords`는 대문자로 시작하는 덜 흔한 이름을 보호한다. 예를 들어 `Skylark`에서 `rk`만 ‘가’로 바꾸지 않는다. 다섯 글자 이상이고 전체가 완성된 한글로 조합되지 않으며, 영문 앞부분이 전체 이름보다 10배 넘게 흔하지 않을 때만 넣는다. 소문자 단독 입력에는 이 표를 쓰지 않는다.
- `go`, `so`, `sudo`처럼 직접 적은 영단어 목록은 빈도와 관계없이 영어가 우선한다.

```bash
pip install wordfreq==3.1.1
curl -LO https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018/ko/ko_50k.txt
python3 tests/build-words.py ko_50k.txt | node tests/build-words.js /usr/share/hunspell/ko_KR.dic
```

[wordfreq](https://github.com/rspeer/wordfreq)와 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)의 데이터는 CC BY-SA 4.0이다.

## 남은 한계

- 문맥 없이 `xl`을 입력하면 ‘티’가 우선이다. F2로 바꾼다.
- ‘내’(`so`), ‘해’(`go`), ‘새’(`to`), ‘양’(`did`)이 단독으로 쓰이면 영어로 나온다.
- 문맥 없이 낱자 하나만 친 ‘ㅋ’, ‘ㅠ’, ‘ㅎ’는 영문자로 남는다. 한글 뒤에서는 반대로 영문 이니셜이 채팅 자모가 될 수 있다.
- 같은 자음 키 두 번은 채팅 자모로 정했다. 그래서 영문 고정 문장의 `500ff`가 `500ㄹㄹ`이 되어 영어 기록이 1453에서 1452로 줄었다. 흔한 초성체 11개(ㅇㅋ, ㄱㅅ 등)는 공개 빈도 자료에 없어 직접 정한 표로 처리한다. 표에 없는 초성체는 F2로 고른다.
- 일부 영문 명령어는 한글로 바뀔 수 있다. 예를 들어 `dnf` 하나만 치면 ‘울’이지만 `sudo dnf`는 그대로 남는다.

## Wayland

GTK 3·4에서 `claude`, `github`, `visual`, `chrome`의 매 키와 ‘한ㄱ’, ‘한글’, ‘ㅋㅋㅇ’, ‘아ㅋㅋㅁ’, ‘아ㅋㅋ맞ㄴ’, ‘ㅠㅠㅁ’, ‘ㅎㅎ하하’의 조합 표시를 검사한다. `go`와 `xl` 뒤에 각각 Space와 F2를 눌러 ‘해 ’와 ‘xl ’이 한 번씩만 들어가는지, IBus 보조창에 확정 후보와 원래 철자가 표시되고 공백에서 사라지는지도 검사한다. GTK 4 입력란에서 `xl` 뒤에 Space를 누르고 앱이 스스로 포커스를 옮겼을 때 첫 입력란에 ‘티 ’가 남아야 한다.

`tests/wayland.sh`는 임시 디렉터리에 설치한 입력기를 별도의 GNOME Shell에서 실행한다. 경량판과 GJS판 모두 GTK 3·4 입력란의 혼용·한국어 입력, Tab, Esc, 비밀번호 필드, 원문 입력 소스, Meta 단축키 검사를 통과했다. VTE 터미널에서는 명령어가 영문 그대로 들어가고, 한/영 키로 전환한 뒤에도 숨김 입력(`read -s`) 줄에는 원래 키가 전달되며 조합창에 한글이 나타나지 않는다. 다른 터미널이 비밀번호를 기다리는 동안 일반 입력란도 변환하지 않는다.

고정 문장 48개와 단위·제품명·주소 등을 다룬 회귀 문장 10개가 GTK 4 입력란에서 모두 원문과 일치했다. `IME_TEST_WEBKIT=1`을 추가하면 영문 입력 소스로 바꾼 뒤 같은 문장을 로컬 데모에 입력하고 커서 위치, F2, Shift+F2, Backspace, Esc도 검사한다. 이 옵션은 GTK 4와 WebKit 6.0용 PyGObject 바인딩이 필요하다.

```bash
node tests/wayland-samples.js > cases.jsonl
IME_WAYLAND_CASES=$PWD/cases.jsonl CC=cc bash tests/wayland.sh                     # 경량판
IME_WAYLAND_CASES=$PWD/cases.jsonl CC=false bash tests/wayland.sh                  # GJS판
IME_TEST_WEBKIT=1 IME_WAYLAND_CASES=$PWD/cases.jsonl bash tests/wayland.sh         # 데모 포함
```

GPU 초기화 중 GNOME Shell이 종료되는 환경에서는 `bash tests/wayland.sh` 앞에 `bwrap --dev-bind / / --tmpfs /sys --setenv LIBGL_ALWAYS_SOFTWARE 1 --setenv __EGL_VENDOR_LIBRARY_FILENAMES /usr/share/glvnd/egl_vendor.d/50_mesa.json`을 넣는다. WebKitGTK 자체의 격리 환경이 빈 `/sys` 아래 디렉터리를 찾지 못하면 `--tmpfs /sys` 뒤에 `--dir /sys/block --dir /sys/bus --dir /sys/class --dir /sys/dev --dir /sys/devices --dir /sys/firmware --dir /sys/fs --dir /sys/kernel --dir /sys/module`을 추가한다.
