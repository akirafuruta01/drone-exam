/* オフライン対応（サービスワーカー）
 * ・アプリの画面とプログラム：一度開けば、ネットがなくても開けるよう保存する
 * ・ポッドキャストの音声：ここでは保存しない（画面の「オフライン用に保存」で別に保存する）
 */
const APP_CACHE = "drone-exam-app-v1";
const KEEP = [APP_CACHE, "drone-exam-podcasts-v1"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(APP_CACHE);
      const base = new URL("./", self.registration.scope).href;
      try {
        const res = await fetch(base, { cache: "no-store" });
        if (res.ok) {
          await cache.put(base, res.clone());
          // 最初の画面が使うファイルも、すぐに保存しておく
          const html = await res.text();
          const files = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|png|webmanifest))"/g)].map((m) => new URL(m[1], base).href);
          await Promise.all(files.map((f) => cache.add(f).catch(() => {})));
        }
      } catch {
        /* ネットがないときは何もしない */
      }
      self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (!KEEP.includes(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.includes("/podcast/") && url.pathname.endsWith(".mp3")) return; // 音声は画面側で扱う
  if (url.pathname.startsWith("/api/")) return;

  // 画面そのもの：ネットを優先し、つながらなければ保存した画面を出す
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(APP_CACHE);
        const base = new URL("./", self.registration.scope).href;
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(base, res.clone());
          return res;
        } catch {
          return (await cache.match(base)) || (await cache.match(req)) || Response.error();
        }
      })(),
    );
    return;
  }

  // 同じサイトのファイルと、筆文字のフォント：保存したものを先に使い、裏で新しくする
  const sameOrigin = url.origin === self.location.origin;
  const font = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!sameOrigin && !font) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(APP_CACHE);
      const hit = await cache.match(req);
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok || res.type === "opaque") cache.put(req, res.clone());
          return res;
        })
        .catch(() => undefined);
      return hit || (await fresh) || Response.error();
    })(),
  );
});
