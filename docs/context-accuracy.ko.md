# 앞뒤 문맥을 사용한 의류 크기 판별

새 의류 후기 5,923개에서 자동 입력 결과가 원문 전체와 일치한 비율은 58.1%에서 69.0%로 올랐다. 한 어절 안의 크기 표기만 개선했을 때는 66.7%였다. 여기에 앞뒤 단어를 사용하면서 후기 137개를 추가로 맞혔다(순증).

| 같은 입력의 판정 방식 | 후기 전체 일치 | `m사이즈…` 어절 | 단독 `xl` | 단독 한글 ‘티’ |
| --- | ---: | ---: | ---: | ---: |
| 직전 판 | 3,439/5,923 (58.1%) | 0/386 | 0/190 | 55/55 |
| 새 판, 어절 안만 사용 | 3,950/5,923 (66.7%) | 386/386 | 0/190 | 55/55 |
| 새 판, 앞 두 단어까지 | 4,010/5,923 (67.7%) | 386/386 | 32/190 | 51/55 |
| 새 판, 앞 두 단어와 뒤 한 단어 | 4,087/5,923 (69.0%) | 386/386 | 86/190 | 49/55 |

직전 판과 비교해 후기 666개가 오답에서 정답으로, 18개가 정답에서 오답으로 바뀌었다. 앞 문맥만 사용하는 방식과 비교하면 뒤 한 단어를 함께 사용해 후기 86개를 새로 맞혔고 9개를 놓쳤다. 단독 소문자 `xl`의 정확도는 45.3%이고 실제 ‘티’ 6건은 `xl`로 오전환했다. 의류 밖 비교용 KLUE STS 혼용 문장 517개에서는 네 방식 모두 같은 474개(91.7%)를 맞혔다.

## 입력 동작

크기 약어와 ‘사이즈’가 붙어 있으면 대소문자를 유지하고 뒤의 한글을 복원한다. `xl`처럼 기본 후보가 다른 모호한 크기 표기는 Space를 눌러도 한 단어 동안 확정을 보류한다. 입력기가 실제로 표시한 왼쪽 최대 두 단어, 현재까지 입력한 오른쪽 한 단어의 자동 후보에서 주문·치수·착용 표현을 확인한다. 예를 들어 ‘xl 사이즈’와 ‘면 티 사이즈’의 첫 번째 ‘티’ 키열은 같아도 결과가 다르다. 오른쪽 단어를 지우거나 취소하면 그 단어에서 얻은 단서도 사라진다.

보류한 글자와 공백은 앱의 조합 영역에 남으므로 이미 확정한 앱 본문을 삭제해 교체할 필요가 없다. F2로 선택한 후보는 유지한다. 문장 부호·Tab·필드 전환 등으로 문맥을 끊는다. 문맥은 현재 입력 세션에만 유지하며 앱에 이미 있던 본문이나 주문 옵션을 읽지 않는다.

## 평가 자료와 방법

의류 자료는 공개 CSV의 ‘리뷰내용’ 열 전체에서 완성형 한글과 ASCII 영문자가 함께 들어 있는 본문을 선택했다. 실제 주문 사이즈, 상품명, 브랜드, 작성자 정보는 입력에 사용하지 않았다. HTML 엔티티·공백을 정리하고 NFKC·대소문자·구두점을 정규화한 키로 중복 838개를 제외했다. 앞선 평가 자료와 같은 본문은 0개였다. 후기 하나가 여러 문장일 수 있으므로 본문 전체의 모든 글자가 맞아야 1건을 정답으로 셌다. [의류 후기 원본 저장소](https://github.com/jjweidon/musinsa-review-crawler/tree/HEAD/data)

새 자료의 판정 결과를 확인하기 전에 규칙을 고정했다. 개발 중에는 기존 쇼핑평과 별도 회귀 예문을 사용했다. 추가 비교 자료는 KLUE STS의 배포용 train 파일에서 두 문장 열을 추출해 같은 기준을 적용했다. 이 파일은 입력기 개발에 사용하지 않았다. [KLUE STS 원본](https://github.com/KLUE-benchmark/KLUE/tree/3efd98708a40ff49251fddde35453f8fbb11f536/klue_benchmark/klue-sts-v1.1)

같은 본문을 두벌식 물리 키로 바꿔 한 키씩 재생했다. 다음 단어의 정답이나 문장 끝까지의 원문을 판별기에 넘기지 않았다. 네 방식 모두 수동 교정 없이 비교했다. `m사이즈…`는 소문자 `m사이즈` 뒤에 한글이 더 붙을 수 있으며, 해당 어절 전체가 정확해야 한다. `xl`과 ‘티’는 각각 독립 어절만 집계했다. 두 자료에서 직전 판 비교에 사용한 함수는 서로 다른 완성 키열 24,539개 전부에서 보관한 직전 코어와 후보·언어·분할 위치가 같았다.

격리된 Fedora GNOME Wayland에서 QuickJS와 GJS 입력기로 GTK 3·4의 실제 입력을 확인했다. 명시적 비밀번호 필드, 일반 필드의 조합, Tab 이동을 검사했다. YAD·Zenity가 일반 필드로 보고하는 숨김 입력란에서는 기존처럼 원시 키가 변환됐다. Chromium 데모에서도 문맥 조합, Backspace, F2, 선택 영역 교체와 커서 이동을 확인했다.

## 재현

| 자료 | Git blob 또는 SHA-256 |
| --- | --- |
| 원본 `data/001(1).csv` | `eb4c9ce407142484d63ef74724b09398d9fee586` |
| KLUE STS train 원본 | `4e92fce70fe9f2dbed2ffcb9c2aec7417c6d32ff` |
| 의류 평가 JSONL | `75ea959c952f5c9fc5c9fae5048a2f24309c2021a0f2704efd71c0202ae1f7b0` |
| KLUE 평가 JSONL | `2dd54477cfcd6fd14a7a70b327fcd96aa862d9bd702c68c8c31a7b4b48ea83fe` |
| 개발 전 코어 | `e80a5909e3006f1a7343bb2f230979e174cab563f96effed0b609120c3f8d623` |
| 평가 시 코어 | `95a4a6f092bf600128cb6e060f1270f5966da518b84b45bc38779cde7dee34a1` |

이전 평가 파일 네 개는 [직전 평가의 재현 절차](unseen-accuracy.ko.md)를 따른다.

```sh
python3 tests/context-corpus.py --language mixed --reviews tops.csv --exclude old-mixed.jsonl old-news-qa.jsonl first.jsonl final.jsonl --out apparel.jsonl
python3 tests/context-corpus.py --language mixed --sts sts-train.json --exclude old-mixed.jsonl old-news-qa.jsonl first.jsonl final.jsonl apparel.jsonl --out general.jsonl
node tests/context-accuracy.js < apparel.jsonl
node tests/context-accuracy.js < general.jsonl
node dubeolsik.test.js
```
