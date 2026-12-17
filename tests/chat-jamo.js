"use strict";

// Handwritten examples for developing the chat rules. Separate from the
// fixed evaluation sentences and the independent dictionary comparison.
const path = require("node:path");
const { encode } = require("./replay-keys");
const { TypingSession } = require(process.argv[2] ? path.resolve(process.argv[2]) : "../dubeolsik");
const groups = {
  single: "아ㅋ 아ㅎ 와ㅋ 영화ㅋ 영화ㅎ 최고ㅋ 뭐야ㅋ 대박ㅋ 대박ㅎ 좋다ㅎ 왜ㅠ 슬프다ㅠ 슬프다ㅜ 고마워ㅎ 좋아요ㅎ 진짜ㅋ 아ㅋ맞아 좋아ㅋ좋다 웃겨ㅋ 재밌어ㅋ 아니ㅋ 진짜ㅎ 아ㅎ맞아 미안ㅠ 미안ㅜ 안녕ㅠ 힘들ㅠ 눈물ㅠ 정말ㅠ 속상ㅠ 헐ㅠ".split(" "),
  repeat: "아ㅋㅋ맞네 ㅎㅎ하하 ㅋㅋ쿠 ㅇㅇ맞아 ㄱㄱ하자 ㄴㄴ아니야 ㄷㄷ무섭다 ㅂㅂ잘가 ㄷㄷㄷ대박 ㅡㅡ뭐야 응ㅇㅇ 맞아ㅇㅇ 아니ㄴㄴ 가자ㄱㄱ 안녕ㅂㅂ ㅇㅇ안녕 ㅇㅇ그래 안녕ㅇㅇ ㄱㄱㄱ ㄴㄴㄴ ㅂㅂㅂ".split(" "),
  sequence: "ㅋㅋㅎ ㅋㅎㅋ ㅎㅎㅋ ㅋㅋㅠㅠ ㅠㅠㅋㅋ 아ㅋㅋㅋ맞네ㅎㅎ 아ㅠㅠ맞아ㅠㅠ 고마워ㅠㅜ 재밌다ㅋㅋㅠㅠ 웃겨ㅋㅋㅋㅎㅎ ㅠㅅㅠ ㅇㅅㅇ ㅜㅡㅜ ㅠㅡㅠ".split(" "),
  initials: "ㅇㅋ알겠어 ㅎㅇ반가워 ㅇㅈ합니다 ㄱㅅ합니다 ㄱㅅㄱㅅ ㅈㅅㅈㅅ ㅇㅋㅇㅋ ㄹㅇㅋㅋ ㅇㅈㅋㅋ ㅋㅋㄹㅇ 진짜ㄹㅇ ㅅㄱ요 ㄱㅅ요 ㅇㅈ함".split(" "),
  stream: "ㅁㄷㅊㅇ ㅌㅊㅇ ㅇㄷㅊㅇ ㅅㅍㅊㅇ ㅈㄱㅊㅇ ㅁㄷㅁㅇ ㅂㅁㅇ ㅇㄷㅁㅇㅋㅋ ㅌㅁㅇ ㅅㅍㅌㅊㅇ ㅋㅋㅈㄱㅊㅇ ㄹㅈㄷ네 ㄴㅇㅅㅋㅋ ㄴㅇㅅㄴㅇㅅ ㅈㄱㅊㅇㄹㅇ ㅁㄷㅊㅇ이네ㅋㅋ ㅅㅅㅅㅅ ㅆㄱㄴ ㅆㅅㅌㅊ ㅍㅌㅊ ㅎㅌㅊ ㅁㅌㅊ ㄱㅇㄷ ㅇㄱㄹㅇ ㄴㅇㅂㅈ ㅇㅂㅇ ㅇㅂㅇㅅ ㅇㅂㅇㅇ ㅊㅈㅈ ㅁㅊㄷㅋㅋ ㅋㅋㅊㅇ 오뱅있 오뱅없 방종 도네 치지직 억까 트수 알잘딱깔센".split(" "),
  community: "ㄷㅅㅎ ㅇㅅㅌㅅ ㅇㅅㄹㅅ ㅅㅍㅍㅍ ㄹㅊㄱ ㅁㅊㄷㅁㅊㅇ ㅎㅇㅌ ㅍㅇㅌ ㄱㅇㅇ ㅁㄴㅇㄹ ㅋㄴㅇ이 ㅇㄴㄷ였나 ㅈㅂㅈㅂ ㄷㄱㄷㄱ ㅁㅇㅁㅇ ㅁㅊㅁㅊ ㅂㄷㅂㄷ ㅊㅋㅊㅋ ㅊㅊㅊ".split(" "),
  variants: "ㅋㅋㅎㅎㅈㄱㅊㅇ ㄷㅅㅎㅋ ㄴㅇㅅㅋ ㅈㅂㅈㅂㅈㅂㅈㅂ ㄷㄱㄷㄱㄷㄱㅋㅋ ㅁㅇㅁㅇㅁㅇ ㅂㄷㅂㄷ하네 ㄷㅅㅎㅋㅋ ㄷㅅㅎㄷㅅㅎㄷㅅㅎ ㄹㅊㄱㄹㅊㄱ ㄹㅊㄱㄹㅊㄱㄹㅊㄱㅋㅋ ㄹㅇㄹㅈㄷ ㅈㄱㅊㅇㄹㅇㅋㅋ ㅁㄷㅊㅇㄹㅈㄷ네 ㄱㅅㄱㅅㄱㅅ ㅊㅋㅊㅋㅊㅋ ㅊㅊㅊㅊㅊ ㅎㄷㄷㄷㄷ ㅋㅋㅎㄷㄷ ㅇㅅㄱㅅ ㅇㅅㅁㅅ이네 ㅇㅅㅌㅅㅇㅅㅌㅅ ㅁㅊㄷㅁㅊㅇㅋㅋ 와ㄷㅅㅎ 진짜ㄹㅈㄷ네 아ㅁㅊㅋㅋ ㅠㅠㅈㅂㅈㅂ".split(" "),
  corpus: "ㄱㅆㅅㅌㅊ ㄴㄷㅆ ㄹㅇㅍㅌ ㅍㅅㅌㅊ ㅅㄱㅂ ㅇㅇㅈ ㅈㄹㄴ ㅈㄴ재밌다 ㅈㄴ재밌네ㅋㅋ ㄹㅇ대박이다 ㅅㅂㅋㅋ ㅁㅈㅎㅋㅋ ㅋㅋㅈㄴ ㅈㄴㅋㅋ ㅆㅂㅋㅋ ㅅㄲㅋㅋ ㅈㄹ ㅅㅂ ㅋㅋㅂㅅ ㅂㄷㅂㄷㅂㄷ ㅈㄹㅈㄹㅈㄹ".split(" "),
  live: "ㅁㄸㄷㄹ ㅁㄸㄷㄹㅋㅋ ㅁㄸㄷㄹ이네 ㄲㅂ ㄷㄱㅈ ㅎㅇㅇ ㅋㄱㅋ ㅋㅋㄲㅋㅋ ㅌㅇㅎㅇㅌ 젠지ㅎㅇㅌ 티원ㅍㅇㅌ ㅁㅊㄹㅈㄷ ㄹㅈㄷㅁㅊ ㅈㄴㄴㅇㅅ ㅋㅋㅁㅍ ㅋㅋㄷㄹ ㅇㅈㅇㅈㅇㅈ ㅌㅇㅎㅇㅌㅋㅋ ㅈㄴ하더니 ㅈㄴ쉬운데 ㄲㅂ요".split(" "),
  mixed: "gptㅋㅋ GPTㅋㅋ GitHubㅎㅎ chatgptㅠㅠ".split(" "),
  korean: "안녕 반갑다 강아지 생각하다 학교 하하 만나서 부엌 부엌에서 동녘 새벽녘 들녘 키읔 좋아요 놓다 닿다 많아 그렇다 전혀 맞네 가끔 웃음".split(" "),
  latin: "ef av dg AC AV QT WS RQ GEE dang dangerous dazzling ac qt de ws GTG AWG trace traffic tracking traceroute gee txt text test gcc gdb ssh css csv ftp cd dead deaden deadline tv ac ace wax www xcode XCD TVCD abcd sudo git API HTTP add odd dad egg tunnel funnel gonna pizza jazzman fizzbuzz dogged letter need book sunny bbq bbc ssh npm api gpt mm go chatgpt trench throb airless less size run fun version login python".split(" "),
};
for (const [group, words] of Object.entries(groups)) {
  let preview = 0, commit = 0;
  const failed = [];
  for (const word of words) {
    const s = new TypingSession();
    let shown;
    for (const key of Array.from(word, encode).join("")) shown = s.press(key).text;
    const value = s.press("space", 0).commit;
    if (shown === word) preview++;
    if (value === word + " ") commit++;
    if (shown !== word || value !== word + " ") failed.push([word, shown, value.trim()]);
  }
  console.log(group, { total: words.length, preview, commit });
  if (failed.length) {
    console.log(failed.map(([a, b, c]) => a + "→" + b + (b === c ? "" : "/" + c)).join(" "));
    if (!process.argv[2]) process.exitCode = 1;
  }
}
