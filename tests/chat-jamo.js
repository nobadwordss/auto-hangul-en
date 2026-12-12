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
  mixed: "gptㅋㅋ GPTㅋㅋ GitHubㅎㅎ chatgptㅠㅠ".split(" "),
  korean: "안녕 반갑다 강아지 생각하다 학교 하하 만나서 부엌 부엌에서 동녘 새벽녘 들녘 키읔 좋아요 놓다 닿다 많아 그렇다 전혀 맞네 가끔 웃음".split(" "),
  latin: "add odd dad egg tunnel funnel gonna pizza jazzman fizzbuzz dogged letter need book sunny bbq bbc ssh npm api gpt mm go chatgpt trench throb airless less size run fun version login python".split(" "),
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
