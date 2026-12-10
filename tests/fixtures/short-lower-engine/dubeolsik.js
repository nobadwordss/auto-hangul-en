"use strict";

var Dubeolsik = (() => {
  const initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const vowels = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const finals = " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
  const keys = "abcdefghijklmnopqrstuvwxyzQWERTOP";
  const jamo = "ㅁㅠㅊㅇㄷㄹㅎㅗㅑㅓㅏㅣㅡㅜㅐㅔㅂㄱㄴㅅㅕㅍㅈㅌㅛㅋㅃㅉㄸㄲㅆㅒㅖ";
  const compounds = new Map(Object.entries({
    ㅗㅏ: "ㅘ", ㅗㅐ: "ㅙ", ㅗㅣ: "ㅚ", ㅜㅓ: "ㅝ", ㅜㅔ: "ㅞ", ㅜㅣ: "ㅟ", ㅡㅣ: "ㅢ",
    ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ",
    ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ"
  }));

  // Decode key codes directly. Pair tables also contain compound vowels and finals.
  const symbols = new Map();
  for (const char of new Set(initials + vowels + finals.slice(1))) {
    symbols.set(char, {
      char, id: symbols.size, onset: initials.indexOf(char), vowel: vowels.indexOf(char),
      final: finals.indexOf(char), pairs: [],
    });
  }
  const keyTable = [];
  for (let i = 0; i < keys.length; i++) {
    const symbol = symbols.get(jamo[i]);
    keyTable[keys[i].toUpperCase().charCodeAt(0)] = symbol;
    keyTable[keys[i].charCodeAt(0)] = symbol;
  }
  for (const [pair, combined] of compounds) {
    symbols.get(pair[0]).pairs[symbols.get(pair[1]).id] = symbols.get(combined);
  }
  const empty = { id: -1, onset: -1, vowel: -1, final: -1 };

  function compose(raw) {
    const at = i => i >= raw.length ? empty : keyTable[raw.charCodeAt(i)] || symbols.get(raw[i]) || empty;
    let result = "";
    let i = 0;
    while (i < raw.length) {
      const first = at(i++);
      let next = at(i);
      if (first.onset < 0 || next.vowel < 0) {
        const pair = first.vowel >= 0 && first.pairs[next.id];
        result += pair ? pair.char : first.char || raw[i - 1];
        if (pair) i++;
        continue;
      }
      let vowel = next;
      next = at(++i);
      const pair = vowel.pairs[next.id];
      if (pair) {
        vowel = pair;
        next = at(++i);
      }
      let final = 0;
      if (next.final > 0) {
        const following = at(i + 1);
        if (following.vowel < 0) {
          final = next.final;
          i++;
          const cluster = next.pairs[following.id];
          if (cluster && at(i + 1).vowel < 0) {
            final = cluster.final;
            i++;
          }
        }
      }
      result += String.fromCharCode(0xAC00 + (first.onset * 21 + vowel.vowel) * 28 + final);
    }
    return result;
  }

  const englishWords = new Set((
    "a i an am as at be by do go he hi if in is it me my no of on or so to up us we " +
    "and are build building can claude code codex file for from git good goat hello " +
    "input into like local open read test text the then this type use web with word world you"
  ).split(" "));
  const koreanWords = new Set((
    "가 각 간 갈 감 강 개 거 건 걸 게 것 고 곳 과 관 광 괜 교 구 국 군 권 그 글 금 기 길 " +
    "나 난 날 남 내 너 네 년 다 단 달 대 더 도 동 두 뒤 드 들 등 때 또 라 로 를 리 " +
    "마 만 말 매 면 몇 명 모 목 못 무 문 뭐 미 및 바 박 반 발 방 배 번 별 병 보 본 봐 부 분 불 비 " +
    "사 산 살 상 새 색 생 서 선 설 성 세 소 손 수 순 술 쉬 스 시 신 실 심 십 써 씨 " +
    "아 안 알 앞 애 야 약 양 어 억 언 얼 업 없 에 여 역 연 열 영 예 오 온 올 와 완 왜 외 요 " +
    "용 우 운 울 원 월 위 유 육 으 은 을 음 의 이 인 일 읽 임 입 있 자 작 잘 잠 장 재 저 적 전 " +
    "절 점 정 제 조 족 존 좀 종 좋 주 준 줄 중 줘 지 직 진 질 집 짜 차 참 창 책 처 첫 청 체 " +
    "초 최 추 축 춤 치 친 카 커 코 큰 키 타 택 터 토 통 투 특 파 판 팔 패 퍼 편 표 풀 품 피 " +
    "하 학 한 할 함 합 항 해 핵 했 행 향 허 현 형 호 혹 혼 홈 홍 화 확 환 활 회 효 후 훈 휴 흐 흑 흔 흘 힘 " +
    "하고 그리고 보안 문제 우회 한글 영어 자동 전환 안녕 입력"
  ).split(" "));

  function isKorean(korean) {
    return koreanWords.has(korean) || /^[가-힣]{2,}[ㄱ-ㅎ]?$/.test(korean);
  }

  function detect(raw, korean) {
    if (englishWords.has(raw.toLowerCase()) || /^[A-Z]{2,}$/.test(raw)) return "en";
    return isKorean(korean) ? "ko" : "en";
  }

  const particles = new Set((
    "이 가 은 는 을 를 의 에 에서 에게 한테 께 께서 와 과 하고 이랑 랑 로 으로 " +
    "도 만 부터 까지 보다 처럼 만큼 마다 조차 마저 밖에 이나 나 이라도 라도 이든 든 " +
    "에는 에도 에만 에서는 에서도 에서만 에게는 에게도 한테는 한테도 께서는 " +
    "와는 과는 와도 과도 로는 으로는 로도 으로도 로만 으로만 부터는 까지는 까지도 만으로"
  ).split(" "));
  const attachedNouns = (
    "급 등급 형 식 용 제 판 편 부 류 풍 산 별 호 기 화 성 적 계 층 팀 조 파 군 세대 시리즈 " +
    "키 창 탭 버튼 메뉴 화면 설정 모드 옵션 기능 앱 파일 폴더 문서 버전 서버 계정 코드 " +
    "프로그램 서비스 시스템 모델 장치 포트 단자 케이블 카드 칩 메모리 드라이브 디스크 " +
    "방식 제품 기기 카메라 영상 영화 음악 팝 방송 채널 게임 선수 리그 학점 점수 등"
  ).split(" ");

  const spelling = new Map(Array.from(jamo, (char, i) => [char, keys[i]]));
  for (const [parts, combined] of compounds) {
    spelling.set(combined, spelling.get(parts[0]) + spelling.get(parts[1]));
  }

  function koreanKeys(word) {
    let raw = "";
    for (const syllable of word) {
      const index = syllable.charCodeAt(0) - 0xac00;
      raw += spelling.get(initials[Math.floor(index / 588)]);
      raw += spelling.get(vowels[Math.floor(index / 28) % 21]);
      if (index % 28) raw += spelling.get(finals[index % 28]);
    }
    return raw;
  }

  function endingTrie(words) {
    const root = {};
    for (const word of words) {
      const raw = koreanKeys(word);
      let node = root;
      for (let i = raw.length - 1; i >= 0; i--) node = node[raw[i]] ??= {};
      node.word = word;
    }
    return root;
  }
  const particleTrie = endingTrie(particles);
  const nounTrie = endingTrie(attachedNouns);

  function plausibleStem(stem, suffixKeys) {
    if (/^[A-Z]+$/.test(stem) || englishWords.has(stem.toLowerCase())) return true;
    // For unfamiliar names require stronger evidence: an English-looking stem
    // and an ending unlikely in English. In particular, "work" ends in 가 (rk).
    if (stem.length < 3 || !/[aeiouy]/i.test(stem)) return false;
    // Avoid swallowing Hangul onsets into a made-up English stem (e.g. Enterzl).
    if (/[^aeiouy]{2}$/i.test(stem) &&
        !/(ch|ck|ct|ft|gh|ld|lf|lk|ll|lm|lp|lt|mb|mp|ms|nd|ng|nk|ns|nt|ph|pt|rb|rd|rk|rl|rm|rn|rp|rs|rt|sh|sk|sm|sp|ss|st|th|ts|xt)$/i.test(stem)) {
      return false;
    }
    const unlikelyEnding = /[^aeiouy]{3}/i.test(suffixKeys) || /^(dp|fh|eh|dl)$/.test(suffixKeys);
    return unlikelyEnding || (/[^aeiouy]$/i.test(stem) && /^[^aeiouy]{2,}$/i.test(suffixKeys));
  }

  // Modifier chords can be written without separators (CtrlF, ShiftCtrl).
  const keyboardLabel = /^(?:ctrl|control|alt|shift|super|meta|cmd|command|option)*(?:ctrl|control|alt|shift|super|meta|cmd|command|option|enter|return|tab|space|backspace|escape|esc|delete|insert|home|end|up|down|left|right|pageup|pagedown|capslock|numlock|fn|[a-z])$/i;

  const lowerEnglishEnding = new RegExp("(?:" + [...englishWords]
    .filter(word => word.length >= 3).sort((a, b) => b.length - a.length).join("|") + ")$");
  const capitalEnding = /[A-Z]+$|[A-Z][a-z]+$/;
  const singleNoun = new Set(attachedNouns.filter(word => word.length === 1));

  // Match the quantity from the first key. A single Latin letter elsewhere is
  // too ambiguous to distinguish reliably from a Korean vowel or final.
  const numeral = [..."일이삼사오육칠팔구십백천만억조"].map(koreanKeys).join("|");
  const quantity = ["몇", "수", "한두", "서너", "두세"].map(koreanKeys).join("|");
  const measure = new RegExp("^((?:" + quantity + ")(?:" + numeral + ")*|(?:" + numeral + ")+)" +
    "(mm|cm|km|mg|kg|ml|ms|nm|um|g|m|t|l|s|h)");
  const shortLabel = /tv|pc|cg|vs|ai|vr|ar|fm|ui|ux|ip|it|pd|mc|dj|os|id|qr|cd|db/g;
  const deviceUse = new RegExp("(?:" + ["용", "형"].map(koreanKeys).join("|") + ")(?:tv|pc)");

  function mixedSpan(prefix, latin, suffix, start) {
    return { language: "mixed", text: prefix + latin + suffix, englishStart: start, englishKeys: latin.length };
  }

  function shortLatin(raw, composed) {
    const amount = measure.exec(raw);
    if (amount) {
      const [, head, unit] = amount;
      const korean = compose(head);
      const end = head.length + unit.length;
      const joined = compose(raw.slice(0, end));
      const tailKeys = raw.slice(end);
      const suffix = compose(tailKeys);
      // 만g and 많 are the same keys. Keep complete Korean readings unless a
      // strong quantity cue supports a new syllable formed across the boundary.
      const explicit = korean.startsWith("몇") ||
        (/[십백천만억조]/.test(korean) && (unit === "m" || (korean.length > 1 && unit.length > 1)));
      const ambiguous = /^[가-힣]+$/.test(joined) &&
        (!explicit || (unit.length === 1 && (joined.length <= korean.length || unit !== "m")));
      if (!ambiguous && /^[a-zQWERTOP]*$/.test(tailKeys) &&
          (!suffix || particles.has(suffix) || /^(서|씩|당|쯤|가량|짜리|인가|인지|이면|였|이었|입니)[가-힣]*$/.test(suffix))) {
        return mixedSpan(korean, unit, suffix, head.length);
      }
    }
    const complete = /^[가-힣]+$/.test(composed);
    if (complete && !deviceUse.test(raw)) return null;
    shortLabel.lastIndex = 0;
    let label;
    while ((label = shortLabel.exec(raw))) {
      const start = label.index;
      // A rejected match can overlap the next label.
      shortLabel.lastIndex = start + 1;
      if (start < 4) continue;
      const end = start + label[0].length;
      if (end < raw.length && !(keyTable[raw.charCodeAt(end)]?.onset >= 0 &&
          keyTable[raw.charCodeAt(end + 1)]?.vowel >= 0)) continue;
      // Require evidence in the physical spelling before splitting a lowercase
      // English-looking word (e.g. the "it" at the end of "sleuthkit").
      const stemKeys = raw.slice(0, end);
      if (/[aeiouy]/.test(label[0]) && /[aeiouy]/i.test(stemKeys) &&
          !/[QWERTOP]|q(?!u)|[^aeiouy]{5}|[fvx][^aeiouy]{2}/.test(stemKeys)) continue;
      const prefix = koreanPrefix(raw, start);
      if (prefix.length < 2) continue;
      if (complete && !((label[0] === "tv" || label[0] === "pc") && /[용형]$/.test(prefix))) continue;
      const tail = raw.slice(end);
      if (!/^[a-zQWERTOP]*$/.test(tail)) continue;
      const suffix = compose(tail);
      if (/^[가-힣]*$/.test(suffix)) return mixedSpan(prefix, label[0], suffix, start);
    }
    return null;
  }

  function koreanPrefix(raw, end) {
    const keys = raw.slice(0, end);
    if (!/^[a-zQWERTOP]+$/.test(keys) || !/[a-z]/.test(keys) ||
        /^[A-Z][a-z]$/.test(keys) || englishWords.has(keys.toLowerCase())) return "";
    const text = compose(keys);
    return /^[가-힣]+$/.test(text) ? text : "";
  }

  function koreanAroundAcronym(raw, composed) {
    for (const match of raw.matchAll(/[A-Z]+/g)) {
      const acronym = match[0];
      const end = match.index + acronym.length;
      if (match.index < 2 || end === raw.length) continue;
      if (/^[QWERTOP]+$/.test(acronym) && isKorean(composed)) continue;
      const tail = raw.slice(end);
      if (!/^[a-zQWERTOP]+$/.test(tail)) continue;
      const korean = koreanPrefix(raw, match.index);
      if (!korean) continue;
      const suffix = compose(tail);
      if (/^[가-힣]{2,}$/.test(suffix) || particles.has(suffix) || singleNoun.has(suffix)) {
        return { language: "mixed", text: korean + acronym + suffix, englishStart: match.index, englishKeys: acronym.length };
      }
    }
    return null;
  }

  // The Latin span may sit between a Korean name and a particle (채널A에서).
  // Only accept a prefix made entirely of complete Hangul syllables.
  function afterKorean(raw, end, particle, composed, capitalized) {
    const stem = raw.slice(0, end);
    const match = (capitalized ? capitalEnding : lowerEnglishEnding).exec(stem);
    if (!match || match.index < 2) return null;
    const word = match[0];
    const korean = koreanPrefix(raw, match.index);
    if (!korean) return null;
    if (!capitalized && korean.length < 2) return null;
    // QWERTOP also type shifted Korean jamo. Preserve possible Korean readings
    // including when the writer appends a jamo such as ㅋ or ㅉ.
    if (/^[QWERTOPa-z]+$/.test(word) &&
        (/^[가-힣]+$/.test(composed) || (capitalized && isKorean(composed)))) return null;
    return { language: "mixed", text: korean + word + particle, englishStart: match.index, englishKeys: word.length };
  }

  function candidate(raw, override = null) {
    if (override === "en" || (!override && (englishWords.has(raw.toLowerCase()) || /^[A-Z]+$/.test(raw) ||
        (/^[A-Z]/.test(raw) && keyboardLabel.test(raw))))) {
      return { language: "en", text: raw, englishKeys: raw.length };
    }
    if (override === "ko") return { language: "ko", text: compose(raw), englishKeys: 0 };

    // A complete Hangul word must start with an onset and a vowel.
    let wholeKorean = "";
    if (keyTable[raw.charCodeAt(0)]?.onset >= 0 && keyTable[raw.charCodeAt(1)]?.vowel >= 0) {
      const text = compose(raw);
      if (isKorean(text)) wholeKorean = text;
      const short = shortLatin(raw, text);
      if (short) return short;
      const capitalized = /[A-Z]/.test(raw);
      if (capitalized) {
        const aroundAcronym = koreanAroundAcronym(raw, text);
        if (aroundAcronym) return aroundAcronym;
        let node = particleTrie;
        let withParticle = null;
        for (let i = raw.length - 1; i > 1; i--) {
          node = node[raw[i]];
          if (!node) break;
          if (node.word) withParticle = afterKorean(raw, i, node.word, text, true) || withParticle;
        }
        if (withParticle) return withParticle;
      }
      if (capitalized || !/^[가-힣]+$/.test(text)) {
        const mixed = afterKorean(raw, raw.length, "", text, capitalized);
        if (mixed) return mixed;
      }
    }
    const capitals = /^[A-Z]+/.exec(raw)?.[0];
    const markedStem = capitals && /[^QWERTOP]/.test(capitals) ? capitals : "";
    if (wholeKorean && !markedStem) return { language: "ko", text: wholeKorean, englishKeys: 0 };
    let bestStart = raw.length;
    let bestEnding = "";
    function consider(start, ending, noun = "") {
      if (start >= bestStart) return;
      const stem = raw.slice(0, start);
      const label = (noun === "키" && keyboardLabel.test(stem)) ||
        (start === 1 && (noun === "급" || noun === "형"));
      if (label || plausibleStem(stem, raw.slice(start))) {
        bestStart = start;
        bestEnding = ending;
      }
    }
    function matchNoun(end, particle) {
      let node = nounTrie;
      for (let i = end - 1; i > 0; i--) {
        node = node[raw[i]];
        if (!node) break;
        if (node.word) consider(i, node.word + particle, node.word);
      }
    }
    matchNoun(raw.length, "");
    let node = particleTrie;
    for (let i = raw.length - 1; i > 0; i--) {
      node = node[raw[i]];
      if (!node) break;
      if (node.word) {
        consider(i, node.word);
        matchNoun(i, node.word);
      }
    }
    // An explicit acronym also marks the start of unfamiliar multi-syllable
    // Korean nouns. Require a full Hangul reading; incidental Latin text and
    // unfinished jamo do not qualify. Prefer the longest recognized Korean tail.
    if (markedStem.length >= 2 && markedStem.length < bestStart && raw.length - markedStem.length >= 4) {
      const suffixKeys = raw.slice(markedStem.length);
      const tail = /[^aeiouy]{3}/i.test(suffixKeys) ? compose(suffixKeys) : "";
      if (/^[가-힣]{2,}$/.test(tail)) {
        bestStart = markedStem.length;
        bestEnding = tail;
      }
    }
    if (bestEnding) {
      return { language: "mixed", text: raw.slice(0, bestStart) + bestEnding, englishKeys: bestStart };
    }
    if (wholeKorean) return { language: "ko", text: wholeKorean, englishKeys: 0 };
    return { language: "en", text: raw, englishKeys: raw.length };
  }

  function nextOverride(raw, override) {
    const automatic = candidate(raw).language;
    if (automatic === "mixed") {
      if (!override) return "en";
      return override === "en" ? "ko" : null;
    }
    return (override || automatic) === "ko" ? "en" : "ko";
  }

  return { compose, detect, candidate, nextOverride };
})();

if (typeof module !== "undefined") module.exports = Dubeolsik;
