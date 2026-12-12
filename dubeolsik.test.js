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

test("조합 미리보기가 영문 확정과 다를 때도 자모 경계 선택", () => {
  const s = new TypingSession();
  const steps = typeShifted(s, "rkz");
  assert.equal(steps.at(-1).text, "갘");
  assert.equal(s.press("toggle", -1, "", true).text, "가ㅋ");
  assert.equal(s.press("boundary").commit, "가ㅋ");
  assert.equal(s.press("break").commit, "");
});
