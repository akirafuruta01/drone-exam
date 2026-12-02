import { useState } from "react";
import { Headphones, X } from "lucide-react";
import { LATEST } from "./podcastList";

const KEY = "drone-exam:newsClosed";

/** トップの一番上のお知らせ：いちばん新しいポッドキャスト。× で閉じると、次の新しい話が出るまで出さない */
export default function NewsBar({ onOpen }: { onOpen: (id: string) => void }) {
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(KEY) ?? "";
    } catch {
      return "";
    }
  });
  const latest = LATEST;
  if (!latest || closed === latest.id) return null;
  const m = Number(latest.date.slice(5, 7));
  const d = Number(latest.date.slice(8, 10));
  const close = () => {
    try {
      localStorage.setItem(KEY, latest.id);
    } catch {
      /* 保存できなくても閉じる */
    }
    setClosed(latest.id);
  };
  return (
    <div className="flex items-stretch overflow-hidden rounded-lg border border-amber-300 bg-amber-50 shadow-sm" role="status">
      <button onClick={() => onOpen(latest.id)} className="flex flex-1 items-start gap-2 p-3 text-left">
        <Headphones size={18} className="mt-0.5 shrink-0 text-amber-700" />
        <span className="text-sm leading-relaxed text-slate-800">
          <span className="mr-2 rounded bg-amber-500 px-1.5 py-0.5 text-xs font-bold text-white">NEW</span>
          <span className="text-xs text-slate-500">
            {m}月{d}日
          </span>
          <br />
          「{latest.title}」のポッドキャストがリリースされました
          <span className="ml-1 font-bold text-amber-700">聞く ›</span>
        </span>
      </button>
      <button onClick={close} aria-label="お知らせを閉じる" className="px-3 text-slate-400 hover:text-slate-700">
        <X size={18} />
      </button>
    </div>
  );
}
