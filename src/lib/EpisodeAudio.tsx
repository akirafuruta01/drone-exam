import { useState } from "react";
import { Check, Download, Trash2 } from "lucide-react";
import { useOnline } from "./online";
import { removeEpisode, saveEpisode, useAudioSrc, useSavedEpisodes } from "./podcastCache";

type AudioProps = {
  id: string;
  audioRef?: (el: HTMLAudioElement | null) => void;
  onPlay?: (e: React.SyntheticEvent<HTMLAudioElement>) => void;
  onPause?: () => void;
  onEnded?: () => void;
};

/** ポッドキャストの再生と「オフライン用に保存」。保存した話は、ネットがなくてもスマホの中から再生する */
export default function EpisodeAudio({ id, audioRef, onPlay, onPause, onEnded }: AudioProps) {
  const online = useOnline();
  const saved = useSavedEpisodes().includes(id);
  const src = useAudioSrc(id, saved);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const canPlay = saved || online;

  const toggle = async () => {
    setBusy(true);
    setErr("");
    try {
      if (saved) await removeEpisode(id);
      else await saveEpisode(id);
    } catch {
      setErr("保存できませんでした。ネットにつながっているか確かめてください。");
    }
    setBusy(false);
  };

  return (
    <div className="space-y-1.5">
      {canPlay ? (
        <audio
          ref={audioRef}
          controls
          preload="none"
          className="w-full"
          src={src}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
        />
      ) : (
        <p className="rounded bg-slate-100 px-3 py-2 text-xs text-slate-600">
          ネット接続時のみ再生できます（オフライン用に保存しておくと、ネットがなくても聞けます）
        </p>
      )}
      <div className="flex items-center gap-2 text-xs">
        {saved ? (
          <>
            <span className="flex items-center gap-1 font-bold text-emerald-700">
              <Check size={14} /> 保存済み（オフラインで聞けます）
            </span>
            <button disabled={busy} onClick={toggle} className="ml-auto flex items-center gap-1 text-slate-500 underline">
              <Trash2 size={12} /> 削除
            </button>
          </>
        ) : (
          <button
            disabled={busy || !online}
            onClick={toggle}
            className="flex items-center gap-1 rounded-full border border-emerald-600 px-2.5 py-1 font-bold text-emerald-700 disabled:opacity-40"
          >
            <Download size={13} /> {busy ? "保存中…" : "オフライン用に保存（約1MB）"}
          </button>
        )}
      </div>
      {err && <p className="text-xs text-rose-700">{err}</p>}
    </div>
  );
}
