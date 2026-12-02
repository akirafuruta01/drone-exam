import { useState } from "react";
import stats from "../data/licenseStats.json";
import { estimateHolders, fmt } from "./licenseEstimate";

/** 画面右上にいつも出す、一等・二等の保有者数（推定）。押すと根拠を表示する */
export default function LicenseCounter() {
  const [open, setOpen] = useState(false);
  const e = estimateHolders();
  const last = stats.published[stats.published.length - 1];
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="rounded-md bg-white/10 px-2 py-1 text-right text-[0.65rem] leading-tight hover:bg-white/20"
      >
        <span className="block">一等 約{fmt(e.first)}人</span>
        <span className="block">二等 約{fmt(e.second)}人</span>
        <span className="block text-[0.55rem] text-blue-200">推定 ⓘ</span>
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 space-y-2 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-700 shadow-xl">
          <p className="font-bold text-blue-950">ドローン国家資格の保有者数（推定）</p>
          <p>
            一等 約{fmt(e.first)}人・二等 約{fmt(e.second)}人（合計 約{fmt(e.total)}人）
          </p>
          <p>
            公表された数をもとに、今日までの増加を見込んで計算した推定です。正式な数ではありません。
          </p>
          <ul className="list-disc space-y-0.5 pl-4 text-slate-600">
            <li>
              {last.date.slice(0, 4)}年{Number(last.date.slice(5, 7))}月末：一等 {fmt(last.first)}件・二等 {fmt(last.second)}件
            </li>
            <li>{stats.anchor.label}</li>
            <li>その後は1か月に約{fmt(stats.monthlyGrowth)}人増える見込みで計算（一等は全体の約{Math.round(stats.firstRatio * 100)}%）</li>
          </ul>
          <p className="text-slate-500">
            出典：
            {stats.sources.map((s, k) => (
              <span key={s.url}>
                {k > 0 && "、"}
                <a href={s.url} target="_blank" rel="noreferrer" className="underline">
                  {s.name}
                </a>
              </span>
            ))}
          </p>
          <button onClick={() => setOpen(false)} className="w-full rounded bg-blue-900 py-1.5 font-bold text-white">
            閉じる
          </button>
        </div>
      )}
    </div>
  );
}
