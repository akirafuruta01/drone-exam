import { useEffect, useRef, useState } from "react";
import { Headphones } from "lucide-react";
import { PODCAST_EVENT } from "../lib/Podcast";
import { findQuestion } from "../lib/questions";
import { categoryName } from "../lib/types";
import { EPISODES } from "../lib/podcastList";
import { setNowPlaying } from "../lib/mediaSession";
import EpisodeAudio from "../lib/EpisodeAudio";
import { saveEpisode, useSavedEpisodes } from "../lib/podcastCache";
import { useOnline } from "../lib/online";

interface Script {
  id: string;
  title: string;
  lines: [string, string][];
}

// 台本（podcast/scripts/*.json）をまとめて読み込む
const scripts = Object.values(
  import.meta.glob<Script>("../../podcast/scripts/*.json", { eager: true, import: "default" }),
);
const byId = new Map(scripts.map((s) => [s.id, s]));
const episodes = EPISODES.map((ep) => ({ ...ep, q: findQuestion(ep.id), script: byId.get(ep.id) }));

const announce = (playing: boolean) =>
  window.dispatchEvent(new CustomEvent<boolean>(PODCAST_EVENT, { detail: playing }));

/** ポッドキャストだけを聞ける一覧 */
export default function PodcastLibrary({ onExit, focus }: { onExit: () => void; focus?: string }) {
  const players = useRef<(HTMLAudioElement | null)[]>([]);
  const [continuous, setContinuous] = useState(true);

  const playAt = (k: number) => {
    const a = players.current[k];
    if (!a) return;
    a.scrollIntoView({ behavior: "smooth", block: "center" });
    void a.play();
  };
  const onPlay = (k: number) => {
    // ほかの話が流れていたら止める
    players.current.forEach((a, j) => j !== k && a && !a.paused && a.pause());
    announce(true);
    // ロック画面に、タイトルと「前へ・次へ」を出す
    const a = players.current[k];
    if (a)
      setNowPlaying(a, `第${k + 1}話 ${episodes[k].title}`, {
        previous: k > 0 ? () => playAt(k - 1) : undefined,
        next: k + 1 < episodes.length ? () => playAt(k + 1) : undefined,
      });
  };
  // お知らせから来たときは、その話の所まで動かす
  useEffect(() => {
    if (focus) document.getElementById(`ep-${focus}`)?.scrollIntoView({ block: "center" });
  }, [focus]);
  const onEnded = (k: number) => {
    announce(false);
    const next = players.current[k + 1];
    if (continuous && next) {
      next.scrollIntoView({ behavior: "smooth", block: "center" });
      void next.play();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-xl font-bold text-blue-950">
          <Headphones /> ポッドキャスト集
        </h1>
        <button onClick={onExit} className="text-sm underline">
          トップへ戻る
        </button>
      </div>
      <p className="text-sm text-slate-600">
        難しい問題を、詳しい人と初心者の会話で解説します（全{episodes.length}話・各2〜3分）。
      </p>
      <label className="flex items-center gap-2 rounded-lg bg-white p-3 text-sm shadow-sm">
        <input type="checkbox" checked={continuous} onChange={(e) => setContinuous(e.target.checked)} />
        1話が終わったら、次の話を続けて再生する
      </label>
      <SaveAll ids={episodes.map((e) => e.id)} />

      <ol className="space-y-3">
        {episodes.map((ep, k) => (
          <li
            key={ep.id}
            id={`ep-${ep.id}`}
            className={`space-y-2 rounded-lg bg-white p-4 shadow-sm ${focus === ep.id ? "ring-4 ring-amber-300" : ""}`}
          >
            <div className="text-xs text-blue-700">
              第{k + 1}話{ep.q ? `・${categoryName(ep.q.category)}` : ""}
              {ep.date && `・${Number(ep.date.slice(5, 7))}月${Number(ep.date.slice(8, 10))}日公開`}
            </div>
            <div className="font-bold text-blue-950">{ep.title}</div>
            <EpisodeAudio
              id={ep.id}
              audioRef={(el) => {
                players.current[k] = el;
              }}
              onPlay={() => onPlay(k)}
              onPause={() => announce(false)}
              onEnded={() => onEnded(k)}
            />
            {ep.script && (
              <details className="text-sm">
                <summary className="cursor-pointer text-blue-800">台本を読む</summary>
                <div className="mt-2 space-y-2">
                  {ep.script.lines.map(([who, text], n) => (
                    <p key={n} className="leading-relaxed">
                      <b className={who === "expert" ? "text-blue-900" : "text-amber-700"}>
                        {who === "expert" ? "詳しい人" : "初心者"}：
                      </b>
                      {text}
                    </p>
                  ))}
                </div>
              </details>
            )}
          </li>
        ))}
      </ol>
      <p className="text-xs text-slate-500">音声：VOICEVOX:青山龍星（詳しい人）／VOICEVOX:玄野武宏（初心者）</p>
    </div>
  );
}

/** まだ保存していない話を、まとめてオフライン用に保存する */
function SaveAll({ ids }: { ids: string[] }) {
  const saved = useSavedEpisodes();
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const rest = ids.filter((id) => !saved.includes(id));
  if (!rest.length)
    return <p className="rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-800">✓ 全{ids.length}話をオフライン用に保存済みです</p>;
  return (
    <button
      disabled={busy || !online}
      onClick={async () => {
        setBusy(true);
        for (const id of rest) await saveEpisode(id).catch(() => {});
        setBusy(false);
      }}
      className="w-full rounded-lg border-2 border-emerald-600 bg-white py-2.5 text-sm font-bold text-emerald-800 disabled:opacity-40"
    >
      {busy ? "保存中…" : `まだ保存していない${rest.length}話を、まとめてオフライン用に保存（約${rest.length}MB）`}
      {!online && "（ネット接続時のみ）"}
    </button>
  );
}
