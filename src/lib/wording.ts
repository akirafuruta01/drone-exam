import { hashOf } from "./AnswerInput";
import type { Question } from "./types";
import { seededRandom, varyText } from "./vary";
import { asksForCorrect, mutate } from "./distractor";

/** 言い換え版の文章で出すかどうか（およそ50%）。模擬試験と結果画面で同じになるよう、問題と順番から決める */
export const useAltFor = (q: Question, index: number) => !!q.alt && hashOf(`alt-${q.id}-${index}`) % 2 === 1;

/** 言い換え版を使う場合は、問題文と選択肢を差し替えた問題を返す（正解の位置や解説は同じ） */
export function worded(q: Question, useAlt: boolean, seed?: number): Question {
  if (seed === undefined) return useAlt && q.alt ? { ...q, question: q.alt.question, choices: q.alt.choices } : q;
  const r = seededRandom(seed);
  // 材料があれば、半分くらいは聞き方の向きと選択肢の文を組み直す
  let base = q.pool && r() < 0.5 ? fromPool(q, q.pool, r) : useAlt && q.alt ? { ...q, question: q.alt.question, choices: q.alt.choices } : q;
  // ハズレの選択肢を1つ、その場で作った引っかけに差し替える（正しいものを選ぶ問題だけ）
  if (!q.generated && asksForCorrect(base.question) && r() < 0.6) base = withFreshDistractor(base, r);
  // さらに、出題のたびに言い回しを少し変える
  return {
    ...base,
    question: varyText(base.question, r, true),
    choices: base.choices.map((c) => varyText(c, r)) as Question["choices"],
  };
}

/** 模擬試験と結果画面で同じ言い回しにするための数 */
export const variationSeed = (q: Question, index: number) => hashOf(`vary-${q.id}-${index}`);

const NOT_ANSWER = "正しい記述なので、この問題の答えではありません。";

/** 材料から「正しいものを選ぶ」か「誤っているものを選ぶ」問題を組み立てる（正解の位置は表示時にシャッフル） */
function fromPool(q: Question, pool: NonNullable<Question["pool"]>, r: () => number): Question {
  const take = <T,>(list: T[], n: number) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
  };
  const neg = r() < 0.5;
  const items = neg
    ? [{ text: take(pool.wrong, 1)[0].text, note: "", ans: true }, ...take(pool.right, 2).map((x) => ({ text: x.text, note: NOT_ANSWER + (x.note ?? ""), ans: false }))]
    : [{ text: take(pool.right, 1)[0].text, note: "", ans: true }, ...take(pool.wrong, 2).map((x) => ({ text: x.text, note: x.note, ans: false }))];
  const mixed = take(items, 3);
  return {
    ...q,
    question: neg ? pool.neg : pool.pos,
    choices: mixed.map((x) => x.text) as Question["choices"],
    answerIndex: mixed.findIndex((x) => x.ans),
    choiceNotes: mixed.map((x) => x.note),
  };
}

/** 正解の文を一か所だけ変えた誤りの文を作り、ハズレの選択肢の1つと入れ替える */
function withFreshDistractor(q: Question, r: () => number): Question {
  const m = mutate(q.choices[q.answerIndex], r);
  if (!m || q.choices.includes(m.text)) return q;
  const wrongs = [0, 1, 2].filter((i) => i !== q.answerIndex);
  const k = wrongs[Math.floor(r() * wrongs.length)];
  const choices = [...q.choices] as Question["choices"];
  const notes = [...(q.choiceNotes ?? ["", "", ""])];
  choices[k] = m.text;
  notes[k] = m.note;
  return { ...q, choices, choiceNotes: notes };
}
