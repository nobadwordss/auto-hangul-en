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

// Capital keys here are physical Shift chords. typeInto also covers key
// symbols delivered without Shift, such as those produced by Caps Lock.
const typeShifted = (session, keys) =>
  Array.from(keys, key => session.press(key, -1, "", /[A-Z]/.test(key)));

test("쌍자음 뒤 모음까지 Shift가 눌려 있어도 한글이 이어짐", () => {
  const s = new TypingSession();
  const steps = typeShifted(s, "EKqnsgo");
  assert.deepEqual(steps.map(step => step.text), ["E", "따", "땁", "따부", "따분", "따붆", "따분해"]);
  assert.equal(steps[1].hint, "Space EK · F2 고정");
  assert.equal(s.press("space", 0).commit, "따분해 ");
  assert.equal(s.press("toggle", 4, "따분해 ").commit, "EKqnsgo ");
  assert.equal(s.press("toggle", 8, "EKqnsgo ").commit, "따분해 ");
  for (const [keys, text] of [
    ["QKffl", "빨리"], ["WKwkdaus", "짜장면"], ["TKf", "쌀"],
    ["RHfl", "꼬리"], ["RNa", "꿈"], ["ELrk", "띠가"], ["RKwl", "까지"],
    ["dkQK", "아빠"], ["rkRMa", "가끔"], ["dlTDjdy", "있어요"], ["qhRDma", "볶음"],
    ["EOfh", "때로"], ["EPdj", "떼어"], ["djRO", "어깨"], ["gkaRP", "함께"],
    ["dP", "예"], ["dO", "얘"], ["dPQJdy", "예뻐요"],
  ]) {
    typeShifted(s, keys);
    assert.equal(s.press("break").commit, text, keys);
  }
});

test("Shift 모음 미리보기, 대문자 확정, F2와 백스페이스", () => {
  const s = new TypingSession();
  for (const [pair, expected] of [["EK", "따"], ["EP", "떼"], ["EL", "띠"], ["EH", "또"], ["EN", "뚜"]]) {
    assert.equal(typeShifted(s, pair).at(-1).text, expected);
    assert.equal(s.press("space", 0).commit, pair + " ");
    assert.equal(s.press("toggle", 3, pair + " ").commit, expected + " ");
    typeShifted(s, pair);
    assert.equal(s.press("toggle").text, expected);
    assert.equal(s.press("break").commit, expected);
  }
  assert.equal(typeShifted(s, "RNd").at(-1).text, "꿍");
  assert.equal(s.press("toggle").text, "꿍");
  assert.equal(s.press("break").commit, "꿍");
  typeShifted(s, "EKq");
  assert.equal(s.press("backspace").text, "따");
  assert.equal(s.press("backspace").text, "E");
  assert.equal(s.press("k").text, "따");
  s.reset();
  assert.equal(s.press("E").text, "E");
  assert.equal(s.press("K").text, "EK");
  assert.equal(s.press("break").commit, "EK");
  for (const word of ["EKS", "RHEL", "EP", "EU에서", "EBS에서", "아프리카TV", "국가RD", "USB", "TV"]) {
    typeShifted(s, keysOf(word));
    assert.equal(s.press("break").commit, word);
  }
});

test("공백과 문장 부호로 어절을 나누고 크기 표기와 티는 기존 판정 유지", () => {
  for (const text of ["흰색 티 구입", "사이즈는 티", "보통 티 잘 안나요", "183/76 티", "m사이즈를 주문"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
  const s = new TypingSession();
  assert.equal(typeInto(s, "티 "), "티 ");
  assert.equal(s.press("escape").handled, false);
});

test("현재 입력란의 이전 어절만으로 모호한 한글, 채팅과 영문을 선택", () => {
  for (const [input, expected] of [
    ["이건 so 거야", "이건 내 거야"], ["오늘은 그만 go", "오늘은 그만 해"],
    ["안녕 z", "안녕 ㅋ"], ["안녕 b", "안녕 ㅠ"], ["This is al", "This is al"],
    ["This is so", "This is so"], ["go so al", "go so al"],
    ["한글 go", "한글 go"], ["내", "so"], ["미", "미"],
  ]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, input) + s.press("break").commit, expected);
  }
  const s = new TypingSession();
  typeInto(s, "우리 같이 go");
  assert.equal(s.press("backspace").text, "g");
  assert.equal(s.press("o").hint, "Space 해 · F2 고정");
  assert.equal(s.press("toggle").text, "go");
  assert.equal(s.press("break").commit, "go");
});

