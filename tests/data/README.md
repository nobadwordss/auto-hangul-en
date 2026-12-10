# 고정 평가 문장

회귀 확인용이다. 여기서 틀린 단어를 보고 `dubeolsik.js`의 단어나 규칙을 추가하지 않는다.

| 파일 | 출처 | 라이선스 |
| --- | --- | --- |
| `korean.txt` 1~1000행 | [NSMC](https://github.com/e9t/nsmc) train 중 영문자가 없는 영화평 | CC0 1.0 |
| `korean.txt` 1001~2000행 | [KLUE](https://github.com/KLUE-benchmark/KLUE) STS train 중 영문자가 없는 문장 | CC BY-SA 4.0 |
| `mixed.txt` 1~1000행 | NSMC train 중 한글과 영문자가 모두 있는 영화평 | CC0 1.0 |
| `mixed.txt` 1001~2000행 | KLUE YNAT train 중 한글과 영문자가 모두 있는 뉴스 제목 | CC BY-SA 4.0 |
| `english.txt` | [UD English EWT](https://github.com/UniversalDependencies/UD_English-EWT/tree/491be069d36e378f67c29f183699eea88308ea42) test 중 네 단어 이상인 ASCII 문장 | CC BY-SA 4.0 |

공백을 정리하고 중복을 제거한 뒤 내용의 SHA-256 순으로 골랐다.
