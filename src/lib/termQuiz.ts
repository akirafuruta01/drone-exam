/**
 * 「学科試験に詳しくなるモード」の問題を、用語集からその場で組み立てる。
 * 同じ出題（型・用語・選択肢の組合せ）は、1日に1回しか出さない。
 */
import TERMS from "../data/terms.json";
import { mutate } from "./distractor";
import type { CategoryId, Question } from "./types";

interface Term {
  term: string;
  abbr?: string;
  group: string;
  cat: string;
  meaning: string;
  scene?: string;
  facts?: string[];
}
const terms = TERMS as Term[];
type Rand = () => number;
const R: Rand = Math.random;
const pick = <T,>(list: readonly T[]) => list[Math.floor(R() * list.length)];
const shuffled = <T,>(list: readonly T[]) => [...list].sort(() => R() - 0.5);
/** 同じ分野の用語。説明の終わり方が似ているもの（「〜センサ」「〜風」など）を優先して、まぎらわしくする */
const mates = (t: Term) => {
  const tail = t.meaning.slice(-2);
  const same = terms.filter((x) => x.group === t.group && x.term !== t.term);
  return [...shuffled(same.filter((x) => x.meaning.endsWith(tail))), ...shuffled(same.filter((x) => !x.meaning.endsWith(tail)))];
};
const label = (t: Term) => (t.abbr && !t.abbr.startsWith(t.term) && /^[A-Z]/.test(t.term) ? `${t.term}（${t.abbr}）` : t.term);

// ---- 1日1回の管理 ----
const SEEN = "drone-exam:termSeen";
const today = () => new Date().toLocaleDateString("sv-SE");
function loadSeen(): Set<string> {
  try {
    const s = JSON.parse(localStorage.getItem(SEEN) ?? "{}");
    return new Set(s.date === today() ? s.sigs : []);
  } catch {
    return new Set();
  }
}
function saveSeen(sigs: Set<string>) {
  try {
    localStorage.setItem(SEEN, JSON.stringify({ date: today(), sigs: [...sigs] }));
  } catch {
    /* 保存できなくても続ける */
  }
}

interface Draft {
  kind: string;
  t: Term;
  question: string;
  choices: string[];
  answer: number;
  notes: string[];
  explanation: string;
}

/** 正解を先頭に置いた3つの選択肢を、並べ替えた形にする */
function arrange(kind: string, t: Term, question: string, items: { text: string; note: string }[], explanation: string): Draft {
  const mixed = shuffled(items.map((x, i) => ({ ...x, ans: i === 0 })));
  return { kind, t, question, choices: mixed.map((x) => x.text), answer: mixed.findIndex((x) => x.ans), notes: mixed.map((x) => (x.ans ? "" : x.note)), explanation };
}
const wrongTerm = (x: Term) => ({ text: x.term, note: `誤り。「${x.term}」は、${x.meaning}のことです。` });
const wrongMeaning = (x: Term) => ({ text: x.meaning, note: `誤り。これは「${x.term}」の説明です。` });
const basic = (t: Term) => `「${label(t)}」とは、${t.meaning}のことです。`;