test("숫자·단위·영문 약어와 기술 용어를 보호하고 구분 기호에서 문맥 초기화", () => {
  for (const text of [
    "길이는 mm 단위", "옵션 b 선택", "비타민 b 섭취", "오늘은 go 언어를 배워요",
    "여기서 so 대신 therefore", "지금은 vi 사용 중", "설명은 영어로 go home",
    "32gb 32 gb 24fps 8cc 5th 1st 2nd 3rd", "2025년 3월 7일", "이건. so",
  ]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
  for (const key of ["break", "escape", "backspace", "boundary", "reset"]) {
    const s = new TypingSession();
    typeInto(s, "이건 ");
    if (key === "reset") s.reset();
    else s.press(key);
    assert.equal(typeInto(s, "so "), "so ");
  }
});

test("공백 직후 F2가 문맥 후보를 전환하고 다음 어절에는 교정 결과만 반영", () => {
  const s = new TypingSession();
  typeInto(s, "이건 so");
  assert.equal(s.press("space", 3).commit, "내 ");
  const en = s.press("toggle", 5, "이건 내 ");
  assert.equal(en.remove, 2);
  assert.equal(en.commit, "so ");
  assert.equal(s.press("toggle", 6, "이건 so ").commit, "내 ");
  assert.equal(s.press("toggle", 5, "이건 내 ").commit, "so ");
  assert.equal(typeInto(s, "go "), "go ");
  typeInto(s, "영어 공부 시작 오늘 다시 같이 그만 ");
  assert.equal(s.history.length, 5);
  assert.equal(typeInto(s, "go "), "해 ");
  s.reset();
  assert.equal(typeInto(s, "go "), "go ");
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

test("소문자 zi만 캬로 확정하고, 입력 중에는 zip의 철자를 유지", () => {
  const s = new TypingSession();
  assert.equal(s.press("z").text, "z");
  const zi = s.press("i");
  assert.equal(zi.text, "zi");
  assert.equal(zi.hint, "Space 캬 · F2 고정");
  assert.equal(s.press("p").text, "zip");
  assert.equal(s.press("backspace").hint, zi.hint);
  assert.equal(s.press("toggle").text, "zi");
  assert.equal(s.press("break").commit, "zi");
  assert.equal(typeInto(s, "zi! zi vi Zi ZI zip zinc vim video zizz "), "캬! 캬 vi Zi ZI zip zinc vim video 캬ㅋㅋ ");
});

test("반복 자모 뒤의 초성부터 한글을 유지하고 받침을 빌리지 않음", () => {
  for (const word of ["ㅋㅋ안녕", "아ㅋㅋ맞네", "진짜ㅋㅋ웃겨", "ㅠㅠ맞아", "ㅜㅜ힘내", "오ㅎㅎ그래",
    "ㅎㅎ하하", "좋아ㅎㅎ하하", "ㅋㅋㅋ오늘은ㅎㅎ뭐해", "아ㅋㅋ왜", "너무ㅋㅋㅋ좋다"]) {
    const s = new TypingSession();
    const raw = keysOf(word);
    const start = raw.search(/zz|gg|bb|nn/) + 1;
    for (const [i, key] of [...raw].entries()) {
      const r = s.press(key);
      if (i >= start) assert.equal(r.language, "ko", word + " at " + r.text);
    }
    assert.equal(s.press("toggle").text, raw);
    assert.equal(s.press("toggle").text, word);
    assert.equal(s.press("break").commit, word);
  }
  const s = new TypingSession();
  typeInto(s, "아ㅋㅋ");
  assert.equal(s.press("a").text, "아ㅋㅋㅁ");
  assert.equal(s.press("k").text, "아ㅋㅋ마");
  assert.equal(s.press("backspace").text, "아ㅋㅋㅁ");
  assert.equal(s.press("backspace").text, "아ㅋㅋ");
});

test("영단어 안의 반복 철자와 약어 뒤 조사는 채팅 표현으로 바꾸지 않음", () => {
  for (const word of ["tunnel", "tunneler", "funnel", "gonna", "eggplant", "pizza", "jazzman",
    "fizzbuzz", "bbc", "bbq", "bb에서", "BB크림"]) {
    assert.equal(candidate(keysOf(word)).text, word);
  }
});

test("영어 철자는 유지하되 접두사에서 끝나면 기존 한글 판정을 확정", () => {
  for (const word of ["claude", "Claude", "world", "work", "hello", "github", "GitHub", "chrome",
    "Chrome", "visual", "virtual", "visit", "vision", "virus", "dogged"]) {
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

test("표시만 영문으로 유지한 접두사에서 공백과 F2의 결과를 구분", () => {
  for (const raw of ["ch", "chr", "gith", "visu"]) {
    const s = new TypingSession();
    typeInto(s, raw);
    assert.equal(s.press("space", 0).commit, compose(raw) + " ");
    typeInto(s, raw);
    assert.equal(s.press("toggle").text, raw);
    assert.equal(s.press("break").commit, raw);
  }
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
    ["zi", ["캬", "zi", "캬"]],
    ["Codexdptj", ["Codex에서", "Codexdptj", compose("Codexdptj"), "Codex에서"]],
    ["dudghkzz", ["영화ㅋㅋ", "dudghkzz", "영화ㅋㅋ"]],
    ["dkzzakwsp", ["아ㅋㅋ맞네", "dkzzakwsp", "아ㅋㅋ맞네"]],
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

test("짧은 기술 용어의 대소문자, 한글 조사와 명사, 인접한 숫자", () => {
  for (const word of ["gpt", "GPT", "Gpt", "ChatGPT", "gpt는", "gpt가", "gpt로", "gpt를", "gpt에서",
    "gpt한테서", "gpt랑도", "gpt입니다", "gpt모델에서", "gpt버전을", "api가", "ai도", "mcp는",
    "gitlab으로", "GitLab에서", "OpenAI의", "llm으로", "cli를", "rpc", "smtp", "flatpak"]) {
    const session = new TypingSession();
    const steps = typeShifted(session, keysOf(word));
    assert.equal(steps.at(-1).text, word, word);
    assert.equal(session.press("space").commit, word, word);
  }
  for (const text of ["오늘 gpt 사용", "gpt-4o", "gpt5", "gpt가 맞아요", "git rm", "sudo dnf", "sudo cp"]) {
    assert.equal(typeInto(new TypingSession(), text + " "), text + " ");
  }
});

test("gpt와 헷을 F2로 교정하고 한국어가 이어지면 다시 판별", () => {
  const s = new TypingSession();
  typeInto(s, "gpt");
  assert.equal(s.press("toggle").text, "헷");
  assert.equal(s.press("toggle").text, "gpt");
  s.reset();
  typeInto(s, "gpt");
  assert.equal(s.press("space", 0).commit, "gpt ");
  const previous = s.press("toggle", 4, "gpt ");
  assert.equal(previous.remove, 4);
  assert.equal(previous.commit, "헷 ");
  for (const word of ["헷갈려", "헷갈린다", "헷갈립니다", "헷갈렸어요", "헤매다", "그", "이", "유", "신", "울"]) {
    assert.equal(typeInto(new TypingSession(), word + " "), word + " ");
  }
  assert.equal(typeInto(new TypingSession(), "sudo. 그 "), "sudo. 그 ");
});

test("한 어절 안의 여러 영문 구간과 한글 연결부를 함께 판정", () => {
  for (const word of [
    "한글gpt도", "한글gpt버전", "gpt사용법", "gpt가헷갈려요", "ai기반서비스",
    "새API키와SDK설정", "한글과English혼용", "서울KTX역", "Qt기반GTK앱",
    "gpt와claude를", "한글gpt와ai를", "한글chatgpt와openai를", "영어test와code를",
    "GitHub에서PR을", "macOS에서iOS로", "API와SDK", "한글SDK와API및CLI를",
  ]) {
    const session = new TypingSession();
    const keys = keysOf(word);
    assert.equal(candidate(keys).text, word);
    assert.equal(typeShifted(session, keys).at(-1).text, word);
    assert.equal(session.press("space", 0).commit, word + " ");
  }
  const keys = keysOf("한글SDK와API및CLI를");
  const spans = candidate(keys).englishSpans;
  assert.deepEqual(spans.map(({ start, length }) => keys.slice(start, start + length)), ["SDK", "API", "CLI"]);
  const s = new TypingSession();
  typeInto(s, keys);
  assert.equal(s.press("toggle").text, keys);
  assert.equal(s.press("toggle").text, compose(keys));
  assert.equal(s.press("toggle").text, "한글SDK와API및CLI를");
});

test("혼용 판정이 받침, 쌍자음, 영문 식별자를 침범하지 않음", () => {
  for (const word of ["생산비", "공공단체", "싸안아", "글쎄", "헷갈립니다", "헷갈려요",
    "toJSON", "GitHub", "OpenAI", "GitLab", "clientele", "cosmos", "downtime", "chrome"]) {
    assert.equal(candidate(keysOf(word)).text, word);
  }
});

test("Shift+F2는 조합 중에만 다른 한영 경계를 순환하고 원래 후보로 복귀", () => {
  const s = new TypingSession();
  const keys = keysOf("한글abc를");
  const cycle = () => s.press("toggle", -1, "", true);
  const original = typeShifted(s, keys).at(-1).text;
  const first = cycle();
  assert.equal(first.text, "한글abc를");
  assert.equal(first.forced, true);
  assert.match(first.hint, /Shift\+F2/);
  const seen = new Set([first.text]);
  for (let i = 0; i < 5; i++) {
    const next = cycle();
    if (!next.forced) break;
    assert.ok(!seen.has(next.text));
    seen.add(next.text);
  }
  assert.equal(s.currentWord().text, original);
  cycle();
  assert.equal(s.press("toggle").text, keys);
  assert.equal(cycle().text, first.text);
  const space = s.press("space", 0);
  assert.equal(space.commit + (space.handled ? "" : " "), "한글abc를 ");
  assert.equal(s.previousLength, 0);
  assert.equal(s.press("break").commit, "");
  typeInto(s, "go");
  assert.equal(s.press("space", 0).commit, "go ");
  const idle = s.press("toggle", 3, "go ", true);
  assert.equal(idle.handled, false);
  assert.equal(idle.commit, "");
  assert.equal(idle.remove, undefined);
});

test("민감 입력 전환 시 조합과 교정 기록은 해당 입력란에서만 초기화된다", () => {
  const other = new TypingSession();
  typeInto(other, "한글");
  for (const mode of ["space", "toggle", "boundary"]) {
    const s = new TypingSession();
    typeInto(s, "go");
    assert.equal(s.press("space", 0).commit, "go ");
    assert.equal(s.previousLength, 3);
    if (mode !== "space") {
      typeInto(s, "rkz");
      assert.ok(s.press("toggle", -1, "", mode === "boundary").forced);
    }
    s.reset();
    assert.deepEqual(s, new TypingSession());
    const retry = s.press("toggle", 3, "go ");
    assert.equal(retry.handled, false);
    assert.equal(retry.remove, undefined);
    assert.equal(retry.commit, "");
    assert.equal(s.press("break").commit, "");
  }
  assert.equal(other.press("break").commit, "한글");
});

test("경계 선택 후 확정, 추가 입력, 삭제와 취소", () => {
  for (const key of ["boundary", "break", "escape", "backspace", "s"]) {
    const s = new TypingSession();
    const keys = keysOf("한글abc를");
    typeInto(s, keys);
    s.press("toggle", -1, "", true);
    const result = s.press(key);
    assert.equal(result.forced, false);
    if (key === "backspace" || key === "s") {
      const fresh = new TypingSession();
      const edited = key === "s" ? keys + key : keys.slice(0, -1);
      assert.equal(result.text, typeShifted(fresh, edited).at(-1).text);
    } else {
      assert.equal(result.commit, key === "escape" ? "" : "한글abc를");
      assert.equal(s.press("break").commit, "");
    }
  }
  const short = new TypingSession();
  typeInto(short, "go");
  assert.equal(short.press("toggle").text, "해");
  assert.equal(short.press("toggle", -1, "", true).text, "해");
  const long = new TypingSession();
  const keys = "API".repeat(32);
  typeInto(long, keys);
  assert.equal(long.press("toggle", -1, "", true).forced, false);
  assert.equal(long.press("break").commit, keys);
});

test("첫 자모부터 조합 중인 글자와 확정할 글자를 구분", () => {
  for (const [word, steps] of [
    ["ㅇㅇ맞아", ["d", "ㅇㅇ", "ㅇㅇㅁ", "ㅇㅇ마", "ㅇㅇ맞", "ㅇㅇ맞ㅇ", "ㅇㅇ맞아"]],
    ["아ㅋㅋㅠㅠ", ["d", "아", "아ㅋ", "아ㅋㅋ", "아ㅋㅋㅠ", "아ㅋㅋㅠㅠ"]],
    ["응ㅇㅇ", ["d", "으", "응", "응ㅇ", "응ㅇㅇ"]],
    ["ㄱㄱ하자", ["r", "ㄱㄱ", "ㄱㄱㅎ", "ㄱㄱ하", "ㄱㄱ핮", "ㄱㄱ하자"]],
  ]) {
    const s = new TypingSession();
    const keys = keysOf(word);
    assert.deepEqual(typeShifted(s, keys).map(x => x.text), steps);
    assert.equal(s.press("backspace").text, steps.at(-2));
    assert.equal(s.press(keys.at(-1)).text, word);
    assert.equal(s.press("space", 0).commit, word + " ");
    assert.equal(s.press("break").commit, "");
  }
});

test("채팅 자모와 받침은 Shift+F2로 양방향 교정하고, F2는 영문 전환을 유지", () => {
  for (const [automatic, alternative] of [
    ["아ㅋ", "앜"], ["미안ㅠ", "미아뉴"], ["ㅠㅅㅠ", "ㅠ슈"],
  ]) {
    const s = new TypingSession();
    const keys = keysOf(automatic);
    assert.equal(typeShifted(s, keys).at(-1).text, automatic);
    const selected = s.press("toggle", -1, "", true);
    assert.equal(selected.text, alternative);
    assert.equal(selected.forced, true);
    assert.equal(s.press("break").commit, alternative);
    typeInto(s, keys);
    assert.equal(s.press("toggle").text, keys);
    assert.equal(s.press("toggle").text, automatic);
    assert.equal(s.press("space", 0).commit, automatic + " ");
    assert.equal(s.press("toggle", automatic.length + 1, automatic + " ").commit, keys + " ");
  }
});

test("숫자 뒤 영문 단위에 한글 조사를 바로 붙인다", () => {
  for (const text of ["1kg과 1kg을 들었다", "250mL를", "5mg씩", "10cm로", "2.5 kg에서",
    "30ml와", "1KG은", "60fps까지", "100mg을", "1kgraph"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
  const s = new TypingSession();
  s.press("1");
  assert.deepEqual(typeShifted(s, "kgrhk").map(step => step.text), ["k", "kg", "kgㄱ", "kg고", "kg과"]);
  assert.equal(s.press("toggle").text, "kgrhk");
  assert.equal(s.press("toggle").text, compose("kgrhk"));
  assert.equal(s.press("toggle").text, "kg과");
  assert.equal(s.press("space", 1).commit, "kg과 ");
  s.press("5");
  assert.equal(typeShifted(s, "mLfmf").at(-1).text, "mL를");
  assert.equal(s.press("break").commit, "mL를");
});

test("한 글자 단위, 전기·전자 단위와 기호 뒤에도 조사를 구분한다", () => {
  for (const unit of "g m L l t s h W V A °C °F kW kWh Wh MHz GHz μm μg µg m² m³ kHz mA mAh mV kV".split(" ")) {
    for (const suffix of ["에", "도", "씩", "는", "을", "과", "로", "짜리", "까지"]) {
      const text = "2.5 " + unit + suffix;
      const s = new TypingSession();
      assert.equal(typeInto(s, text) + s.press("break").commit, text);
    }
  }
  for (const text of ["1조", "2조를", "1시간", "30초", "1st", "1m는", "1ms는", "3GHz로", "1L씩"]) {
    const s = new TypingSession();
    const steps = typeShifted(s, keysOf(text));
    if (/[A-Za-z]/.test(text)) assert.equal(steps.at(-1).text, text.replace(/^\d+/, ""));
    assert.equal(s.press("break").commit, text.replace(/^\d+/, ""));
  }
});

test("숫자 없는 단위 표기와 조사, 같은 키를 쓰는 한글을 구분한다", () => {
  for (const text of [
    "단위는 MHz와 GHz", "킬로그램은 kg으로", "mg을 kg으로", "길이는 cm로", "mL와 dL를",
    "kWh까지", "mg/dL로", "mmHg를", "pH가", "dB로", "dBm으로", "kPa를", "THz와 kHz",
    "이 이야기는 유로와 조를 쓴다", "쪼개서", "유와 이", "USA", "GBs",
  ]) assert.equal(replayPreedit(text), text);
  for (const [symbol, korean] of [["dB", "유"], ["dL", "이"]]) {
    const s = new TypingSession();
    assert.equal(typeShifted(s, symbol).at(-1).text, symbol);
    assert.equal(s.press("toggle").text, korean);
    assert.equal(s.press("toggle").text, symbol);
  }
});

test("한글 다음의 감정 표현과 영문 약어, 단위, 기술 용어 구분", () => {
  for (const text of ["안녕 ㅠㅜ", "안녕 ㅜㅠ", "안녕 ㅋㅎ", "안녕 ㅎㅋ", "32 mm", "이십오kg",
    "ss에서", "dd에서", "gptㅋㅋ", "GitHubㅎㅎ", "chatgptㅠㅠ", "부엌에서", "들녘에"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
  for (const raw of ["nb", "bn", "gz", "trench", "trendy", "throb", "run", "airless", "size", "ssh", "ssd"]) {
    assert.equal(candidate(raw).text, raw);
  }
});

// Exercise the same pass-through punctuation and physical Shift chords as
// native engines. Compare the entire document, including committed spaces.
function replayPreedit(text, checkEdits = false) {
  const session = new TypingSession();
  const steps = [];
  let output = "";
  const press = key => session.pressPreedit(key === " " ? "space" : key, key === " " ? output.length : -1,
    "", /^[A-Z]$/.test(key));
  for (const key of keysOf(text)) {
    const r = press(key);
    assert.ok(!r.remove);
    output += r.commit + (r.handled ? "" : key);
    if (checkEdits) {
      if (session.raw) steps.push({ key, text: r.text, hint: r.hint });
      else steps.length = 0;
    }
  }
  if (checkEdits) {
    assert.equal(output + steps.at(-1).text, text);
    assert.equal(output + session.currentWord().text, text);
    // Keep the first letter of the active run so the preceding quantity
    // and any committed symbols stay outside the edit.
    function checkStep(result, expected) {
      assert.equal(result.text, expected.text, text);
      assert.equal(result.hint, expected.hint, text);
      assert.ok(!result.commit && !result.remove && result.handled, text);
    }
    for (let i = steps.length - 1; i > 0; i--) checkStep(press("backspace"), steps[i - 1]);
    for (const step of steps.slice(1)) checkStep(press(step.key), step);
    if (session.currentWord().language === "mixed") {
      const raw = session.raw;
      assert.equal(press("toggle").text, raw, text);
      press("toggle");
      assert.equal(output + press("toggle").text, text);
    }
  }
  return output + session.pressPreedit("break").commit;
}

// The IME should preserve the user's choice even if another particle
// would be more idiomatic for a particular name or pronunciation.
test("영문 이름, 약어, 숫자로 끝나는 이름에 사용자가 입력한 조사를 그대로 붙인다", () => {
  const names = (
    "Google Chrome Firefox Windows macOS Safari Opera Edge Internet Explorer YouTube Facebook " +
    "Instagram KakaoTalk NAVER Daum Tistory Android iOS iPadOS Linux Debian Fedora Ubuntu GNOME KDE " +
    "LibreOffice Microsoft Office Excel PowerPoint Word Hangul Notepad Illustrator Inkscape TypeScript " +
    "JavaScript PowerShell VisualStudio IntelliJ Slack Discord Zoom Teams GitHub GitLab OpenAI ChatGPT " +
    "Gemini Claude Anthropic Apple Samsung LG Python Rust Go Swift GIMP GTK GNOMEBuilder Qt QuickJS " +
    "GJS Wayland XWayland Xorg KWin Sway Kime IBus Fcitx Fcitx5 Spotify Netflix Docker Redis MongoDB " +
    "Kubernetes SQLite PostgreSQL MySQL WebSocket Supabase Cloudflare AWS Amazon Calendar Gmail Drive " +
    "OneDrive Dropbox VSCode Adobe Photoshop LinuxMint JetBrains Keynote TextEdit"
  ).split(" ");
  const endings = "를 을 에서 로 으로 만 과 와 에 도 부터 까지 은 는 이 가 처럼 의 라고 입니다".split(" ");
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    assert.equal(replayPreedit(name), name);
    for (const ending of endings) assert.equal(replayPreedit(name + ending, true), name + ending);
  }
});

test("단위와 뒤따르는 수량 표현을 모두 보존하고 숫자·기호를 한 번만 입력", () => {
  const units = (
    "g kg mg ng μg µg ug mcg L l mL ml dL μL t s h W V A J N K °C °F kW kWh Wh MHz GHz kHz mA mAh mV kV " +
    "m mm cm km nm um μm m² m³ mg/dL mg/dl g/L kg/m³ km/h m/s m/s² ms ns μs us KB MB GB TB KiB MiB GiB TiB " +
    "MB/s Mbps Gbps kbps bps fps RPM dB dBm Pa kPa mmHg cc kcal yd ft oz lb lbs " +
    "in mi ha pg GAL ps fs sec min hr hrs kmh kph mph THz PB PiB bit byte bytes kbit Tbps px pt dpi ppi " +
    "MW GW MWh GWh kVA Vdc cal kJ kN kgf hPa MPa mbar bar psi atm cmHg ppm ppb mol mmol umol nmol " +
    "mEq lux lm B Ah Wp kWp dBA dBi IU CFU pH mmol/L kcal/kg mg/kg km/L km/s bit/s μmol μA μV μW"
  ).split(" ");
  const endings = (
    "과 와 을 를 이 가 은 는 의 에 도 만 로 에서 으로 에는 에도 으로는 에서는 으로부터 부터 까지 씩 당 쯤 가량 " +
    "짜리 정도 이하 이상 미만 초과 안팎 짜리를 가량씩 정도면 대의 이상을 단위로 씩이나 당으로 씩만 당은 용으로 정도는 안팎으로 " +
    "뿐 뿐이다 일 남짓 정도였어요 정도밖에 이내 내외 전후 미만인 이상인 짜리였어요 마다 조차 보다도 까지도 에서부터"
  ).split(" ");
  assert.equal(new Set(units).size, units.length);
  assert.equal(new Set(endings).size, endings.length);
  for (const quantity of ["1", "2.5 "]) {
    for (const unit of units) {
      for (const ending of endings) {
        const text = quantity + unit + ending;
        assert.equal(replayPreedit(text, true), text);
      }
    }
  }
  for (const text of [
    "1kg과 1kg을 들었다.", "1kg을들었다", "10kg씩먹었다", "3d영화", "2.5 kg정도면", "200mg/dL에서 100mg/dL로",
    "3월 1일에 1시간 30분", "1조를", "1이", "1승 1무 2패", "3주간 1개월씩", "2층 3호", "1분에 10번씩",
    "길이는 mm 단위", "전력 W", "1st 2nd 3rd 4th", "1kgraph", "5GHz까지 3.5mm로",
    "5kg일 때", "1유로와 2유로를 60dB로", "1g미만", "2gal씩", "1휴일 1유용한 1휴대전화",
    "1모 2조 3시 4월 5분 6시간 7세 8위 9호", "2.5kg정도였는데요", "10μmol/L에",
  ]) assert.equal(replayPreedit(text), text);
});

test("게임 방송 초성은 소문자 전체가 일치할 때만 변환하고 F2로 영문 복원", () => {
  for (const [keys, expected] of Object.entries({
    aecd: "ㅁㄷㅊㅇ", xcd: "ㅌㅊㅇ", decd: "ㅇㄷㅊㅇ", tvcd: "ㅅㅍㅊㅇ", wrcd: "ㅈㄱㅊㅇ",
  })) {
    const s = new TypingSession();
    assert.equal(typeShifted(s, keys).at(-1).text, expected);
    assert.equal(s.press("toggle").text, keys);
    assert.equal(s.press("toggle").text, expected);
    s.press("backspace");
    assert.equal(s.press("d").text, expected);
    const space = s.press("space", 0);
    assert.equal(space.commit + (space.handled ? "" : " "), expected + " ");
  }
  for (const text of ["ㅁㄷㅊㅇ ㅌㅊㅇ ㅇㄷㅊㅇ ㅅㅍㅊㅇ ㅈㄱㅊㅇ", "ㅈㄱㅊㅇㅋㅋ", "ㅁㄷㅊㅇ임",
    "ㅇㄷㅊㅇ이네", "ㅅㅍㅊㅇ는", "ㅋㅋㅌㅊㅇ", "XCD TVCD cd abcd xcode"]) {
    assert.equal(replayPreedit(text), text);
  }
});

test("방송 초성의 변하는 자리와 이어 쓰기를 보존하고 F2로 복원", () => {
  for (const onset of "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ") {
    const text = "ㅇㅅ" + onset + "ㅅ";
    assert.equal(replayPreedit(text, true), text);
  }
  for (const text of ["ㄷㅅㅎㅋㅋ", "ㄹㅇㄹㅈㄷ", "ㅈㅂㅈㅂㅈㅂ", "ㅁㅊㄷㅁㅊㅇ", "ㅇㄴㄷ였나"]) {
    const s = new TypingSession();
    const keys = keysOf(text);
    assert.equal(typeShifted(s, keys).at(-1).text, text);
    assert.equal(s.press("toggle").text, keys);
    assert.equal(s.press("toggle").text, text);
  }
});

test("숫자 뒤 mm같다는 단위를 유지하고 숫자가 없으면 ㅡㅡ같다 유지", () => {
  const s = new TypingSession();
  const steps = typeShifted(s, keysOf("1mm같다"));
  assert.deepEqual(steps.slice(2).map(r => r.text), ["mm", "mmㄱ", "mm가", "mm같", "mm같ㄷ", "mm같다"]);
  assert.equal(s.press("toggle").text, "mmrkxek");
  assert.equal(s.press("toggle").text, "ㅡㅡ같다");
  assert.equal(s.press("toggle").text, "mm같다");
  for (const text of ["1mm같다", "1mm같은", "10cm같아요", "2.5 kg같네요", "1mm같습니다", "1mm같다ㅋㅋ"]) {
    assert.equal(replayPreedit(text, true), text);
  }
  assert.equal(replayPreedit("1mm같다. 1mm같다."), "1mm같다. 1mm같다.");
  assert.equal(replayPreedit("ㅡㅡ같다"), "ㅡㅡ같다");
});

test("단위에 이어서 서술어를 입력하거나 지울 때 조합 중인 한글 유지", () => {
  const session = new TypingSession();
  const steps = typeShifted(session, keysOf("1kg을들었다"));
  assert.deepEqual(steps.slice(6).map(r => r.text), [
    "kg을ㄷ", "kg을드", "kg을들", "kg을들ㅇ", "kg을들어", "kg을들었", "kg을들었ㄷ", "kg을들었다",
  ]);
  for (const step of steps.slice(3, -1).reverse()) assert.equal(session.press("backspace").text, step.text);
});

test("단위가 겹치면 Shift+F2로 다른 경계도 선택 가능", () => {
  for (const [normal, other] of [["1g미만", "1gal만"], ["1유로", "1db로"]]) {
    const s = new TypingSession();
    assert.equal(keysOf(normal), keysOf(other));
    const steps = typeShifted(s, keysOf(normal));
    assert.equal(steps.at(-1).text, normal.slice(1));
    assert.equal(s.press("toggle", -1, "", true).text, other.slice(1));
    assert.equal(s.press("break").commit, other.slice(1));
  }
});

test("대문자 사이의 한글과 Shift로 입력한 ㅖ, ㅆ을 구별", () => {
  for (const text of [
    "신세계IC", "세계PC", "예PC", "카카오톡PC버전", "강원영동MBC", "맥OS에서", "서울PPT로", "문서PDF를",
    "A씨와B씨가", "A와B는", "앱A와앱B를", "컨트롤C컨트롤V", "X축Y축", "A와T를",
    "TV에서봤는데", "CD샀던", "같았습니다", "여의도cgv에서", "지금ocn에서", "크리스틴을", "토사구팽은",
    "Nick님이", "Sarah님", "Mary가", "night을", "e편한세상", "x파일", "Network", "Framework", "Denmark",
  ]) assert.equal(replayPreedit(text), text);
  const raw = keysOf("A씨와B씨가");
  assert.deepEqual(candidate(raw).englishSpans.map(s => raw.slice(s.start, s.start + s.length)), ["A", "B"]);
});

test("URL과 확장자 뒤 조사, 마침표 뒤의 한국어 문장, 감정 표현", () => {
  for (const text of [
    "https://en.example.com/ko", "https://example.com/한글", "hello@en.example.co.kr", "https://example.com에서",
    "테스트.sh를", "기록.md로", "보고서.xlsx를", "file.xls", "lib.so 파일", "한글.두 사람", "그래.내용이 좋아",
    "좋아.내가", "안녕.. ㅋ", "고마워 ㅠ_ㅠ", "어제도 ㅡ.ㅡ", "고마워^^ㅋ", "파일.sh 다음은 노래",
  ]) assert.equal(replayPreedit(text), text);
});

test("조합 미리보기가 영문 확정과 다를 때도 자모 경계 선택", () => {
  const s = new TypingSession();
  const steps = typeShifted(s, "rkz");
  assert.equal(steps.at(-1).text, "갘");
  assert.equal(s.press("toggle", -1, "", true).text, "가ㅋ");
  assert.equal(s.press("boundary").commit, "가ㅋ");
  assert.equal(s.press("break").commit, "");
});

test("reconsider one verified, adjacent word without touching other text", () => {
  function replay(text, enabled = true) {
    const session = new TypingSession();
    let output = "😀 ";
    for (const key of keysOf(text + " ")) {
      const r = session.press(key === " " ? "space" : key, enabled ? [...output].length : -1, enabled ? output : "");
      output = (r.remove ? output.slice(0, -r.remove) : output) + r.commit + (r.handled ? "" : key);
    }
    return output.slice(3).trimEnd();
  }
  for (const text of ["내 폰 문제가 좀 있어", "내 폰 새 거야", "내 친구 걍 와", "gh repo list al",
    "새 branch를 만들었어", "내 github에서 무엇을 해야 할까",
    "코드 리뷰 끝나면 merge 해 주세요", "sns 계정", "so far", "to be", "go home", "auto-hangul-en on",
    "rm -rf b", "cp -r a b", "du -sh x", "sh -c x", "dd --help", "dnf -y",
    "그 사람", "그 - 사람", "그 -안녕", "그 -면", "어미 -네"]) {
    assert.equal(replay(text), text);
  }
  assert.equal(replay("내 폰", false), "so 폰");
  for (const [pos, before] of [[3, "xx "], [4, " so "], [-1, ""]]) {
    const s = new TypingSession();
    typeInto(s, "so");
    s.press("space", 0);
    typeInto(s, "폰");
    assert.equal(s.press("space", pos, before).remove, undefined);
    typeInto(s, "to");
    assert.equal(s.press("break").commit, "to");
  }
  for (const [pos, before] of [[3, "나 -"], [4, " 그 -"], [-1, ""]]) {
    const s = new TypingSession();
    typeInto(s, "rm");
    s.press("space", 0);
    assert.equal(s.press("-").remove, undefined);
    typeInto(s, "rf");
    assert.equal(s.lookbackLength, 3);
    assert.equal(s.press("break", pos, before).remove, undefined);
  }
  const s = new TypingSession();
  typeInto(s, "so");
  s.press("space", 0);
  typeInto(s, "폰");
  const r = s.press("space", 3, "so ");
  assert.equal(r.remove, 3);
  assert.equal(s.press("toggle", 4, "내 폰 ").commit, "vhs ");
  assert.equal(s.press("toggle", 6, "내 vhs ").commit, "폰 ");
  typeInto(s, "to");
  assert.equal(s.press("break").commit, "새");
});

test("personal words, learned corrections and defaults in that order", () => {
  const s = new TypingSession();
  const opts = "learning\ton\nmode\tdefault\t1\napp\t@terminal\ton\napp\tvim\toff\n";
  assert.equal(s.configure(opts, "", "vim", true), "off:1");
  assert.equal(s.configure(opts, "", "other", true), "on:1");
  assert.equal(s.configure(opts, "", "other", false), "default:1");
  typeInto(s, "go");
  assert.equal(s.press("toggle").text, "해");
  const { learned } = s.press("space");
  assert.equal(learned, "go\t해\n");
  s.configure(opts, learned);
  typeInto(s, "go");
  assert.equal(s.press("space").commit, "해");
  s.configure(opts + "word\tgo\tgo\n", learned);
  typeInto(s, "go");
  assert.equal(s.press("toggle").text, "해");
  assert.equal(s.press("space").learned, undefined);
  typeInto(s, "go");
  assert.equal(s.press("space").commit, "go");
  s.configure("learning\toff\n", learned);
  typeInto(s, "go");
  assert.equal(s.press("toggle").text, "해");
  assert.equal(s.press("space").learned, undefined);
  s.configure(opts, "");
  typeInto(s, "go");
  s.press("toggle");
  s.press("escape");
  assert.equal(s.press("space").learned, undefined);
});

test("developer terms keep particles without stealing common Korean words", () => {
  for (const text of ["src에 있는 csv로 저장", "slack에 올려 주세요", "git diff에서 확인했어요",
    "cmd를 열어", "cmd는 되는데 dns를 바꿔", "tmux로", "main에도", "git mv", "sudo rm", "git am", "층", "눈", "운", "그", "울"]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
});

test("F2 choices only learn at an immediate Space and clearing really forgets them", () => {
  const s = new TypingSession();
  const enabled = "learning\ton\n";
  s.configure(enabled, "");
  typeInto(s, "go");
  s.press("toggle");
  s.press("a");
  assert.equal(s.press("space").learned, undefined);
  s.reset();
  typeInto(s, "go");
  s.press("toggle");
  assert.equal(s.press("space").learned, "go\t해\n");
  s.configure(enabled, "");
  s.reset();
  typeInto(s, "go");
  assert.equal(s.press("space").commit, "go");
  s.configure("word\tgo\t고고\n", "");
  typeInto(s, "go");
  assert.equal(s.press("toggle").text, "go");
  assert.equal(s.press("toggle").text, "해");
  assert.equal(s.press("toggle").text, "고고");
  s.press("space", 0);
  s.configure("mode\toff\t1\n", "");
  s.configure("mode\ton\t2\n", "");
  assert.equal(s.press("toggle", 3, "고고 ").remove, undefined);
});

test("native preedit commits a corrected phrase once without client deletion", () => {
  function replay(keys, surrounding = true) {
    const s = new TypingSession();
    let output = "", shown = "", commits = [];
    for (const k of keys) {
      const key = k === " " ? "space" : k;
      const r = s.pressPreedit(key, surrounding && key === "space" ? output.length : -1);
      assert.equal(r.remove, undefined);
      if (r.commit) commits.push(r.commit);
      output += r.commit + (!r.handled && k.length === 1 ? k : "");
      shown = r.text;
    }
    return { output, shown, commits };
  }
  for (const text of [
    "내 환경에서", "내 작업", "새 탭", "해 볼게요", "걍 가자", "오늘도 걍 가자",
    "이거 go test", "지금 go home", "이거 so good", "gh pr list", "gh repo clone",
    "dnf install", "db 연결", "thx for the help", "get rid of", "눈 오는 날",
    "내 생각", "지금 해 주세요", "유 퀴즈", "솥 뚜껑",
    "내 폰 새 거야", "내 폰 걍 써", "내 친구 새 차", "gh repo list al",
    // 로/서 and a name with a particle aren't labels: the next word decides.
    "실제로 내 이야기", "그래서 내 가방", "시장에서 새 제품", "GitHub에서 새 소식",
    "눈을 감은 채 걸었다", "양 손으로", "영어로 so good", "집에서 did you",
    // Names in an address, one capital on a key Shift doesn't change, terms.
    "ghcr.io/thsi 받기", "naver.com/한글 안녕", "naver.com에서 받기", "vue.js/자바 안녕",
    "a.io/thsi/repo를 받기", "Fkeys 설정", "fKeys 설정", "Fkeys를 설정", "wlan 설정", "wlan0 설정",
    "wlan에 연결", "감지무기", "조혈모세포이식", "시스템소개",
    // Command options keep their letters unless they look Korean.
    "ls -al", "grep -rn x", "ls --all", "x --work-dir", "ls -al 해서", "명령어 -al 옵션",
    "-안녕", "안녕 -안녕", "x -사랑", "부산-울산",
  ]) {
    assert.equal(replay([...keysOf(text), "break"]).output, text);
  }
  assert.equal(replay([..."gh pr", "backspace"]).shown, "호 p");
  assert.equal(replay("wlan").shown, "지무"); // 지문, 지물
  assert.equal(replay([..."go ", "toggle", ..."test "]).output, "해 test ");
  assert.equal(replay("so vh").shown, "so 포");
  assert.deepEqual(replay("so vhs"), { output: "", shown: "내 폰", commits: [] });
  assert.equal(replay([..."so vhs", "backspace"]).shown, "so 포");
  assert.equal(replay([..."so vhs", "backspace", "s"]).shown, "내 폰");
  assert.equal(replay("so vhsl").shown, "so 포니");
  assert.equal(replay("so vhsd").shown, "내 폰ㅇ");
  assert.equal(replay("so vhsdms").shown, "내 폰은");
  assert.equal(replay([..."so vhs", "toggle"]).shown, "so vhs");
  assert.equal(replay([..."so vhs", "toggle", "toggle"]).shown, "내 폰");
  assert.equal(replay([..."so vhs", "escape"]).output, "so ");
  assert.equal(replay([..."so vhs", "boundary"]).output, "내 폰");
  assert.equal(replay("so far").shown, "so far");
  assert.equal(replay("to branch").shown, "새 branch");
  assert.equal(replay("go wntpdy").shown, "해 주세요");
  assert.deepEqual(replay([..."so vhs", "break"]), { output: "내 폰", shown: "", commits: ["내 폰"] });
  assert.deepEqual(replay("so vhs "), { output: "내 폰 ", shown: "", commits: ["내 폰 "] });
  assert.equal(replay("so vhs ", false).output, "so 폰 ");
  // IBus supplies no surrounding text on '-'. Terminals and Kime never
  // supply it, even on Space. Neither path may delete committed text.
  for (const surrounding of [false, true]) {
    for (const text of [
      "rm -rf b", "cp -r a b", "du -sh x", "sh -c x", "dnf -y", "dd --help",
      "rm --help", "cp -R", "du -h", "sudo rm -rf", "git rm -r", "grep -rn x", "ls -al",
      "sh -lc x", "du -sch", "du -d 1", "du -hd1", "ls -al -al", "git status -sb", "git log --oneline",
      "x --work-dir", "명령어 -al 옵션", "그 사람", "그 - 사람", "그 -안녕", "그 -면",
      "어미 -면", "어미 -데", "어미 -네", "어미 -니", "한글 -미", "문장 -야", "부산-울산",
      "그 -야", "체 -면", "노 -사람", "여 -미", "명령어 -면", "옵션 -데", "English -네",
    ]) assert.equal(replay([...keysOf(text), "break"], surrounding).output, text);
    const run = (...keys) => replay([..."rm ", ...keys], surrounding);
    assert.equal(run("-", "r", "f").shown, "rm -rf");
    assert.equal(run("-", "r", "backspace", "backspace", "break").output, "그 ");
    assert.equal(run("-", "backspace", "-", "r", "f", "break").output, "rm -rf");
    assert.equal(run("-", "backspace", "toggle", "break").output, "rm ");
    assert.equal(run("-", "-", "backspace", "break").output, "그 -");
    assert.equal(run("-", "r", "f", "escape").output, "그 -");
    assert.equal(run("-", "r", "f", "toggle", "toggle", "break").output, "rm -rf");
    assert.equal(run("backspace", "break").output, "그");
    assert.equal(run("-", "break").output, "그 -");
    assert.equal(run(" ", "-", "r", "f", "break").output, "그  -rf");
    assert.equal(replay([..."rm", "toggle", ..." -rf", "break"], surrounding).output, "rm -rf");
    assert.equal(replay([..."rm", "toggle", "toggle", ..." -rf", "break"], surrounding).output, "그 -rf");
  }
  assert.equal(replay([..."so vhs  to", "break"]).output, "내 폰  to");
  assert.equal(replay("so far ").output, "so far ");
  assert.equal(replay("so  ").output, "so  ");
  assert.equal(replay([..."so ", "backspace"]).output, "so");
  assert.equal(replay([..."so vh", "escape"]).output, "so ");
  assert.equal(replay([..."go ", "toggle"]).output, "해 ");
  const s = new TypingSession();
  for (const k of "so ") s.pressPreedit(k === " " ? "space" : k, 0);
  s.reset();
  assert.equal(s.pressPreedit("break").commit, "");
});

test("명령어 조합은 사전과 설정 변경을 존중하고 입력란을 옮기면 버린다", () => {
  const s = new TypingSession();
  const settings = "learning\ton\n";
  for (const [config, learned, expected] of [
    ["word\trm\t지우기\n", "", "지우기 -rf"],
    ["word\trm\t그\n", "", "그 -rf"],
    ["", "rm\t그\n", "그 -rf"],
    ["", "", "rm -rf"],
  ]) {
    s.configure(settings + config, learned);
    let out = "";
    for (const key of [..."rm -rf", "break"]) {
      const r = s.pressPreedit(key === " " ? "space" : key);
      assert.equal(r.remove, undefined);
      assert.equal(r.learned, undefined);
      out += r.commit + (r.handled || key === "break" ? "" : key);
    }
    assert.equal(out, expected);
  }
  for (const key of "rm") s.pressPreedit(key);
  s.configure("word\trm\t지우기\n", "");
  assert.equal(s.pressPreedit("space").commit, "지우기");
  s.configure("", "");
  for (const key of ["r", "m", "space", "-", "r"]) s.pressPreedit(key);
  s.resetContext();
  assert.equal(s.pressPreedit("break").commit, "");
  assert.equal(s.previousLength, 0);
  assert.equal(s.lookbackLength, 0);
  for (const key of "x -EKqnsgo") s.pressPreedit(key === " " ? "space" : key, -1, "", /[A-Z]/.test(key));
  assert.equal(s.pressPreedit("break").commit, "따분해");
});

test("개인 사전은 고정하고 학습한 표기는 뒤 단어로 재판단", () => {
  function replay(text, learned, settings = "") {
    const s = new TypingSession();
    s.configure("learning\ton\n" + settings, learned);
    let out = "";
    for (const key of [...keysOf(text), "break"]) {
      const r = s.pressPreedit(key === " " ? "space" : key, key === " " ? out.length : -1);
      out += r.commit + (r.handled || key === "break" ? "" : key);
    }
    return out;
  }
  const saved = "go\t해\nso\t내\nto\t새\ngh\t호\nrm\t그\ndb\t유\n";
  for (const text of ["해", "내", "새", "go test", "go home", "go outside", "we go home",
    "해 주세요", "so good", "so far", "내 작업", "내 폰 걍 써", "내 github에서", "to do", "새 탭",
    "gh pr list", "git rm", "sudo rm", "32 db", "db 연결"]) {
    assert.equal(replay(text, saved), text);
  }
  assert.equal(replay("go test", saved, "word\tgo\t해\n"), "해 test");
  assert.equal(replay("gh pr", saved, "word\tgh\t호\n"), "호 pr");
});

test("앞 문맥이 다르면 교정 횟수를 합치지 않고 저장 뒤에도 구분", () => {
  const s = new TypingSession();
  const opts = "learning\ton\n";
  s.configure(opts, "");
  function retry(prefix) {
    s.reset();
    typeInto(s, prefix + "gh");
    for (const k of ["backspace", "backspace", "g", "h"]) s.pressPreedit(k);
    return s.pressPreedit("space").learned;
  }
  assert.equal(retry(""), undefined);
  assert.equal(retry("오늘 "), undefined);
  const saved = retry("오늘 ");
  assert.equal(saved, "gh\tgh\tko\n");
  const restored = new TypingSession();
  restored.configure(opts, saved);
  for (const [input, expected] of [["오늘 gh", "오늘 gh"], ["gh", "호"], ["hello gh", "hello 호"]])
    assert.equal(typeInto(restored, input) + restored.press("break").commit, expected);
});

test("중간에 원래 표기를 확정하거나 F2로 제안을 취소하면 첫 교정 무효", () => {
  for (const veto of [false, true]) {
    const s = new TypingSession();
    s.configure("learning\ton\n", "");
    for (let i = 0; i < 3; i++) {
      s.reset();
      typeInto(s, "go");
      if (i !== 1 || veto)
        for (const key of ["backspace", "backspace", "g", "o"]) s.pressPreedit(key);
      if (i === 1 && veto) assert.equal(s.pressPreedit("toggle").text, "go");
      assert.equal(s.pressPreedit("space").learned, undefined);
    }
  }
});

test("같은 키 전체를 다시 쳐서 두 번 확정할 때만 양방향 학습", () => {
  for (const [raw, original, other] of [["go", "go", "해"], ["gh", "호", "gh"]]) {
    const s = new TypingSession();
    const opts = "learning\ton\n";
    s.configure(opts, "");
    for (let n = 1; n <= 2; n++) {
      typeInto(s, raw);
      assert.equal(s.currentWord().text, original);
      for (const _ of raw) s.pressPreedit("backspace");
      s.configure(opts, "");
      typeInto(s, raw);
      assert.equal(s.currentWord().text, other);
      const result = s.pressPreedit("space", 0);
      assert.equal(result.commit, other);
      assert.equal(result.learned, n === 2 ? raw + "\t" + other + "\n" : undefined);
      s.pressPreedit("break");
    }
    typeInto(s, raw);
    assert.equal(s.press("break").commit, other);
  }
});

test("삭제 도중 남은 접두사는 재입력 후보가 되지 않음", () => {
  for (const method of ["press", "pressPreedit"]) {
    const s = new TypingSession();
    s.configure("learning\ton\n", "");
    for (let i = 0; i < 2; i++) {
      for (const key of [..."good", ...Array(4).fill("backspace"), ..."go"]) s[method](key);
      assert.equal(s.currentWord().text, "go");
      const result = s[method]("space");
      assert.equal(result.commit, "go");
      assert.equal(result.learned, undefined);
      s[method]("break");
    }
  }
});

test("부분 수정, 다른 철자, 이동, 사전, 학습 해제 시 재입력 제외", () => {
  for (const [opts, keys, expected] of [
    ["", ["backspace", "o"], "go"],
    ["", ["backspace", "backspace", ..."good"], "good"],
    ["", ["backspace", "backspace", "break", ..."go"], "go"],
    ["", ["backspace", "backspace", ..."go", "toggle"], "go"],
    ["word\tgo\t고고\n", ["backspace", "backspace", ..."go"], "고고"],
    ["learning\toff\n", ["backspace", "backspace", ..."go"], "go"],
  ]) {
    const s = new TypingSession();
    s.configure("learning\ton\n" + opts, "");
    typeInto(s, "go");
    for (const key of keys) s.pressPreedit(key);
    assert.equal(s.pressPreedit("break").commit, expected);
  }
});

test("공백 뒤에는 직접 확정한 단어의 삭제 위치와 남은 글자를 매번 확인", () => {
  for (const [raw, output, expected, mismatch] of [
    ["go", "go", "해", false], ["al", "미", "al", false], ["al", "미", "미", true],
  ]) {
    const s = new TypingSession();
    s.configure("learning\ton\n", "");
    typeInto(s, raw);
    let text = s.pressPreedit("space", 0).commit;
    if (!text) text = s.pressPreedit("backspace").commit;
    assert.equal(text.trimEnd(), output);
    while (text) {
      const r = s.pressPreedit("backspace", text.length, mismatch && text.length === 1 ? "x" : text);
      assert.equal(r.handled, false);
      text = text.slice(0, -1);
    }
    typeInto(s, raw);
    assert.equal(s.pressPreedit("break").commit, expected);
  }
});

test("gmail 입력 중 gmai와 마지막 글자 삭제 시 영문 유지", () => {
  for (const raw of ["gmail", "Gmail"]) {
    const s = new TypingSession();
    const steps = Array.from(raw, key => s.pressPreedit(key).text);
    assert.deepEqual(steps.slice(-2), [raw.slice(0, -1), raw]);
    assert.equal(s.pressPreedit("backspace").text, raw.slice(0, -1));
    assert.equal(s.pressPreedit("l").text, raw);
    assert.equal(s.pressPreedit("space", 0).commit, raw + " ");
  }
  assert.equal(candidate("gm").text, "흐");
  assert.equal(candidate("gma").text, "흠");
});

test("영문 이름, 한 글자 표기, 일반 한국어와 영어를 구분", () => {
  for (const text of [
    "Windows에서 Chrome으로 열었다", "Google에서 iPhone으로", "iOS와Android에서", "카카오톡PC버전",
    "A씨가 T셔츠를", "SK하이닉스", "X축과 Y축을", "3D프린터를", "4K화면에서", "5G요금제도",
    "1kg짜리를 2개", "500mL씩만", "몇 mm", "수십 kg을", "1조를", "어제 어부는 팽이를", "뉘다", "틔다",
    "Two Systems", "Try", "Al", "Fortier", "Word와 Excel에서", "network", "landmark", "Windows",
  ]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
});

test("마침표 다음 채팅 자모와 영문, 숫자 뒤의 mm를 구분", () => {
  for (const text of [
    "안녕.. ㅋ", "왜 그래 ㅡㅡ", "그렇구나...ㅠ", "그렇구나! ㅜ", "오늘은 ㅉㅉ", "이건. so", "이건. go",
    "길이는 mm 단위", "32 mm", "음... 5mm를", "year.mm", "test. z", "file.m",
  ]) {
    const s = new TypingSession();
    assert.equal(typeInto(s, text) + s.press("break").commit, text);
  }
  for (const action of ["break", "escape", "backspace", "boundary"]) {
    const s = new TypingSession();
    typeInto(s, "안녕...");
    s.press(action);
    assert.equal(typeInto(s, "z "), "z ");
  }
});

test("초성 입력 도중과 이름 뒤 조사 조합 중 표시를 유지", () => {
  for (const [word, shown] of [
    ["평점", ["v", "펴", "평", "평ㅈ", "평저", "평점"]],
    ["나쁘진", ["s", "나", "나ㅃ", "나쁘", "나쁮", "나쁘지", "나쁘진"]],
    ["모든", ["a", "모", "몯", "모드", "모든"]],
    ["영어", ["d", "여", "영", "영ㅇ", "영어"]],
    ["얘기", ["d", "얘", "얙", "얘기"]],
    ["예고", ["d", "예", "옉", "예고"]],
    ["GitHubㅎㅎ", ["GitHub", "GitHubㅎ", "GitHubㅎㅎ"]],
    ["GitHub라고", ["GitHub", "GitHubㄹ", "GitHub라", "GitHub락", "GitHub라고"]],
    ["IntelliJ도", ["IntelliJ", "IntelliJㄷ", "IntelliJ도"]],
    ["SQLQuery에서", ["SQLQuery", "SQLQueryㅇ", "SQLQuery에", "SQLQuery엣", "SQLQuery에서"]],
    ["Skylark에서", ["Skylark", "Skylarkㅇ", "Skylark에", "Skylark엣", "Skylark에서"]],
    ["OpenNetwork으로", ["OpenNetwork", "OpenNetworkㅇ", "OpenNetwork으", "OpenNetwork을", "OpenNetwork으로"]],
    ["mg을", ["mg", "mgㅇ", "mg으", "mg을"]],
    ["kg과", ["kg", "kgㄱ", "kg고", "kg과"]],
    ["mmHg를", ["mmHg", "mmHgㄹ", "mmHg르", "mmHg를"]],
    ["입력기", ["입력", "입력ㄱ", "입력기"]],
    ["사용자", ["사용", "사용ㅈ", "사용자"]],
    ["한글API를", ["한글API", "한글APIㄹ", "한글API르", "한글API를"]],
    ["A씨가", ["A씨", "A씨ㄱ", "A씨가"]],
    ["Figma에서", ["Figmaㅇ", "Figma에", "Figma엣", "Figma에서"]],
    ["iPhone에서", ["iPhoneㅇ", "iPhone에", "iPhone엣", "iPhone에서"]],
    ["Google에서", ["Googleㅇ", "Google에", "Google엣", "Google에서"]],
    ["Windows는", ["Windowsㄴ", "Windows느", "Windows는"]],
    ["5kg과", ["kgㄱ", "kg고", "kg과"]],
  ]) {
    const s = new TypingSession();
    const keys = keysOf(word);
    const steps = typeShifted(s, keys);
    assert.deepEqual(steps.slice(-shown.length).map(r => r.text), shown);
    assert.equal(s.press("backspace").text, shown.at(-2));
    assert.equal(s.press(keys.at(-1)).text, shown.at(-1));
    assert.equal(s.press("break").commit, shown.at(-1));
  }
  for (const word of ["What", "server", "servers", "driver", "makes", "idea", "air", "words", "commits"]) {
    const s = new TypingSession();
    assert.equal(typeShifted(s, word).at(-1).text, word);
    assert.equal(s.press("break").commit, word);
  }
});

test("문맥에 맞는 임시 표시와 식별자의 대문자를 유지하되 명시적인 선택은 우선", () => {
  for (const word of ["HelloWorld", "SQLQuery", "ChangePassword", "MyEditor", "AutoComplete", "LogError",
    "OpenNetwork", "OpenFramework", "MediaNetwork"]) {
    const s = new TypingSession();
    const steps = typeShifted(s, word);
    assert.deepEqual(steps.map(r => r.text), Array.from(word, (_, i) => word.slice(0, i + 1)));
    assert.equal(s.press("break").commit, word);
  }
  const s = new TypingSession();
  typeInto(s, "hello ");
  const start = typeShifted(s, "wh").at(-1);
  assert.equal(start.text, "wh");
  assert.equal(start.hint, "Space 조 · F2 고정");
  assert.equal(s.press("toggle").text, "wh");
  assert.equal(s.press("break").commit, "wh");
  typeInto(s, "지금 ");
  assert.deepEqual(typeShifted(s, keysOf("무슨")).map(r => r.text), ["a", "무", "뭇", "무스", "무슨"]);
  assert.equal(s.press("break").commit, "무슨");
  s.configure("word\twh\t등록\n", "");
  typeInto(s, "hello ");
  assert.equal(typeShifted(s, "wh").at(-1).text, "등록");
});

test("영문 이름 뒤 한글과 식별자 내부의 대문자를 구분하고 F2로 순환", () => {
  for (const word of [
    "hello한글", "English공부", "cloud사진으로", "chat봇을", "Alpha테스트", "product개발", "photo편집",
    "nightly빌드", "앱v버전", "저예산b급", "SQLQuery에서", "HelloWorld를", "HelloWorld와",
    "OpenDocument으로", "MagicLink으로는", "LibreOffice으로", "OpenFramework에서부터",
    "Tistory에서", "Opera가", "Adobe가", "iPadOS만", "KWin만", "MongoDB가",
  ]) {
    const raw = keysOf(word);
    const session = new TypingSession();
    typeShifted(session, raw);
    assert.equal(session.currentWord().text, word);
    assert.equal(session.press("toggle").text, raw);
    assert.equal(session.press("toggle").text, compose(raw));
    assert.equal(session.press("toggle").text, word);
    assert.equal(session.press("break").commit, word);
  }
  for (const word of [
    "HelloWorld", "HelloWorldTest", "testWorks", "userName", "SQLQuery", "WifiRouter", "GitHubActions",
    "퇴직금", "진급", "공급", "유급", "개폐돼", "깨갱깨갱", "했나", "느껴야", "좋아요ㅇㅇ", "가자ㄱㄱ",
    "껴묻은", "껴묻을", "MediaBookmark", "userFramework", "Skylark", "Landmark", "Network",
    "GPTㅋㅋ", "GitHubㅎㅎ", "YH무역", "AI시대", "NHL규격은", "BGM도", "서울PPT", "firework와",
  ]) assert.equal(replayPreedit(word), word);
});

test("미리보기의 Space와 F2 안내가 실제로 선택할 표기와 일치", () => {
  for (const word of [
    "모든", "괜찮다", "영어", "입력기", "사용자", "Google에서", "A씨가", "한글API를",
    "that", "their", "before", "forward", "EKqnsgo", "1kg짜리를", "NVIDIA에서는",
    "응ㅇㅇ", "영화ㅋㅋ", "고마워ㅠㅠ", "ㅋㅋㅠㅠ", "아ㅋㅋ맞네", "평점",
  ]) {
    const keys = keysOf(word);
    for (let n = 1; n <= keys.length; n++) {
      const s = new TypingSession(), f2 = new TypingSession();
      const r = typeShifted(s, keys.slice(0, n)).at(-1);
      typeShifted(f2, keys.slice(0, n));
      if (r.hint.startsWith("Space ")) assert.equal(s.press("space").commit, r.hint.split(" ")[1]);
      if (r.hint.includes("F2 고정")) assert.equal(f2.press("toggle").text, r.text);
      if (r.hint.startsWith("F2 ")) assert.equal(f2.press("toggle").text, r.hint.slice(3));
    }
  }
});

test("입력란 전환 시 임시 재입력 기록만 지우고 개인 사전은 유지", () => {
  const s = new TypingSession();
  s.configure("learning\ton\nword\tcustom\t사용자\n", "");
  function retry() {
    for (const key of ["g", "o", "backspace", "backspace", "g", "o"]) s.pressPreedit(key);
    return s.pressPreedit("space").learned;
  }
  assert.equal(retry(), undefined);
  s.resetContext();
  assert.equal(retry(), undefined);
  s.pressPreedit("break");
  assert.equal(retry(), "go\t해\n");
  s.resetContext();
  assert.equal(typeInto(s, "custom "), "사용자 ");
});

test("잘못된 설정 행과 긴 키는 무시하고 마지막 256개 학습 항목만 로드", () => {
  const s = new TypingSession();
  const lines = Array.from({ length: 258 }, (_, n) => "x" + String.fromCharCode(97 + Math.floor(n / 26), 97 + n % 26) + "\t가");
  for (const ending of ["", "\n"]) {
    s.configure("learning\ton\n", lines.join("\n") + ending);
    assert.equal(s.learned.size, 256);
    assert.equal(s.learned.has("xaa"), false);
  }
  s.configure("learning\ton\n", "go\t해\tko\tbad\n" + "a".repeat(33) + "\t가\n");
  assert.equal(s.learned.size, 0);
  s.configure("learning\ton\tbad\nword\tgo\t고고\tbad\n", "go\t해\n");
  assert.equal(s.learning, false);
  assert.equal(typeInto(s, "go "), "go ");
});

test("학습 설정이 모호하거나 기록을 읽지 못하면 개인 사전만 적용", () => {
  const s = new TypingSession();
  const header = "learning\ton\n";
  for (const [settings, learned] of [
    [header, null], [header, "go\t해\0\n"], ["learning\toff\n" + header, "go\t해\n"],
    [header + "learning\toff\n", "go\t해\n"], [header + header, ""], ["\n" + header, ""],
  ]) {
    s.configure(settings + "word\tcustom\t사용자\n", learned);
    assert.equal(s.learning, false);
    assert.equal(typeInto(s, "custom "), "사용자 ");
    s.resetContext();
    assert.equal(typeInto(s, "go"), "");
    assert.equal(s.press("toggle").text, "해");
    assert.equal(s.press("space").learned, undefined);
    s.resetContext();
  }
  s.configure(header, "");
  typeInto(s, "go");
  s.press("toggle");
  assert.equal(s.press("space").learned, "go\t해\n");
});
