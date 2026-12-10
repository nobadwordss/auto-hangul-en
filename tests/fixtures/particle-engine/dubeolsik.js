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

  function compose(raw) {
    const letters = Array.from(raw, key => {
      const index = keys.indexOf(key);
      return jamo[index < 0 ? keys.indexOf(key.toLowerCase()) : index] ?? key;
    });
    let result = "";
    let i = 0;
    while (i < letters.length) {
      const first = letters[i++];
      const onset = initials.indexOf(first);
      if (onset < 0 || !vowels.includes(letters[i])) {
        const combined = vowels.includes(first) && compounds.get(first + letters[i]);
        result += combined || first;
        if (combined) i++;
        continue;
      }

      let vowel = letters[i++];
      const combinedVowel = compounds.get(vowel + letters[i]);
      if (combinedVowel) {
        vowel = combinedVowel;
        i++;
      }
      let coda = 0;
      // A consonant followed by a vowel starts the next syllable.
      if (finals.indexOf(letters[i]) > 0 && !vowels.includes(letters[i + 1])) {
        let last = letters[i++];
        const cluster = compounds.get(last + letters[i]);
        if (cluster && !vowels.includes(letters[i + 1])) {
          last = cluster;
          i++;
        }
        coda = finals.indexOf(last);
      }
      result += String.fromCharCode(0xAC00 + (onset * 21 + vowels.indexOf(vowel)) * 28 + coda);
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
    "마 만 말 매 면 명 모 목 못 무 문 뭐 미 및 바 박 반 발 방 배 번 별 병 보 본 봐 부 분 불 비 " +
    "사 산 살 상 새 색 생 서 선 설 성 세 소 손 수 순 술 쉬 스 시 신 실 심 십 써 씨 " +
    "아 안 알 앞 애 야 약 양 어 억 언 얼 업 없 에 여 역 연 열 영 예 오 온 올 와 완 왜 외 요 " +
    "용 우 운 울 원 월 위 유 육 으 은 을 음 의 이 인 일 읽 임 입 있 자 작 잘 잠 장 재 저 적 전 " +
    "절 점 정 제 조 족 존 좀 종 좋 주 준 줄 중 줘 지 직 진 질 집 짜 차 참 창 책 처 첫 청 체 " +
    "초 최 추 축 춤 치 친 카 커 코 큰 키 타 택 터 토 통 투 특 파 판 팔 패 퍼 편 표 풀 품 피 " +
    "하 학 한 할 함 합 항 해 핵 했 행 향 허 현 형 호 혹 혼 홈 홍 화 확 환 활 회 효 후 훈 휴 흐 흑 흔 흘 힘 " +
    "하고 그리고 보안 문제 우회 한글 영어 자동 전환 안녕 입력"
  ).split(" "));

  function detect(raw, korean) {
    if (englishWords.has(raw.toLowerCase()) || /^[A-Z]{2,}$/.test(raw)) return "en";
    if (koreanWords.has(korean)) return "ko";
    // Accept an unfamiliar word once two syllables form. A trailing initial
    // can belong to the next syllable while the user is still typing.
    return /^[가-힣]{2,}[ㄱ-ㅎ]?$/.test(korean) ? "ko" : "en";
  }

  const particles = new Set((
    "이 가 은 는 을 를 의 에 에서 에게 한테 께 께서 와 과 하고 이랑 랑 로 으로 " +
    "도 만 부터 까지 보다 처럼 만큼 마다 조차 마저 밖에 이나 나 이라도 라도 이든 든 " +
    "에는 에도 에만 에서는 에서도 에서만 에게는 에게도 한테는 한테도 께서는 " +
    "와는 과는 와도 과도 로는 으로는 로도 으로도 로만 으로만 부터는 까지는 까지도 만으로"
  ).split(" "));
  const maxParticleKeys = 5 * Math.max(...Array.from(particles, p => p.length));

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

  function candidate(raw, override = null) {
    const korean = compose(raw);
    const language = override || detect(raw, korean);
    if (language === "ko") return { language, text: korean, englishKeys: 0 };
    if (!override && !englishWords.has(raw.toLowerCase()) && !/^[A-Z]+$/.test(raw)) {
      // Check the longest particle first, so 에서는 stays together.
      for (let i = Math.max(1, raw.length - maxParticleKeys); i <= raw.length - 2; i++) {
        const suffix = raw.slice(i);
        // Shift in a particle is meaningful for ㄲ (까지, 께); uppercase stems
        // must not lose their last letter to an alternative lowercase reading.
        if (!/^[a-zR]+$/.test(suffix)) continue;
        const particle = compose(suffix);
        if (!particles.has(particle)) continue;
        const stem = raw.slice(0, i);
        if (plausibleStem(stem, suffix)) {
          return { language: "mixed", text: stem + particle, englishKeys: i };
        }
      }
    }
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
