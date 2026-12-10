"use strict";

const onset = "r R s e E f a q Q t T d w W c z x v g".split(" ");
const vowel = "k o i O j p u P h hk ho hl y n nj np nl b m ml l".split(" ");
const coda = " r R rt s sw sg e f fr fa fq ft fx fv fg a q qt t T d w c z x v g".split(" ");
const jamo = Object.fromEntries([
  ...Array.from("ㄱㄲㄳㄴㄵㄶㄷㄸㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅃㅄㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", (letter, i) =>
    [letter, "r R rt s sw sg e E f fr fa fq ft fx fv fg a q Q qt t T d w W c z x v g".split(" ")[i]]),
  ...Array.from("ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ", (letter, i) => [letter, vowel[i]]),
]);

function encode(char) {
  const n = char.charCodeAt(0) - 0xac00;
  if (n >= 0 && n < 11172) {
    return onset[Math.floor(n / 588)] + vowel[Math.floor(n / 28) % 21] + coda[n % 28];
  }
  return jamo[char] ?? char;
}

if (typeof module !== "undefined") module.exports = { encode };
