import podcasts from "../data/podcasts.json";
import releases from "../data/podcastReleases.json";

const titles = podcasts as Record<string, string>;

/** ポッドキャストの一覧（公開した順。第1話が最初）。公開日のない話は最後に並べる */
export const EPISODES = [
  ...releases.filter((r) => titles[r.id]).map((r) => ({ id: r.id, title: titles[r.id], date: r.date })),
  ...Object.keys(titles)
    .filter((id) => !releases.some((r) => r.id === id))
    .map((id) => ({ id, title: titles[id], date: "" })),
];

/** いちばん新しく公開した話 */
export const LATEST = [...EPISODES].filter((e) => e.date).pop();
