"use strict";

// Input is the same pair of general frequency lists as build-words.js.
// Neither the evaluation sentences nor any user's input is needed.
const { encode } = require("./replay-keys");

// The 27th symbol is a word boundary. Cap the log odds so one rare pair
// cannot outweigh all of the other pairs in a word.
function withKeyPairs(source, frequency) {
  const table = {};
  for (const lang of ["ko", "en"]) {
    const counts = new Float64Array(27 * 27).fill(1);
    let total = 0;
    for (const [word, zipf] of frequency[lang]) {
      if (zipf < 2.5 || word.length > 18) continue;
      const keys = Array.from(word, encode).join("").toLowerCase();
      if (keys.length < 2) continue;
      const weight = 10 ** ((zipf - 2.5) * 0.3);
      let previous = 26;
      for (let i = 0; i <= keys.length; i++) {
        const next = i === keys.length ? 26 : keys.charCodeAt(i) - 97;
        counts[previous * 27 + next] += weight;
        total += weight;
        previous = next;
      }
    }
    if (!total) throw new Error("Both English and Korean word frequencies are required");
    table[lang] = counts.map(count => count / total);
  }
  const values = Array.from(table.en, (p, i) => {
    const bits = Math.log2(p / table.ko[i]);
    return Math.max(-7, Math.min(7, Math.round(bits)));
  });
  const rows = [];
  for (let i = 0; i < values.length; i += 27)
    rows.push("    " + values.slice(i, i + 27).map(v => String(v).padStart(2)).join(", ") + ",");
  const marker = /(  const keyPairs = new Int8Array\(\[\n)[^]*?(  \]\);)/;
  if (!marker.test(source)) throw new Error("Missing key pairs table");
  return source.replace(marker, (_, start, end) => start + rows.join("\n") + "\n" + end);
}

// Store only the very common prefixes where a provisional display would
// disagree with the most likely continuation. A complete competing word
// counts extra. This affects preedit only, never the committed spelling.
function previewPrefixes(frequency, { TypingSession }) {
  const counts = { en: new Map(), ko: new Map() };
  const result = { en: [], ko: [], afterEnglish: [], afterHangul: [] };
  const session = new TypingSession();
  function display(keys, history = "") {
    session.reset();
    session.history = history;
    let previous, current;
    for (const key of keys) {
      previous = current;
      current = session.press(key);
    }
    return { previous, current };
  }
  for (const lang of ["ko", "en"]) {
    for (const [word, zipf] of frequency[lang]) {
      if (zipf < 2.5) continue;
      const keys = Array.from(word, encode).join("");
      const weight = 10 ** ((zipf - 5) * 0.75);
      for (let n = 2; n <= Math.min(6, keys.length); n++) {
        const prefix = keys.slice(0, n);
        if (!/^[a-z]+$/.test(prefix)) break;
        let entry = counts[lang].get(prefix);
        if (!entry) counts[lang].set(prefix, entry = { all: 0, whole: 0 });
        entry.all += weight;
        if (n === keys.length) entry.whole += weight;
      }
    }
  }
  for (const [lang, other] of [["ko", "en"], ["en", "ko"]]) {
    for (const [keys, { all }] of counts[lang]) {
      if (all < 0.25) continue;
      const rival = counts[other].get(keys) || { all: 0, whole: 0 };
      const competing = rival.all + 2 * rival.whole;
      const dominant = all >= 1 && all >= 8 * (competing + 0.15);
      const { previous, current } = display(keys);
      if (lang === "ko") {
        // A weakly contested Korean prefix can keep a syllable visible
        // until the next vowel. Require a Korean context for closer calls.
        const rare = rival.whole < 0.04 && rival.all < 0.15 && all >= 2.5 * (competing + 0.08);
        if ((dominant || rare) && rival.whole < 0.05 && current.language === "en" && previous.language === "ko") {
          result.ko.push(keys);
        } else if (all >= 0.5 && all >= 1.5 * (competing + 0.08) && rival.whole < 0.5) {
          const continued = display(keys, "k");
          if (continued.current.language === "en" && continued.previous.language === "ko")
            result.afterHangul.push(keys);
        }
      } else if (dominant && rival.whole < 1 && current.language !== "en" && /[가-힣]/.test(current.text)) {
        result.en.push(keys);
      } else if (all >= 2 && 6 * all >= competing && current.text !== keys && !/^(.)\1+$/.test(keys)) {
        // Short English beginnings like wh or tr also spell a complete
        // Korean syllable or chat initials. Keep them after English only.
        result.afterEnglish.push(keys);
      }
    }
  }
  return result;
}

module.exports = { withKeyPairs, previewPrefixes };
