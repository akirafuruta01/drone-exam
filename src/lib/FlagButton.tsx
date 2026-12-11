import { useState } from "react";
import { clearFlags, isFlagged, loadFlags, toggleFlag } from "./flags";

/** 解説の下に出す「この問題イマイチ」ボタン */
export default function FlagButton({ id, text }: { id: string; text: string }) {
  const [on, setOn] = useState(() => isFlagged(id));
  return (
    <button
      onClick={() => setOn(toggleFlag(id, text))}
      className={`w-full rounded-lg border py-2 text-sm ${on ? "border-amber-500 bg-amber-50 font-bold text-amber-800" : "border-slate-300 text-slate-500"}`}
    >
      {on ? "👎 イマイチの印を付けました（もう一度押すと外す）" : "👎 この問題イマイチ（あとで直します）"}
    </button>
  );
}

/** 印を付けた問題の一覧（コピーしてチャットに貼れば、まとめて直せる） */
export function FlagList() {
  const [flags, setFlags] = useState(loadFlags);
  const [copied, setCopied] = useState(false);
  const text = flags.map((f) => `${f.id}：${f.text}`).join("\n");
  return (
    <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
      <h2 className="font-bold text-blue-950">👎 イマイチの印を付けた問題（{flags.length}問）</h2>
      {flags.length === 0 ? (
        <p className="text-sm text-slate-500">練習モードで答えたあと、「この問題イマイチ」を押すとここに並びます。</p>
      ) : (
        <>
          <ul className="space-y-1 text-sm">
            {flags.map((f) => (
              <li key={f.id}>
                <span className="font-bold">{f.id}</span> {f.text}
              </li>
            ))}
          </ul>
          <button
            onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
            className="w-full rounded-lg bg-blue-900 py-3 font-bold text-white"
          >
            {copied ? "コピーしました。チャットに貼ってください" : "一覧をコピー（チャットに貼ると直します）"}
          </button>
          <button
            onClick={() => {
              if (!window.confirm("印をすべて外しますか？")) return;
              clearFlags();
              setFlags([]);
            }}
            className="text-sm text-red-600"
          >
            印をすべて外す
          </button>
        </>
      )}
    </section>
  );
}
