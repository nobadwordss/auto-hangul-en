"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { compose, detect, candidate, nextOverride } = require("./dubeolsik");
const { encode } = require("./tests/replay-keys");
const { TypingSession } = require("./dubeolsik");

function typeInto(session, text) {
  let output = "";
  for (const key of Array.from(text, encode).join("")) {
    const r = session.press(key === " " ? "space" : /^[a-z0-9,./~:(-]$/i.test(key) ? key : "break");
    output += r.commit + (r.handled ? "" : key);
  }
  return output;
}

test("사이즈 판정과 명시적인 티 문맥을 보존", () => {
  for (const text of ["사이즈는 xl", "xl 사이즈로 주세요", "m사이즈를 주문", "평소 xl 입었어요",
    "흰 티 한장", "면 티 사이즈", "xl로 주문했어요", "사이즈는. 티", "사이즈는 하나 둘 티"]) {
    const session = new TypingSession();
    assert.equal(typeInto(session, text) + session.press("break").commit, text);
  }
});

test("숫자와 치수 구분자를 보존하고 옷을 가리키는 티를 구별", () => {
  for (const text of ["2xl", "3xl로", "183/76 xl", "183/76. 티", "사이즈로 티 몇개",
    "레이어드 티 사이즈", "실켓 티 구매", "보통 티 105"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
  const s = new TypingSession();
  assert.equal(typeInto(s, "2xl"), "2");
  assert.equal(s.press("toggle").text, "티");
  assert.equal(s.press("break").commit, "티");
  typeInto(s, "183/76 ");
  assert.equal(s.press("break").handled, false);
  assert.equal(typeInto(s, "티") + s.press("break").commit, "티");
});

test("크기 표기와 선택 동작, 옷 이름과 티가 나는 표현을 구분", () => {
  for (const text of ["사이즈: xl", "105(xl)", "183 / 76 xl", "xl 로 교환", "xl xxl중에",
    "로고 티 사이즈", "얇은 티 입어도", "보통 xl 안 맞아요", "보통 티 잘 안나요", "입으면 티 뽝 남",
    "사이즈는 xl 잘 맞아요", "음악: 티", "사이즈. 티"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
});

test("두 번째 오른쪽 단어를 편집하거나 취소하면 보류한 판정도 갱신", () => {
  const s = new TypingSession();
  assert.equal(typeInto(s, "보통 xl 안 "), "보통 ");
  assert.equal(s.press("backspace").text, "xl 안");
  assert.equal(s.press("space").text, "xl 안 ");
  typeInto(s, "나는");
  assert.equal(s.prefix, "티 안 ");
  assert.equal(s.press("escape").commit, "xl 안 ");
  typeInto(s, "로고 티 잘 ");
  s.reset();
  assert.equal(typeInto(s, "티") + s.press("break").commit, "티");
  typeInto(s, "사이즈는 xl");
  assert.equal(s.press("toggle").text, "티");
  assert.equal(typeInto(s, " 잘 맞아요") + s.press("break").commit, "티 잘 맞아요");
});

test("보류 중 공백 삭제, 수동 교정, 취소와 필드 전환", () => {
  const s = new TypingSession();
  assert.equal(typeInto(s, "xl "), "");
  assert.equal(s.prefix, "티 ");
  assert.equal(s.press("backspace").text, "티");
  assert.equal(s.press("toggle").text, "xl");
  assert.equal(s.press("space").commit, "xl");
  s.reset();
  typeInto(s, "xl 사이즈");
  assert.equal(s.prefix, "xl ");
  assert.equal(s.press("escape").commit, "티 ");
  typeInto(s, "사이즈 xl ");
  s.reset();
  assert.equal(typeInto(s, "티") + s.press("break").commit, "티");
});

test("공백 뒤 Esc는 보류한 조합을 취소하고 다음 Esc는 앱에 전달", () => {
  for (const text of ["xl ", "xl 잘 "]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text), "");
    const result = s.press("escape");
    assert.equal(result.handled, true);
    assert.equal(result.text + result.commit, "");
    assert.equal(s.press("escape").handled, false);
  }
});

test("옷 색상과 겹쳐 입는 문맥에서 티를 보존", () => {
  for (const text of ["흰색 티 구입", "블랙 xl 구매했는데", "기본 블랙 티 사려고", "안에 티 입으면", "어떤 티 입어도", "사이즈는 xl 입으면"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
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

test("짧은 영문 앞뒤의 단서와 측정 항목에 맞는 단위", () => {
  for (const [left, label, right] of [["대박", "bb", ""], ["발", "cg", "도"], ["기획", "pd", "님"],
    ["높이", "cm", "로"], ["무게", "kg", ""], ["사이즈", "xl", ""], ["저장용량", "gb", "까지"]]) {
    const head = Array.from(left, encode).join("");
    const raw = head + label + Array.from(right, encode).join("");
    assert.deepEqual(candidate(raw), { language: "mixed", text: left + label + right, englishStart: head.length, englishKeys: label.length });
    assert.equal(candidate(raw, "en").text, raw);
  }
  assert.equal(candidate("dipstick").text, "dipstick");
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
    assert.equal(detect(keys, compose(keys)), "ko", keys);
  }
  for (const keys of ["Claude", "Code", "Codex", "Grok", "Build", "GOAT", "go", "hello"]) {
    assert.equal(detect(keys, compose(keys)), "en", keys);
  }
  assert.equal(compose("go"), "해");
  assert.equal(detect("gksrmf", compose("gksrmf")), "ko");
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
  for (const word of ["Enter", "USB", "landmark", "CapsLock", "Backspace", "FTIsland", "ShiftCtrl"]) {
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
