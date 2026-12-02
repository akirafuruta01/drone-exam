import { useState } from "react";
import { Headphones, Newspaper } from "lucide-react";
import news from "../data/news.json";
import { EPISODES } from "./podcastList";
import { findQuestion } from "./questions";
import { categoryName } from "./types";

type Item =
  | { kind: "podcast"; date: string; episodes: { id: string; title: string; no: number }[] }
  | { kind: "drone"; date: string; title: string; body: string; source: string; url: string };

const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;

/** トップの下の方の「お知らせ・ニュース」：ポッドキャストの公開記事と、ドローン活用ニュース（新しい順） */
export default function NewsList({ onOpenPodcast }: { onOpenPodcast: (id: string) => void }) {
  const [more, setMore] = useState(false);
  const byDate = new Map<string, { id: string; title: string; no: number }[]>();
  EPISODES.forEach((e, k) => {
    if (!e.date) return;
    byDate.set(e.date, [...(byDate.get(e.date) ?? []), { id: e.id, title: e.title, no: k + 1 }]);
  });
  const items: Item[] = [
    ...[...byDate].map(([date, episodes]) => ({ kind: "podcast" as const, date, episodes })),
    ...(news as Omit<Extract<Item, { kind: "drone" }>, "kind">[]).map((n) => ({ ...n, kind: "drone" as const })),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.kind === "drone" ? -1 : 1));
  const shown = more ? items : items.slice(0, 5);

  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-bold text-blue-950">
        <Newspaper size={18} /> お知らせ・ニュース
      </h2>
      {shown.map((it) =>
        it.kind === "podcast" ? (
          <article key={`p-${it.date}`} className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="rounded bg-blue-100 px-1.5 py-0.5 font-bold text-blue-800">ポッドキャスト</span>
              {md(it.date)}
            </div>
            <p className="font-bold text-blue-950">
              {it.episodes.length === 1 ? `「${it.episodes[0].title}」を公開しました` : `ポッドキャスト${it.episodes.length}話を公開しました`}
            </p>
            <p className="leading-relaxed text-slate-600">
              難しい問題を、ドローンに詳しい人と初心者の会話で、2〜3分で解説します。途中で専門用語の説明も入ります。
            </p>
            <ul className="space-y-1">
              {it.episodes.map((e) => {
                const q = findQuestion(e.id);
                return (
                  <li key={e.id}>
                    <button onClick={() => onOpenPodcast(e.id)} className="flex items-center gap-1.5 text-left text-blue-800 underline">
                      <Headphones size={14} className="shrink-0" />
                      第{e.no}話「{e.title}」{q ? `（${categoryName(q.category)}）` : ""}
                    </button>
                  </li>
                );
              })}
            </ul>
          </article>
        ) : (
          <article key={`d-${it.date}-${it.title}`} className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">ドローン活用ニュース</span>
              {md(it.date)}
            </div>
            <p className="font-bold text-blue-950">{it.title}</p>
            <p className="leading-relaxed text-slate-700">{it.body}</p>
            <a href={it.url} target="_blank" rel="noreferrer" className="inline-block text-xs text-blue-800 underline">
              出典：{it.source}（元の記事を読む）
            </a>
          </article>
        ),
      )}
      {items.length > 5 && (
        <button onClick={() => setMore(!more)} className="w-full rounded-lg border border-slate-300 bg-white py-2 text-sm text-blue-900">
          {more ? "閉じる" : `もっと見る（全${items.length}件）`}
        </button>
      )}
    </section>
  );
}
