import { useState } from "react";
import { Headphones, Newspaper } from "lucide-react";
import news from "../data/news.json";
import { EPISODES } from "./podcastList";
import { findQuestion } from "./questions";
import { categoryName } from "./types";
import { useOnline } from "./online";

type Item = { kind: "drone"; date: string; title: string; body: string; source: string; url: string };

const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;

/** トップの下の方の「お知らせ・ニュース」：一番上にポッドキャストの記事（話がどんどんたまる）、その下にドローン活用ニュース（新しい順） */
export default function NewsList({
  onOpenPodcast,
  onOpenLibrary,
}: {
  onOpenPodcast: (id: string) => void;
  onOpenLibrary: () => void;
}) {
  const [more, setMore] = useState(false);
  const online = useOnline();
  const episodes = EPISODES.map((e, k) => ({ ...e, no: k + 1 })).reverse(); // 新しい順
  const latestDate = episodes.find((e) => e.date)?.date ?? "";
  const items: Item[] = (news as Omit<Item, "kind">[])
    .map((n) => ({ ...n, kind: "drone" as const }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const shown = more ? items : items.slice(0, 5);

  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-bold text-blue-950">
        <Newspaper size={18} /> お知らせ・ニュース
      </h2>

      {episodes.length > 0 && (
        <article className="space-y-3 rounded-lg border-2 border-blue-200 bg-white p-4 text-sm shadow-sm">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="rounded bg-blue-100 px-1.5 py-0.5 font-bold text-blue-800">ポッドキャスト</span>
            {latestDate && <span>最新：{md(latestDate)}</span>}
          </div>
          <p className="font-bold text-blue-950">🎧 解説ポッドキャスト　毎朝7時に1話ずつ増えます（全{episodes.length}話）</p>
          <p className="leading-relaxed text-slate-600">
            難しい問題を、ドローンに詳しい人と初心者の会話で、2〜3分で解説します。途中で専門用語の説明も入ります。
          </p>
          <ul className="space-y-1.5">
            {episodes.slice(0, 5).map((e) => {
              const q = findQuestion(e.id);
              return (
                <li key={e.id}>
                  <button onClick={() => onOpenPodcast(e.id)} className="flex items-start gap-1.5 text-left text-blue-800">
                    <Headphones size={14} className="mt-1 shrink-0" />
                    <span>
                      {e.date === latestDate && (
                        <span className="mr-1 rounded bg-amber-500 px-1 text-[0.65rem] font-bold text-white">NEW</span>
                      )}
                      <span className="underline">
                        第{e.no}話「{e.title}」
                      </span>
                      <span className="ml-1 text-xs text-slate-500">
                        {q ? categoryName(q.category) : ""}
                        {e.date ? `・${md(e.date)}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button onClick={onOpenLibrary} className="w-full rounded-lg border border-blue-300 py-2 text-sm font-bold text-blue-900">
            すべて見る（全{episodes.length}話）
          </button>
        </article>
      )}

      {shown.map((it) => (
        <article key={`d-${it.date}-${it.title}`} className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">ドローン活用ニュース</span>
            {md(it.date)}
          </div>
          <p className="font-bold text-blue-950">{it.title}</p>
          <p className="leading-relaxed text-slate-700">{it.body}</p>
          <a
            href={it.url}
            target="_blank"
            rel="noreferrer"
            className={`inline-block text-xs text-blue-800 underline ${online ? "" : "need-net"}`}
          >
            出典：{it.source}（元の記事を読む{online ? "" : "・ネット接続時のみ"}）
          </a>
        </article>
      ))}
      {items.length > 5 && (
        <button onClick={() => setMore(!more)} className="w-full rounded-lg border border-slate-300 bg-white py-2 text-sm text-blue-900">
          {more ? "閉じる" : `ニュースをもっと見る（全${items.length}件）`}
        </button>
      )}
    </section>
  );
}