/** 出題の型（どれも3択） */
const KINDS: ((t: Term) => Draft | null)[] = [
  // 説明 → 用語
  (t) => {
    const m = mates(t).slice(0, 2);
    if (m.length < 2) return null;
    const q = pick([`「${t.meaning}」を表す用語はどれか。`, `次の説明に当てはまる用語として、正しいものはどれか。\n${t.meaning}`, `${t.meaning}。これを何というか。`]);
    return arrange("m2t", t, q, [{ text: t.term, note: "" }, ...m.map(wrongTerm)], basic(t));
  },
  // 用語 → 説明
  (t) => {
    const m = mates(t).slice(0, 2);
    if (m.length < 2) return null;
    const q = pick([`「${label(t)}」の説明として、正しいものはどれか。`, `「${label(t)}」とは何か。最も適切なものを選べ。`, `次のうち、「${label(t)}」を正しく説明しているものはどれか。`]);
    return arrange("t2m", t, q, [{ text: t.meaning, note: "" }, ...m.map(wrongMeaning)], basic(t));
  },
  // 場面 → 用語（専門用語を前提にした問題）
  (t) => {
    if (!t.scene) return null;
    const m = mates(t).slice(0, 2);
    if (m.length < 2) return null;
    const q = pick([`次の場面に最も関係の深い用語はどれか。\n${t.scene}`, `${t.scene}。この場面を説明する用語として、最も適切なものはどれか。`]);
    return arrange("scene", t, q, [{ text: t.term, note: "" }, ...m.map(wrongTerm)], `${basic(t)}（場面：${t.scene}）`);
  },
  // 略語 → 正式名称
  (t) => {
    if (!t.abbr || !/^[A-Z]/.test(t.abbr)) return null;
    const others = shuffled(terms.filter((x) => x.abbr && /^[A-Z]/.test(x.abbr) && x.term !== t.term)).slice(0, 2);
    const q = pick([`「${t.term}」は何の略か。`, `略語「${t.term}」の元になった英語として、正しいものはどれか。`]);
    return arrange("abbr", t, q, [{ text: t.abbr, note: "" }, ...others.map((x) => ({ text: x.abbr!, note: `誤り。これは「${x.term}」の元の英語です。` }))], `「${t.term}」は ${t.abbr} の略で、${t.meaning}のことです。`);
  },
  // 用語と説明の組合せで、誤っているもの
  (t) => {
    const m = mates(t).slice(0, 2);
    if (m.length < 2) return null;
    const [a, b] = m;
    const q = pick([`用語とその説明の組合せとして、誤っているものはどれか。`, `次の組合せのうち、誤っているものを1つ選べ。`]);
    return arrange("pair", t, q, [
      { text: `${t.term}：${a.meaning}`, note: "" },
      { text: `${a.term}：${a.meaning}`, note: "正しい組合せなので、この問題の答えではありません。" },
      { text: `${b.term}：${b.meaning}`, note: "正しい組合せなので、この問題の答えではありません。" },
    ], `「${t.term}」は${t.meaning}のことです。「${a.meaning}」は「${a.term}」の説明です。`);
  },
  // 用語についての文（一か所だけ変えた引っかけ2つと比べる）
  (t) => {
    if (!t.facts?.length) return null;
    const f = pick(t.facts);
    const w1 = mutate(f, R);
    let w2 = mutate(f, R);
    for (let k = 0; k < 5 && (!w2 || w2.text === w1?.text); k++) w2 = mutate(f, R);
    if (!w1 || !w2 || w1.text === w2.text) return null;
    const q = pick([`「${label(t)}」について、正しいものはどれか。`, `次のうち、「${label(t)}」に関する記述として正しいものはどれか。`]);
    return arrange("fact", t, q, [{ text: f, note: "" }, w1, w2], `${basic(t)}${f}。`);
  },
];

const CAT: Record<string, CategoryId> = { rules: "rules", system: "system", operation: "operation", risk: "risk" };

/** n問を組み立てる（今日すでに出した組合せは避ける） */
export function makeTermQuiz(n: number): Question[] {
  const seen = loadSeen();
  const out: Question[] = [];
  const used = new Set<string>();
  for (let tries = 0; out.length < n && tries < n * 40; tries++) {
    const d = pick(KINDS)(pick(terms));
    if (!d) continue;
    const sig = `${d.kind}|${d.t.term}|${[...d.choices].sort().join("/")}`;
    if (seen.has(sig) || used.has(d.t.term)) continue;
    seen.add(sig);
    used.add(d.t.term);
    out.push({
      id: `t_${d.kind}_${d.t.term}`,
      category: CAT[d.t.cat] ?? "system",
      origin: "general",
      generated: true,
      question: d.question,
      choices: d.choices as Question["choices"],
      answerIndex: d.answer,
      explanation: d.explanation,
      reference: "用語集（教則の外の一般的な知識も含む）",
      verified: false,
      verifiedAt: null,
      sourceVersion: null,
      choiceNotes: d.notes,
    });
  }
  saveSeen(seen);
  return out;
}
export const TERM_COUNT = terms.length;
