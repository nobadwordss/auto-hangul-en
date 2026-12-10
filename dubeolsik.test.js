"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { compose, candidate, nextOverride, TypingSession, loadLearned, learnedText } = require("./dubeolsik");
const { encode } = require("./tests/replay-keys");

const keysOf = text => Array.from(text, encode).join("");

function typeInto(session, text) {
  let output = "";
  for (const key of keysOf(text)) {
    const r = session.press(key === " " ? "space" : key);
    output += r.commit + (r.handled ? "" : key);
  }
  return output;
}

test("공백과 문장 부호는 바로 확정하고 앞뒤 단어는 판정에 쓰지 않음", () => {
  for (const text of ["흰색 티 구입", "사이즈는 티", "보통 티 잘 안나요", "183/76 티", "m사이즈를 주문"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
  const s = new TypingSession();
  assert.equal(typeInto(s, "티 "), "티 ");
  assert.equal(s.press("escape").handled, false);
});

test("F2 교정, 백스페이스, 취소와 공백 없는 확정", () => {
  const s = new TypingSession();
  typeInto(s, "2티");
  assert.equal(s.press("toggle").text, "xl");
  assert.deepEqual(s.press("space"), { commit: "xl", handled: false, text: "", language: undefined, forced: false, learned: true });
  loadLearned("");
  typeInto(s, "학");
  assert.equal(s.press("backspace").text, "하");
  const cancelled = s.press("escape");
  assert.equal(cancelled.handled, true);
  assert.equal(cancelled.text + cancelled.commit, "");
  typeInto(s, "Codex");
  assert.deepEqual([s.press("boundary")].map(r => [r.commit, r.handled]), [["Codex", true]]);
  for (const key of ["backspace", "toggle", "escape", "boundary", "break"]) assert.equal(s.press(key).handled, false);
});

test("같은 키열이면 더 흔한 단어를 선택", () => {
  for (const word of ["work", "works", "did", "girls", "apps", "Friday", "Did", "go", "to", "sudo", "sudo를",
    "핏", "넥", "붙는", "승우", "끝", "얘", "몸", "는", "하고", "cm", "ㅋㅋ", "ㅠㅠ"]) {
    assert.equal(candidate(keysOf(word)).text, word);
  }
});

test("한 음절, 채팅 자모, 영문 약어의 한국어 뒷말과 실제 영단어 구분", () => {
  for (const word of ["끝", "천", "된", "는", "웃겨ㅋㅋ", "영화ㅎㅎ", "ㅠㅠ", "dd", "mm", "fizz",
    "Rock", "얘가", "tv에서", "issue를", "YH무역", "B급영화", "M버스", "FA컵", "G에"]) {
    const raw = Array.from(word, encode).join("");
    assert.equal(candidate(raw).text, word);
    assert.equal(candidate(raw, "en").text, raw);
    assert.equal(candidate(raw, "ko").text, compose(raw));
  }
});

test("측정 항목에 맞는 단위", () => {
  for (const [left, label, right] of [
    ["높이", "cm", "로"], ["무게", "kg", ""], ["사이즈", "xl", ""], ["저장용량", "gb", "까지"]]) {
    const head = Array.from(left, encode).join("");
    const raw = head + label + Array.from(right, encode).join("");
    assert.deepEqual(candidate(raw), { language: "mixed", text: left + label + right, englishStart: head.length, englishKeys: label.length });
    assert.equal(candidate(raw, "en").text, raw);
  }
  assert.equal(candidate("lipstick").text, "lipstick");
});

test("두벌식 조합과 받침의 다음 음절 이동", () => {
  const cases = {
    "": "", gkr: "학", gkrh: "하고", rmflrh: "그리고",
    qhdks: "보안", answp: "문제", dnghl: "우회", dkssudgktpdy: "안녕하세요",
    rkqt: "값", rkqtdl: "값이", rkqtk: "갑사", rkrk: "가가", rkRk: "가까",
    Rnjd: "꿩", dho: "왜", dml: "의", ekfr: "닭", ekfrk: "달가",
    Qk: "빠", Wk: "짜", Ek: "따", Tk: "싸", dO: "얘", dP: "예", hk: "ㅘ"
  };
  for (const [keys, expected] of Object.entries(cases)) assert.equal(compose(keys), expected, keys);
});

test("혼합 문장과 영문 우선 단어", () => {
  for (const keys of ["gkrh", "rmflrh", "qhdks", "answp", "dnghl", "skql"]) {
    assert.equal(candidate(keys).language, "ko", keys);
  }
  for (const keys of ["Claude", "Code", "Codex", "Grok", "Build", "GOAT", "go", "hello"]) {
    assert.equal(candidate(keys).language, "en", keys);
  }
  assert.equal(compose("go"), "해");
  assert.equal(candidate("gksrmf").text, "한글");
});

test("영문 뒤 조사와 복합 조사만 분리", () => {
  for (const [stem, suffix, particle] of [
    ["TV", "dptj", "에서"], ["Codex", "dptjsms", "에서는"],
    ["URL", "dms", "은"], ["api", "fmf", "를"], ["Linux", "rk", "가"],
    ["PDF", "fh", "로"], ["PC", "Rkwl", "까지"],
  ]) {
    assert.deepEqual(candidate(stem + suffix), {
      language: "mixed", text: stem + particle, englishKeys: stem.length
    });
  }
  for (const word of ["landmark", "framework", "Book", "CODE"]) {
    assert.equal(candidate(word).text, word);
  }
  assert.equal(candidate("dksdptj").text, "안에서");
  assert.equal(candidate("soeh").text, "내도");
});

test("혼용 후보는 F2로 원문·전체 한글·자동 판정 순환", () => {
  const keys = "Codexdptj";
  let override = null;
  for (const expected of ["en", "ko", "mixed"]) {
    override = nextOverride(keys, override);
    assert.equal(candidate(keys, override).language, expected);
  }
  assert.equal(candidate(keys, "en").text, keys);
  assert.equal(candidate("go", nextOverride("go", null)).text, "해");
});

test("영문 뒤 명사·접미사·조사를 가장 긴 한국어 구간으로 인식", () => {
  for (const [stem, typed, expected] of [
    ["B", "rmq", "급"], ["b", "rmq", "급"], ["CtrlF", "zlfmf", "키를"], ["B", "rmqdlsk", "급이나"], ["Enter", "zl", "키"],
    ["Enter", "zlfmf", "키를"], ["Tab", "zlfh", "키로"], ["USB", "vhxmdp", "포트에"],
    ["AI", "ahepf", "모델"], ["AI", "qjsdurrlfmf", "번역기를"],
  ]) {
    const raw = stem + typed;
    assert.deepEqual(candidate(raw), { language: "mixed", text: stem + expected, englishKeys: stem.length });
    assert.equal(candidate(raw, "en").text, raw);
    assert.equal(candidate(raw, "ko").text, compose(raw));
  }
  assert.equal(candidate("Enterzlfmf".slice(0, -3)).text, "Enter키");
  for (const word of ["Enter", "USB", "landmark", "CapsLock", "Backspace", "ShiftCtrl"]) {
    assert.equal(candidate(word).text, word);
  }
  assert.equal(candidate("altm").text, "미스");
  assert.equal(candidate("Rnfqjf").text, "꿀벌");
});

test("한글 뒤 라틴 문자의 실제 키 범위와 뒤따르는 한글 복원", () => {
  for (const [prefix, latin, suffix] of [
    ["채널", "A", ""], ["비타민", "C", "도"], ["갤럭시", "S", ""],
    ["쌍둥이", "A", ""], ["모델", "Plus", ""], ["모델", "code", ""],
    ["채널", "A", "에서"], ["채널", "A", "지회"], ["키보드", "USB", "는"],
  ]) {
    const keys = Array.from(prefix, encode).join("");
    const raw = keys + latin + Array.from(suffix, encode).join("");
    assert.deepEqual(candidate(raw), {
      language: "mixed", text: prefix + latin + suffix, englishStart: keys.length, englishKeys: latin.length
    });
    assert.equal(candidate(raw, "en").text, raw);
    assert.equal(candidate(raw, "ko").text, compose(raw));
  }
  for (const word of ["있어요", "아빠", "있을듯ㅋ", "WPA는", "SNS에서", "toJSON", "fiction", "WoW"]) {
    assert.equal(candidate(Array.from(word, encode).join("")).text, word);
  }
});

test("수량·단위 및 짧은 소문자 약어와 뒤따르는 한국어", () => {
  for (const [prefix, label, suffix] of [
    ["몇", "m", ""], ["몇", "m", "이나"], ["몇", "cm", "까지"], ["몇", "mm", "인가요"],
    ["몇", "m", "였다"], ["수십", "km", "당"], ["수백", "kg", "씩"], ["이십오", "kg", ""],
    ["천", "m", "서"], ["만", "t", ""], ["올레", "tv", ""], ["올레", "tv", "에서는"],
    ["어린이", "tv", "채널"], ["가정용", "pc", ""], ["소형", "tv", ""], ["찬성", "vs", "반대"],
  ]) {
    const head = Array.from(prefix, encode).join("");
    const raw = head + label + Array.from(suffix, encode).join("");
    assert.deepEqual(candidate(raw), {
      language: "mixed", text: prefix + label + suffix, englishStart: head.length, englishKeys: label.length
    });
    let mode = null;
    for (const text of [raw, compose(raw), prefix + label + suffix]) {
      mode = nextOverride(raw, mode);
      assert.equal(candidate(raw, mode).text, text);
    }
  }
  for (const word of ["몇", "몇몇", "많은", "많이", "어근", "만세", "수고", "sleuthkit와", "android", "township", "AUC"]) {
    assert.equal(candidate(Array.from(word, encode).join("")).text, word);
  }
});

test("직접 고친 단어를 기억하고 F2로 한글을 고르면 잊음", () => {
  loadLearned("");
  const s = new TypingSession();
  const type = keys => {
    let output = "";
    let learned = false;
    for (const key of keys) {
      const r = s.press(key);
      output += r.commit;
      learned ||= r.learned;
    }
    return [output, learned];
  };
  assert.deepEqual(type([..."dnf", "space"]), ["울", false]);
  assert.deepEqual(type([..."dnf", "toggle", "space"]), ["dnf", true]);
  assert.deepEqual(type([..."dnf", "space"]), ["dnf", false]);
  assert.equal(candidate("dnfdl").text, "울이"); // only the word itself
  assert.deepEqual(type([..."debvozlwl", "space"]), ["debvozlwl", false]);
  assert.deepEqual(type([..."deb", "boundary", ..."vozlwl", "space"]), ["deb패키지", true]);
  assert.deepEqual(type([..."debvozlwl", "space"]), ["deb패키지", false]);
  assert.deepEqual(type([..."debdmfh", "space"]), ["deb으로", false]);
  // Latin then Latin, or Shift+Space then cancel, teaches nothing.
  assert.deepEqual(type([..."npm", "boundary", ..."run", "space"]), ["npmrun", false]);
  assert.deepEqual(type([..."npm", "boundary", "escape", ..."dmfh", "space"]), ["npm으로", false]);
  assert.equal(learnedText().split("\n").filter(line => line && !line.startsWith("#")).join(","), "en dnf,stem deb");
  assert.deepEqual(type([..."dnf", "toggle", "space"]), ["울", true]);
  assert.deepEqual(type([..."debvozlwl", "toggle", "toggle", "space"]), ["ㅇ듀패키지", true]);
  assert.equal(learnedText().includes("\nen ") || learnedText().includes("\nstem "), false);
  loadLearned("en dnf\nstem deb\nen DNF\nstem ../x\n# note\nen " + "a".repeat(31));
  assert.equal(candidate("dnf").text, "dnf");
  assert.equal(candidate("debvozlwl").text, "deb패키지");
  assert.equal(learnedText().split("\n").length, 4);
  loadLearned("");
});
