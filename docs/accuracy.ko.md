# 정확도와 단어표

`candidate()`는 한 어절의 키열을 판정한다. `TypingSession`은 직전 다섯 어절의 분류와 숫자 경계를 이용해 일부 후보를 바꾼다. 뒤에 올 단어나 문서 본문은 참조하지 않는다. `xl`과 ‘티’의 기본 판정은 그대로다.

## 고정 문장

`node tests/accuracy.js`는 [고정 문장](../tests/data/README.md)을 F2 없이 한 키씩 입력하고, 원문과 완전히 같은 문장이 기록보다 줄면 실패한다. 문장을 고르기 전에 단어표의 기준값을 정했다.

| 문장 전체 일치 | `8c38c07` | 문맥 적용 전 | 문맥 적용 후 |
| --- | ---: | ---: | ---: |
| 한국어 2,000개 | 1,888 | 1,898 (94.90%) | 1,928 (96.40%) |
| 영어 1,508개 | 1,452 | 1,452 (96.29%) | 1,470 (97.48%) |
| 한영 혼용 2,000개 | 1,759 | 1,769 (88.45%) | 1,789 (89.45%) |

[한영 경계와 채팅 자모 개선](short-terms.ko.md#채팅-자모-개선-결과)까지 반영한 개발판에서 회귀 검사 기준은 한국어 1,936개, 영어 1,470개, 혼용 1,802개다. 위 표는 문맥 판정 도입 시점의 기록이다.

고정 문장은 규칙 개발과 회귀 확인에 썼다. 이 자료에서의 개선 폭은 새 자료에서 별도로 확인해야 한다.

## 문맥 규칙 확정 후 새 자료로 평가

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

기본 문장 평가에서는 대문자 키값만 재생한다. `node tests/shift.js`는 대문자를 Shift를 누른 키로 전달하고 두 가지 경우를 따로 측정한다. 이전 버전은 `git show 77f0421:dubeolsik.js`의 출력을 임시 JS 파일로 저장한 뒤 `node tests/shift.js <파일>`로 비교한다.

- 고정 자료에서 쌍자음 뒤에 소문자 모음 키가 있는 한글 어절 1,467개를 중복 없이 뽑았다. 해당 모음까지 Shift를 누른 것으로 바꾸고 F2 없이 확정하면, 원문 일치가 585개에서 1,455개로 늘었다. 남은 12개 중 11개는 키열 전체가 대문자라서 영문 확정을 유지한다. 이 수치는 Shift를 늦게 놓는 조건을 만들어 측정한 값이다.
- 원래 문장의 모든 대문자를 Shift로 입력하면 한국어 1,927/2,000개, 영어 1,470/1,508개, 혼용 1,785/2,000개가 일치했다. 이전보다 한국어 1개, 혼용 4개가 줄었다. ‘떄’가 ‘때’로 바뀐 경우와 `TK`, `WK` 같은 약어를 한글로 읽은 경우가 포함된다.
- Wayland GTK 3·4에서는 왼쪽 Shift를 누른 채 E와 K 또는 E와 P의 키코드를 보낸 뒤 Shift를 놓는다. ‘따분해’와 ‘떼어’, `EK`의 영문 확정과 F2 한글 선택을 검사한다.

## 어절을 독립적으로 입력할 때의 표시 변화

이 검사는 어절마다 세션을 비워 기본 조합 표시를 비교한다. 앞 어절의 영향은 위 문장 단위 평가에서 확인한다.

`node tests/stability.js`는 고정 문장에서 한글·영문이 이어진 구간을 각각 한 키씩 입력한다. 매 키의 표시를 한글, 영문, 혼용으로 나누고 한 구간 안에서 두 번 이상 바뀐 경우를 센다. 마지막 키 다음에는 Space로 끝냈을 때의 판정도 포함한다. 예를 들어 `c → 치 → … → claude`는 두 번, `g → 하 → 한 → 한ㄱ → 한그 → 한글`은 한 번이다. 혼용어에서 필요한 언어 전환도 집계될 수 있다. 실제 사용자의 오타나 불편을 직접 측정한 수치는 아니다.

| 평가 문장 | 전체 구간 | `e6796c3` | `8c38c07` | 현재 |
| --- | ---: | ---: | ---: | ---: |
| 한국어 | 15,619 | 9,348 | 4,754 | 4,733 |
| 영어 | 20,420 | 4,334 | 2,484 | 2,290 |
| 한영 혼용 | 19,006 | 10,756 | 5,809 | 5,767 |
| 합계 | 55,045 | 24,438 | 13,047 | 12,790 |

기존 버전은 `git show 8c38c07:dubeolsik.js`의 출력을 임시 JS 파일로 저장한 뒤 `node tests/stability.js <파일>`로 재현할 수 있다. `spellingKept`는 영문으로만 이루어진 구간에서 매 키를 누른 직후 화면에 그때까지 친 철자가 그대로 보인 횟수를 구간 단위로 센다. 영어 자료에서는 20,420개 중 17,887개에서 18,081개로 늘었고, 혼용 자료의 영문 구간에서는 1,588개 중 1,517개에서 1,523개로 늘었다.

영문 접두사 규칙은 조합 중 표시에만 적용한다. `ch`를 ‘초’로 확정할 때처럼 마지막 키와 Space 직후의 표시 언어가 달라진 경우는 한국어 19→21건, 영어 13→14건, 혼용 11→13건이었다. 보조창에서 확정 후보를 확인할 수 있다. 반복 자모 경계 규칙은 최종 판정에도 적용해 ‘아ㅋㅋ맞네’에서 첫 ㅋ을 받침으로 붙이지 않는다.

## 단어표

`dubeolsik.js`의 `BEGIN GENERATED` 구간은 일반 사전에서 만든다. 평가 문장은 입력으로 쓰지 않는다.

- 같은 키열이 영어 단어와 한국어로 모두 읽히면 빈도가 높은 쪽을 고른다. `work`(Zipf 5.96)는 ‘재가’(3.67)보다, ‘핏’(4.09)은 `vlt`(1.99)보다 흔하다.
- 한국어 빈도에는 ‘셔츠’의 ‘츠’ 같은 형태소도 들어 있다. 사전 표제어가 아닌 한 음절은 영어보다 10배 이상 흔할 때만 한글로 본다. `cm`이 ‘츠’가 되지 않는 이유다.
- 영어는 Zipf 2.5 이상만 넣는다. 이 값은 고정 문장과 겹치지 않는 UD EWT dev, 영화평, 쇼핑평과 파일 크기를 보고 정했다.
- `go`, `so`, `sudo`처럼 직접 적은 영단어 목록은 빈도와 관계없이 영어가 우선한다.

```bash
pip install wordfreq==3.1.1
curl -LO https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018/ko/ko_50k.txt
python3 tests/build-words.py ko_50k.txt | node tests/build-words.js /usr/share/hunspell/ko_KR.dic
```

[wordfreq](https://github.com/rspeer/wordfreq)와 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)의 데이터는 CC BY-SA 4.0이다.

## 남은 한계

- `xl`은 항상 ‘티’로 나온다. F2로 바꾼다.
- ‘내’(`so`), ‘해’(`go`), ‘새’(`to`), ‘양’(`did`)이 단독으로 쓰이면 영어로 나온다.
- 문맥 없이 낱자 하나만 친 ‘ㅋ’, ‘ㅠ’, ‘ㅎ’는 영문자로 남는다. 한글 뒤에서는 반대로 영문 이니셜이 채팅 자모가 될 수 있다.
- 같은 자음 키 두 번은 채팅 자모로 정했다. 그래서 영문 고정 문장의 `500ff`가 `500ㄹㄹ`이 되어 영어 기록이 1453에서 1452로 줄었다. 흔한 초성체 11개(ㅇㅋ, ㄱㅅ 등)는 공개 빈도 자료에 없어 직접 정한 표로 처리한다. 표에 없는 초성체는 F2로 고른다.
- 일반 사전에서 드문 영단어는 한글로 바뀔 수 있다. `gitlab`, `cmake`, `dnf`가 그렇다.

## Wayland

GTK 3·4에서 `claude`, `github`, `visual`, `chrome`의 매 키와 ‘한ㄱ’, ‘한글’, ‘ㅋㅋㅇ’, ‘아ㅋㅋㅁ’, ‘아ㅋㅋ맞ㄴ’, ‘ㅠㅠㅁ’, ‘ㅎㅎ하하’의 조합 표시를 검사한다. `go`와 `xl` 뒤에 각각 Space와 F2를 눌러 ‘해 ’와 ‘xl ’이 한 번씩만 들어가는지, IBus 보조창에 확정 후보와 원래 철자가 표시되고 공백에서 사라지는지도 검사한다. GTK 4 입력란에서 `xl` 뒤에 Space를 누르고 앱이 스스로 포커스를 옮겼을 때 첫 입력란에 ‘티 ’가 남아야 한다.

`tests/wayland.sh`는 임시 디렉터리에 설치한 입력기를 별도의 GNOME Shell에서 실행한다. 경량판과 GJS판 모두 GTK 3·4 입력란의 혼용·한국어 입력, Tab, Esc, 비밀번호 필드, 원문 입력 소스, Meta 단축키 검사를 통과했다. VTE 터미널에서는 명령어가 영문 그대로 들어가고, 한/영 키로 전환한 뒤에도 숨김 입력(`read -s`) 줄에는 원래 키가 전달되며 조합창에 한글이 나타나지 않는다. 다른 터미널이 비밀번호를 기다리는 동안 일반 입력란도 변환하지 않는다. 터미널 검사는 수정 전 경량판에서 조합창에 비밀번호가 한글로 나타나 실패한다. 고정 문장 48개를 실제 입력란에 친 결과도 코어의 출력과 모두 같았다.

```bash
node tests/wayland-samples.js > cases.jsonl
IME_WAYLAND_CASES=$PWD/cases.jsonl CC=cc bash tests/wayland.sh     # 경량판
IME_WAYLAND_CASES=$PWD/cases.jsonl CC=false bash tests/wayland.sh  # GJS판
```

GPU 초기화 중 GNOME Shell이 종료되는 환경에서는 `bwrap --dev-bind / / --tmpfs /sys --setenv LIBGL_ALWAYS_SOFTWARE 1 --setenv __EGL_VENDOR_LIBRARY_FILENAMES /usr/share/glvnd/egl_vendor.d/50_mesa.json`을 앞에 붙인다.
