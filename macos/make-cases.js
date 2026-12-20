// Write self-test lines (keys, tab, text) with the result of the shared engine,
// so that the macOS bridge is compared with the Linux behavior.
"use strict";
const { TypingSession } = require("../dubeolsik.js");
const F2 = "\x02", BS = "\x08";
const lines = `dkssudgktpdy dhsmfdms skfTlrk whgspdy
rm -rf b
du -sh x
djal -aus
rm - tkfka
ghcr.io/thsi qkerl
Fkeys tjfwjd
wlan0 tjfwjd
GitHubdptj to thtlr
naver.com/gksrmf dkssud
dlrj vmfhwprxmfmf main branchdp merge gotdj
Dockerfile tnwjdgkrh docker build ehfuqhktj
so vhs
so vhs toRldi
Let's go home and write some code
sorkk API zlfmf 10mmfh tjfwjdgoTdj
10mmrkxek
dkssud ㅋㅋ
zzzz wlsWk dnRuTek
ㅎㅎ
dlrj go${F2} test
go ${F2}tjdrhd
dkssudg${BS}gktpdy
go${BS}${BS}go
rP${BS}rPths
the quick brown fox jumps over the lazy dog
https://github.com/torvalds/linux ckarh
user@example.com dmfh qhsoTek
React hookdmf Tjtj stateks rhksflgo
v1.1.0 release notes wkrtjd
rmfjsep dho dks ehla?
snrnsk "Claude"fmf Tmf tn dlTek.
(Hello) dkssud! dhsmf 3tl ghldml
2026sus 12dnjf 17dlf
Ehrqhrdlfkd EKrdl`.split("\n").filter(line => !/[ㄱ-ㅎ]/.test(line));
for (const line of lines) {
  const session = new TypingSession();
  let text = "";
  for (const key of line) {
    const shift = /[A-Z]/.test(key);
    const action = key === F2 ? "toggle" : key === BS ? "backspace" : key === " " ? "space" :
      /\d/.test(key) ? "0" : /[-a-z.,!?~;:/@_^]/i.test(key) ? key : "break";
    const visible = Boolean(session.shownText);
    const length = session.previousLength;
    const back = action === "toggle" || action === "backspace";
    const known = (action === "space" && visible) || (back && !visible && length > 0 && text.length >= length);
    const result = session.pressPreedit(action, known ? text.length : -1,
      known && back ? text.slice(-length) : "", shift);
    if (result.remove) text = text.slice(0, -result.remove);
    text += result.commit;
    session.shownText = result.text;
    if (!result.handled) text = key === BS ? text.slice(0, -1) : key === F2 ? text : text + key;
  }
  text += session.pressPreedit("break").commit;
  console.log(line + "\t" + text);
}
