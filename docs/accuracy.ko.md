# 정확도와 단어표

판정은 조합 중인 한 어절의 키열만 본다. 앞뒤 단어로 `xl`과 ‘티’를 구분하던 규칙과, 평가 문장에서 뽑은 고유명사·경계 표는 제거했다. 그 표를 빼면 표를 뽑은 자료에서만 점수가 떨어지고 나머지 자료에서는 올랐다.

## 고정 문장

`node tests/accuracy.js`는 [고정 문장](../tests/data/README.md)을 F2 없이 한 키씩 입력하고, 원문과 완전히 같은 문장이 기록보다 줄면 실패한다. 문장을 고르기 전에 단어표의 기준값을 정했다.

| 문장 전체 일치 | 커밋 `2e577b8` | 현재 |
| --- | ---: | ---: |
| 한국어 2,000개 | 1,878 (93.9%) | 1,888 (94.4%) |
| 영어 1,508개 | 1,293 (85.7%) | 1,453 (96.4%) |
| 한영 혼용 2,000개 | 1,746 (87.3%) | 1,758 (87.9%) |

이 파일은 회귀 확인에만 쓴다. `--errors`로 나온 단어를 하나씩 추가하면 다시 이 문장에만 맞는 입력기가 된다.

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

- `xl`은 기본적으로 ‘티’로 나온다. F2로 바꾸면 그 선택을 기억한다.
- ‘내’(`so`), ‘해’(`go`), ‘새’(`to`), ‘양’(`did`)이 단독으로 쓰이면 영어로 나온다.
- 낱자 하나만 친 ‘ㅋ’, ‘ㅠ’, ‘ㅎ’는 영문자로 남는다.
- 일반 사전에서 드문 영단어는 한글로 바뀔 수 있다. `gitlab`, `cmake`, `dnf`가 그렇다. 한 번 F2로 고치면 기억한다. 사전에 없는 소문자 영단어 뒤에 붙은 한글(`deb패키지`)도 처음에는 나누지 못하며, Shift+Space로 한 번 경계를 지정하면 기억한다. 자판 구조만으로 나누는 규칙은 사전 영단어 35만 개 중 3만 3천 개를 잘못 나눠 쓰지 않았다.
- 위 정확도는 기억한 단어가 없는 상태에서 잰 것이다.

## Wayland

`tests/wayland.sh`는 임시 디렉터리에 설치한 입력기를 별도의 GNOME Shell에서 실행한다. 경량판과 GJS판 모두 GTK 3·4 입력란의 혼용·한국어 입력, Tab, Esc, 비밀번호 필드, 원문 입력 소스, Meta 단축키 검사를 통과했다. VTE 터미널에서는 명령어가 영문 그대로 들어가고, 한/영 키로 전환한 뒤에도 숨김 입력(`read -s`) 줄에는 원래 키가 전달되며 조합창에 한글이 나타나지 않는다. 다른 터미널이 비밀번호를 기다리는 동안 일반 입력란도 변환하지 않는다. 터미널 검사는 수정 전 경량판에서 조합창에 비밀번호가 한글로 나타나 실패한다. 고정 문장 48개를 실제 입력란에 친 결과도 코어의 출력과 모두 같았다.

```bash
node tests/wayland-samples.js > cases.jsonl
IME_WAYLAND_CASES=$PWD/cases.jsonl CC=cc bash tests/wayland.sh     # 경량판
IME_WAYLAND_CASES=$PWD/cases.jsonl CC=false bash tests/wayland.sh  # GJS판
```

GPU 초기화 중 GNOME Shell이 종료되는 환경에서는 `bwrap --dev-bind / / --tmpfs /sys --setenv LIBGL_ALWAYS_SOFTWARE 1 --setenv __EGL_VENDOR_LIBRARY_FILENAMES /usr/share/glvnd/egl_vendor.d/50_mesa.json`을 앞에 붙인다.
