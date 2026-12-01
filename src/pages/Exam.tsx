import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { CheckCircle2, Clock, Flag, XCircle } from "lucide-react";
import { findQuestion } from "../lib/questions";
import type { ExamState, Store } from "../lib/storage";
import { categoryName } from "../lib/types";
import OriginMark from "../lib/OriginMark";
import { ChoiceNote, TermsMemo } from "../lib/QuestionParts";
import AnswerInput, { ANSWER_MODES, hashOf, type AnswerMode } from "../lib/AnswerInput";
import { usePageBackground } from "../lib/background";
import Podcast from "../lib/Podcast";
import { useAltFor, variationSeed, worded } from "../lib/wording";
import { PODCAST_EVENT } from "../lib/Podcast";
import { randomAnim } from "../lib/anim";
import { QuitButton } from "../lib/AutoAdvance";

interface Props {
  store: Store;
  setStore: Dispatch<SetStateAction<Store>>;
  onFinish: (exam: ExamState) => void;
  onQuit: () => void;
}


export default function Exam({ store, setStore, onFinish, onQuit }: Props) {
  const exam = store.exam!;
  const [now, setNow] = useState(Date.now());
  const paused = !!exam.pausedAt;
  const left = Math.max(0, Math.ceil((exam.endsAt - (exam.pausedAt ?? now)) / 1000));

  // ポッドキャストを再生している間は、残り時間を止める
  useEffect(() => {
    const pause = () =>
      setStore((s) => (s.exam && !s.exam.pausedAt ? { ...s, exam: { ...s.exam, pausedAt: Date.now() } } : s));
    const resume = () =>
      setStore((s) =>
        s.exam?.pausedAt
          ? { ...s, exam: { ...s.exam, endsAt: s.exam.endsAt + (Date.now() - s.exam.pausedAt), pausedAt: null } }
          : s,
      );
    const onPodcast = (e: Event) => ((e as CustomEvent<boolean>).detail ? pause() : resume());
    resume(); // アプリを閉じる前に止めたままだった場合は、ここから再開する
    window.addEventListener(PODCAST_EVENT, onPodcast);
    return () => window.removeEventListener(PODCAST_EVENT, onPodcast);
  }, [setStore]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // 時間切れで自動採点
  useEffect(() => {
    if (left === 0 && !paused) onFinish(exam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const update = (patch: Partial<ExamState>) => setStore({ ...store, exam: { ...exam, ...patch } });
  const { items, answers, flags, current } = exam;
  const base = findQuestion(items[current].id)!;
  const q = worded(base, useAltFor(base, current), variationSeed(base, current));
  const order = items[current].order;
  const unanswered = answers.filter((a) => a === null).length;
  // すぐ解説を出す設定なら、答えた問題は答えを変えられないようにする
  const instant = store.settings.examInstantFeedback;
  const shown = instant && answers[current] !== null;
  const ok = answers[current] === q.answerIndex;
  // 背景と答え方は、問題ごとに決まる（開き直しても同じ）
  const seed = hashOf(`${q.id}-${current}`);
  usePageBackground(seed);
  const mode: AnswerMode = store.settings.varyAnswerMode ? ANSWER_MODES[seed % ANSWER_MODES.length] : "tap";
  // 問題が変わったら、ページの上から表示し、毎回ちがうアニメーションで出す
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [exam.current]);
  // すぐ解説を出す設定のときだけ、不正解だった問題から移ったらページをめくる動きにする
  const prevIndex = useRef(exam.current);
  const anim = useMemo(() => {
    const prev = prevIndex.current;
    prevIndex.current = exam.current;
    const prevQ = prev !== exam.current ? findQuestion(exam.items[prev].id) : undefined;
    const wrong =
      !!prevQ && store.settings.examInstantFeedback && exam.answers[prev] !== null && exam.answers[prev] !== prevQ.answerIndex;
    return randomAnim(wrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam.current]);

  const choose = (orig: number) => update({ answers: answers.map((a, k) => (k === current ? orig : a)) });

  // 全問に答えたら、数秒後に自動で採点する（「見直し」の印がある場合や、再生中・「止める」を押した場合は進まない）
  const allAnswered = unanswered === 0;
  const flagged = flags.some(Boolean);
  const [hold, setHold] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const latest = useRef(exam);
  latest.current = exam;
  const autoGo = allAnswered && !flagged && !paused && !hold;
  useEffect(() => {
    if (!autoGo) {
      setCountdown(null);
      return;
    }
    let n = store.settings.examInstantFeedback ? 5 : 3;
    setCountdown(n);
    const t = window.setInterval(() => {
      n -= 1;
      setCountdown(n);
      if (n <= 0) {
        window.clearInterval(t);
        onFinish(latest.current);
      }
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoGo]);

  const finish = () => {
    const msg = unanswered
      ? `未解答が ${unanswered} 問あります。採点しますか？`
      : "採点しますか？";
    if (window.confirm(msg)) onFinish(exam);
  };

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between bg-white/80 px-4 py-2 backdrop-blur">
        <span className={`flex items-center gap-1 text-lg font-bold ${left < 300 ? "text-red-600" : "text-blue-950"}`}>
          <Clock size={20} /> 残り {mm}:{ss}
          {paused && <span className="ml-1 rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">⏸ 再生中は停止</span>}
        </span>
        <div className="flex gap-2">
          <QuitButton
            label="中断"
            onClick={() => {
              if (window.confirm("試験を中断してトップへ戻りますか？（トップの「続きから再開」で戻れます）")) onQuit();
            }}
          />
          <button onClick={finish} className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-bold text-white">
            採点する
          </button>
        </div>
      </div>

      {allAnswered && (
        <div className="flex items-center justify-between gap-3 rounded-lg border-2 border-green-500 bg-green-50 p-3 text-sm" role="status">
          <span className="font-bold text-green-800">
            {countdown !== null
              ? `全問回答しました。${countdown}秒後に採点します`
              : flagged
                ? "全問回答しました。「見直し」の印がある問題を確認して、採点してください"
                : "全問回答しました。準備ができたら採点してください"}
          </span>
          {countdown !== null ? (
            <button onClick={() => setHold(true)} className="shrink-0 rounded-md border border-green-700 px-3 py-1.5 font-bold text-green-800">
              解説を読む（止める）
            </button>
          ) : (
            <button onClick={() => onFinish(exam)} className="shrink-0 rounded-md bg-green-700 px-3 py-1.5 font-bold text-white">
              採点する
            </button>
          )}
        </div>
      )}

      <div className="gap-6 md:flex">
        <div key={current} className={`flex-1 space-y-4 ${anim}`}>
          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-blue-700">
                問{current + 1} / {items.length}・{categoryName(q.category)}
              </span>
              {!q.verified && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">教則と未照合</span>
              )}
            </div>
            <p className="font-semibold leading-relaxed">
              <OriginMark q={q} />
              {q.question}
            </p>
            <TermsMemo q={q} />
          </div>

          {instant && !shown && (
            <AnswerInput key={current} q={q} order={order} mode={mode} onAnswer={choose} />
          )}

          <div className={instant && !shown ? "hidden" : "space-y-2"}>
            {order.map((orig, n) => {
              const sel = answers[current] === orig;
              let style = sel ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white";
              if (shown && orig === q.answerIndex) style = "border-green-500 bg-green-50";
              else if (shown && sel) style = "border-red-500 bg-red-50";
              return (
                <label
                  key={orig}
                  className={`flex gap-3 rounded-lg border-2 p-4 ${shown ? "" : "cursor-pointer"} ${style}`}
                >
                  <input
                    type="radio"
                    name={`q${current}`}
                    checked={sel}
                    disabled={shown}
                    onChange={() => choose(orig)}
                    className="mt-1"
                  />
                  <span className="font-bold text-blue-900">{n + 1}</span>
                  <span>
                    {q.choices[orig]}
                    {shown && <ChoiceNote q={q} orig={orig} />}
                  </span>
                </label>
              );
            })}
          </div>

          {shown && (
            <div className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
              <div className={`flex items-center gap-2 font-bold ${ok ? "text-green-600" : "text-red-600"}`}>
                {ok ? <CheckCircle2 size={20} /> : <XCircle size={20} />} {ok ? "正解" : "不正解"}
              </div>
              <p className="text-sm leading-relaxed">{q.explanation}</p>
              <p className="text-xs text-slate-500">参照：{q.reference}</p>
              <Podcast q={q} />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={flags[current]}
              onChange={(e) => update({ flags: flags.map((f, k) => (k === current ? e.target.checked : f)) })}
            />
            <Flag size={16} className="text-amber-500" /> あとで見直す
          </label>

          <div className="flex gap-3">
            <button
              disabled={current === 0}
              onClick={() => update({ current: current - 1 })}
              className="flex-1 rounded-lg border border-blue-900 py-3 font-bold text-blue-900 disabled:opacity-40"
            >
              前の問題
            </button>
            <button
              disabled={current === items.length - 1}
              onClick={() => update({ current: current + 1 })}
              className="flex-1 rounded-lg bg-blue-900 py-3 font-bold text-white disabled:opacity-40"
            >
              次の問題
            </button>
          </div>
        </div>

        <aside className="mt-6 md:mt-0 md:w-56">
          <div className="rounded-lg bg-white p-3 shadow-sm">
            <div className="mb-2 text-sm font-bold text-blue-950">問題一覧</div>
            <div className="grid grid-cols-5 gap-1.5">
              {items.map((_, k) => {
                let c = "bg-white border-slate-300 text-slate-600";
                if (answers[k] !== null) c = "bg-blue-900 border-blue-900 text-white";
                if (flags[k]) c = "bg-amber-400 border-amber-400 text-white";
                return (
                  <button
                    key={k}
                    onClick={() => update({ current: k })}
                    className={`h-9 rounded border text-sm font-bold ${c} ${k === current ? "ring-2 ring-blue-400 ring-offset-1" : ""}`}
                  >
                    {k + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 space-y-1 text-xs text-slate-600">
              <Legend c="bg-blue-900" t="解答済み" />
              <Legend c="bg-white border border-slate-300" t="未解答" />
              <Legend c="bg-amber-400" t="見直し" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Legend({ c, t }: { c: string; t: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`inline-block h-3 w-3 rounded ${c}`} /> {t}
    </div>
  );
}
