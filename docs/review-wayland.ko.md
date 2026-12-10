# 한국어 전용 평가와 Wayland 입력 검증

## 입력 동작

GNOME의 **한영 자동 입력기**와 **한영 원문 입력**을 입력 소스에 추가하고 Super+Space나 상단 메뉴로 선택한다. 원문 소스는 IBus의 기본 엔진을 사용하며 자동 판정 세션을 만들지 않는다. 비밀번호·PIN 또는 비공개 힌트를 보내는 필드는 자동 소스에서도 우회한다. YAD와 Zenity는 Wayland에서 일반 입력란과 숨김 입력란에 같은 용도를 보내므로, 이들 앱에서 변환을 끄려면 입력 전에 **원**을 선택한다.

공백 직후 조합에 남은 `xl `이나 `xl 잘 `에 Esc를 누르면 해당 조합을 버린다. 첫 Esc는 입력기가 소비하고 조합이 끝난 후의 Esc는 앱에 전달한다. 경량판과 GJS판 모두 IBus Meta 마스크가 있는 문자 단축키를 앱에 전달한다.

## 정확도

공개 상의·아우터·하의 후기 3개 파일에서 중복을 제거하고, 한글 음절이 있는 본문을 ASCII 영문 포함 여부로 나눴다. 수량·문장부호·이모지가 들어간 후기 역시 이 기준을 적용했다. 직전 로컬 커밋 `be6a0cf`와 수정판에 두벌식 키를 순서대로 재생했다. [자료 파일과 Git blob](xl-tee-context.ko.md#재현)

| 측정 항목 | 직전 판 | 수정판 |
|---|---:|---:|
| 한국어 전용 후기 전체 일치 | 203,994 / 225,367 | 204,023 / 225,367 |
| 한국어 전용 후기에서 영문자 없이 출력 | 205,317 / 225,367 | 205,346 / 225,367 |
| 한국어 전용 후기의 단독 ‘티’ | 391 / 424 | 413 / 424 |
| 혼용 후기 전체 일치 | 5,405 / 8,757 | 5,405 / 8,757 |
| 혼용 후기의 단독 소문자 xl | 83 / 109 | 83 / 109 |
| 혼용 후기의 단독 ‘티’ | 33 / 35 | 33 / 35 |
| 별도 KLUE STS 한국어 전용 문장 전체 일치 | 22,377 / 22,764 | 22,377 / 22,764 |

‘흰색 티 구입’, ‘안에 티 입으면’ 등 옷을 가리키는 단서를 추가했다. 앞선 리뷰에서 본 ‘티’ 표본은 이번 수정에 사용했다. 의류 결과는 같은 자료에서의 회귀 평가이며, 별도 KLUE 문장은 이번 규칙 조정에 사용하지 않았다. 의류 전체에서는 틀리던 후기 29개를 더 맞혔고 기존 정답을 잃은 후기는 없었다. 한국어 전용 후기에서 ‘티’ 오판 11건, 어떤 위치든 ASCII 영문자가 출력된 후기 20,021개가 남았다.

## 실제 Wayland 입력

격리한 Fedora GNOME Shell에서 QuickJS 경량판과 GJS판을 각각 실행했다. YAD(GTK 3)와 Zenity(GTK 4)의 일반 입력란에서 한영 혼용 입력과 한국어 문장을 확인했다. 보류 중 Esc가 대화상자를 닫지 않는지, Tab이 다른 필드로 이동하는지, 명시적 비밀번호 필드의 자동 우회 및 원문 소스의 숨김 입력을 검사했다. 원문 소스에서는 숨김 입력란에 비어 있지 않은 조합 문자열이 전송되는지도 Wayland 프로토콜에서 확인했다. Meta 마스크 검사는 같은 격리 세션의 IBus 입력 컨텍스트에 직접 전달했다.

실제 후기 본문 32개를 GTK 4 입력란에 한 키씩 보내고 Enter로 제출했다. 120자 이하이고 시험용 US 키보드로 재생할 수 있는 후기 중에서 한국어·혼용 각각 일반 8개와 목표 표기 포함 8개를 내용 해시 순으로 뽑았다. 두 엔진 모두 32개 출력이 코어의 예측과 일치했다. 원래 후기 전체와 일치한 건수는 한국어 **14/16**, 혼용 **9/16**이었다. 이 소표본은 실제 앱과 코어의 동작을 대조하기 위해 구성했다.

## 재현

기존 제외 파일 8개와 원본 3개는 직전 평가와 같은 파일이다. 평가 JSONL의 SHA-256은 `e5d998017f6886146b1f20b483149b3d3dc48b17f51a6594f77f7261fd8cfded`다. `context-corpus.py`의 기본값은 한국어 전용과 혼용을 모두 포함하며, `--language korean` 또는 `--language mixed`로 한쪽만 만들 수 있다.

```bash
work=$(mktemp -d)
prior=(old-mixed.jsonl old-news-qa.jsonl first.jsonl final.jsonl apparel.jsonl general.jsonl new-tops.jsonl new-outer.jsonl)
git show be6a0cf:dubeolsik.js > "$work/before.js"
python3 tests/context-corpus.py --reviews '001(3).csv' '002(2).csv' '003(1).csv' --exclude "${prior[@]}" --out "$work/all.jsonl"
node tests/context-accuracy.js --compare-engine "$work/before.js" < "$work/all.jsonl"
node tests/wayland-samples.js < "$work/all.jsonl" > "$work/wayland.jsonl"
node dubeolsik.test.js
IME_WAYLAND_CASES="$work/wayland.jsonl" CC=cc bash tests/wayland.sh
IME_WAYLAND_CASES="$work/wayland.jsonl" CC=false bash tests/wayland.sh
```

경량판 검사에는 IBus와 QuickJS-ng 개발 헤더·라이브러리가 필요하다. 시험 스크립트는 임시 디렉터리 아래에 설치한다. 소프트웨어 렌더링을 사용하는 이 환경에서는 검증용 GNOME 세션 안에서 Mesa EGL과 빈 sysfs를 사용했다. KLUE 평가 JSONL의 SHA-256은 `becfa4913441a5c2c62c984259c6f75fa353ca736b53e2e50a7a7721170587f5`다. [KLUE 원본 및 추출 방법](context-accuracy.ko.md#재현)
