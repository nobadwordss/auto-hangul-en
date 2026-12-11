"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { compose, candidate, nextOverride, TypingSession } = require("./dubeolsik");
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

test("공백과 문장 부호로 어절을 나누고 앞뒤 단어는 판정에 쓰지 않음", () => {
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
  const toggled = s.press("toggle");
  assert.equal(toggled.text, "xl");
  assert.equal(toggled.hint, "");
  assert.deepEqual(s.press("space"), { commit: "xl", handled: false, text: "", hint: "", language: undefined, forced: false });
  typeInto(s, "학");
  assert.equal(s.press("backspace").text, "하");
  const cancelled = s.press("escape");
  assert.equal(cancelled.handled, true);
  assert.equal(cancelled.text + cancelled.commit, "");
  typeInto(s, "Codex");
  assert.deepEqual([s.press("boundary")].map(r => [r.commit, r.handled]), [["Codex", true]]);
  for (const key of ["backspace", "toggle", "escape", "boundary", "break"]) assert.equal(s.press(key).handled, false);
});

test("같은 자음 두 번과 흔한 초성체는 채팅 자모, F2로 영문", () => {
  for (const raw of ["dd", "ss", "rr", "tt", "qq", "gg"]) {
    assert.equal(candidate(raw).text, compose(raw));
    assert.equal(candidate(raw, "en").text, raw);
  }
  for (const raw of ["dz", "rt", "wt", "cz", "gd", "fd", "tr", "af"]) {
    assert.equal(candidate(raw).text, compose(raw));
    assert.equal(candidate(raw, "en").text, raw);
  }
  for (const raw of ["re", "dr", "ac", "add", "odd", "mm", "rtx"]) assert.equal(candidate(raw).text, raw);
});

test("영어 철자는 유지하되 접두사에서 끝나면 기존 한글 판정을 확정", () => {
  for (const word of ["claude", "Claude", "world", "work", "hello"]) {
    const session = new TypingSession();
    let prefix = "";
    for (const key of word) {
      prefix += key;
      assert.equal(session.press(key).text, prefix);
    }
    assert.equal(session.press("break").commit, word);
  }
  const s = new TypingSession();
  typeInto(s, "clau");
  assert.equal(s.press("d").hint, "Space 치명 · F2 고정");
  assert.equal(s.press("e").hint, "");
  assert.equal(s.press("backspace").text, "claud");
  assert.equal(s.press("space", 0).commit, "치명 ");
  assert.equal(s.press("toggle", 3, "치명 ").commit, "claud ");
  assert.equal(s.press("break").commit, "");
  typeInto(s, "cl");
  assert.equal(s.press("toggle").text, "cl");
  assert.equal(s.press("break").commit, "cl");
});

test("한글의 다음 초성을 입력할 때 영문으로 돌아가지 않고 철자와 확정 후보를 안내", () => {
  const steps = word => { const s = new TypingSession(); return Array.from(word, key => s.press(key)); };
  const korean = steps("gksrmf");
  assert.deepEqual(korean.map(r => r.text), ["g", "하", "한", "한ㄱ", "한그", "한글"]);
  assert.equal(korean[3].hint, "Space gksr · F2 고정");
  assert.equal(korean[5].hint, "F2 gksrmf");
  assert.equal(steps("dkss")[3].text, "안ㄴ");
  assert.equal(steps("Codexdptj").at(-1).hint, "F2 Codexdptj");
  assert.equal(steps("dd").at(-1).text, "ㅇㅇ");
});

test("공백에서 즉시 확정하고 F2로 확인된 직전 어절과 공백만 교체", () => {
  for (const [keys, words] of [
    ["go", ["go", "해", "go"]],
    ["xl", ["티", "xl", "티"]],
    ["Codexdptj", ["Codex에서", "Codexdptj", compose("Codexdptj"), "Codex에서"]],
    ["dudghkzz", ["영화ㅋㅋ", "dudghkzz", "영화ㅋㅋ"]],
  ]) {
    const s = new TypingSession();
    typeInto(s, keys);
    const prefix = "오늘 🙂 ";
    const space = s.press("space", [...prefix].length);
    assert.equal(space.text, "");
    assert.equal(space.handled, true);
    assert.equal(space.commit, words[0] + " ");
    let document = prefix + space.commit;
    for (const word of words.slice(1)) {
      const r = s.press("toggle", [...document].length, document);
      assert.equal(r.handled, true);
      assert.equal(r.text, "");
      document = document.slice(0, -r.remove) + r.commit;
      assert.equal(document, prefix + word + " ");
    }
  }
});

test("주변 정보가 없거나 글자·커서·포커스가 바뀌면 문서를 건드리지 않음", () => {
  function afterSpace() {
    const s = new TypingSession();
    typeInto(s, "go");
    assert.equal(s.press("space", 0).commit, "go ");
    return s;
  }
  function unchanged(result) {
    assert.equal(result.handled, false);
    assert.equal(result.commit, "");
    assert.equal(result.remove, undefined);
  }
  for (const args of [[], [3, "to "], [4, " go "], [-1, "go "], [3, ""]]) {
    const s = afterSpace();
    unchanged(s.press("toggle", ...args));
    unchanged(s.press("toggle", 3, "go "));
  }
  for (const key of ["break", ",", "space", "backspace", "escape"]) {
    const s = afterSpace();
    unchanged(s.press(key));
    unchanged(s.press("toggle", 3, "go "));
  }
  const s = afterSpace();
  s.reset();
  unchanged(s.press("toggle", 3, "go "));
  assert.equal(typeInto(s, "go "), "go ");
  unchanged(s.press("toggle", 3, "go "));
});

test("같은 키열이면 더 흔한 단어를 선택", () => {
  for (const word of ["work", "works", "did", "girls", "apps", "Friday", "Did", "go", "to", "sudo", "sudo를",
    "핏", "넥", "붙는", "승우", "끝", "얘", "몸", "는", "하고", "cm", "ㅋㅋ", "ㅠㅠ"]) {
    assert.equal(candidate(keysOf(word)).text, word);
  }
});

test("한 음절, 채팅 자모, 영문 약어의 한국어 뒷말과 실제 영단어 구분", () => {
  for (const word of ["끝", "천", "된", "는", "웃겨ㅋㅋ", "영화ㅎㅎ", "ㅠㅠ", "ㅇㅇ", "ㄴㄴ", "mm", "fizz",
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
