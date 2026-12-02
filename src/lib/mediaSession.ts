/**
 * ロック画面や通知の欄に、再生中のポッドキャストのタイトルと操作ボタンを出す（Media Session API）。
 * 対応していないブラウザでは何もしない。
 */
export function setNowPlaying(
  audio: HTMLAudioElement,
  title: string,
  handlers: { previous?: () => void; next?: () => void } = {},
) {
  if (!("mediaSession" in navigator)) return;
  const base = import.meta.env.BASE_URL;
  navigator.mediaSession.metadata = new MediaMetadata({
    title,
    artist: "ドローン二等 学科対策",
    album: "ポッドキャスト",
    artwork: [
      { src: `${base}icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${base}icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
  });
  const set = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
    try {
      navigator.mediaSession.setActionHandler(action, fn);
    } catch {
      /* 対応していない操作は無視する */
    }
  };
  set("play", () => void audio.play());
  set("pause", () => audio.pause());
  set("seekbackward", () => (audio.currentTime = Math.max(0, audio.currentTime - 10)));
  set("seekforward", () => (audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10)));
  set("previoustrack", handlers.previous ?? null);
  set("nexttrack", handlers.next ?? null);
}
