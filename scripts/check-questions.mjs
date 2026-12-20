// 問題の質を自動で数える（npm run check:questions）
// ・正解だけが目立って長い問題（長さで答えが分かってしまう）
// ・言い換え版の不自然な語順（「〜。〜である」のような、ひっくり返した文）
// ・基本の形の誤り（選択肢3つ、正解の解説は空、など）
import fs from "fs";
const qs = JSON.parse(fs.readFileSync(new URL("../src/data/questions.json", import.meta.url)));
const awkward = /。.{1,25}(である|だからである|場合である|による|同じ)。?$|（[^）]*[のがもて]）$/;
let longest = 0, standout = [], odd = [], broken = [], careless = [];
// 常識だけで消せる「手抜き」なハズレ（「気にする必要はない」など）
const lazy = /(気にする必要|必要はほとんど|確認する必要はない|表示し直す必要はない|監視を減らしてよい|思い出して書け)/;
for (const q of qs) {
  const len = q.choices.map((c) => c.length);
  const a = len[q.answerIndex], others = len.filter((_, i) => i !== q.answerIndex);
  if (a === Math.max(...len)) longest++;
  if (a >= Math.max(...others) * 1.3) standout.push(q.id);
  for (const c of [...q.choices, ...(q.alt?.choices ?? [])]) if (awkward.test(c)) { odd.push(q.id); break; }
  if (q.choices.some((c, i) => i !== q.answerIndex && lazy.test(c))) careless.push(q.id);
  if (q.choices.length !== 3 || q.choiceNotes?.[q.answerIndex] !== "" || (q.alt && q.alt.choices.length !== 3)) broken.push(q.id);
}
console.log(`全${qs.length}問`);
console.log(`正解がいちばん長い：${longest}問（${Math.round((longest / qs.length) * 100)}%。3択なら33%前後が目安）`);
console.log(`正解だけが3割以上長い：${standout.length}問 ${standout.join(" ")}`);
console.log(`不自然な言い換えの疑い：${odd.length}問 ${odd.join(" ")}`);
console.log(`常識で消せるハズレの疑い：${careless.length}問 ${careless.join(" ")}`);
console.log(`形の誤り：${broken.length}問 ${broken.join(" ")}`);
if (broken.length) process.exit(1);
