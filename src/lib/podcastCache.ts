import { useCallback, useEffect, useState } from "react";

/** ポッドキャストの音声を「オフライン用に保存」する（ブラウザの保存領域 Cache Storage を使う） */
const CACHE = "drone-exam-podcasts-v1";
export const audioUrl = (id: string) => new URL(`${import.meta.env.BASE_URL}podcast/${id}.mp3`, location.href).href;
const supported = () => typeof caches !== "undefined";

export async function savedIds(): Promise<string[]> {
  if (!supported()) return [];
  const cache = await caches.open(CACHE);
  const keys = await cache.keys();
  return keys.map((r) => r.url.match(/podcast\/([^/]+)\.mp3$/)?.[1]).filter((x): x is string => !!x);
}

export async function saveEpisode(id: string) {
  const cache = await caches.open(CACHE);
  const res = await fetch(audioUrl(id));
  if (!res.ok) throw new Error(String(res.status));
  await cache.put(audioUrl(id), res);
  window.dispatchEvent(new Event("podcast-saved"));
}

export async function removeEpisode(id: string) {
  const cache = await caches.open(CACHE);
  await cache.delete(audioUrl(id));
  window.dispatchEvent(new Event("podcast-saved"));
}

/** 保存した音声は、スマホの中のデータから再生する（ネットなしで聞ける） */
export async function savedObjectUrl(id: string): Promise<string | null> {
  if (!supported()) return null;
  const cache = await caches.open(CACHE);
  const res = await cache.match(audioUrl(id));
  if (!res) return null;
  return URL.createObjectURL(await res.blob());
}

/** 保存済みの一覧（保存・削除で自動的に更新） */
export function useSavedEpisodes() {
  const [ids, setIds] = useState<string[]>([]);
  const refresh = useCallback(() => {
    savedIds().then(setIds).catch(() => setIds([]));
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener("podcast-saved", refresh);
    return () => window.removeEventListener("podcast-saved", refresh);
  }, [refresh]);
  return ids;
}

/** 再生に使う音声のアドレス：保存してあればスマホの中、なければネット */
export function useAudioSrc(id: string, saved: boolean) {
  const [src, setSrc] = useState<string>(audioUrl(id));
  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    if (saved)
      savedObjectUrl(id).then((u) => {
        url = u;
        if (alive && u) setSrc(u);
      });
    else setSrc(audioUrl(id));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, saved]);
  return src;
}
