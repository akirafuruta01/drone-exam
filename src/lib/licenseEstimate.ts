import stats from "../data/licenseStats.json";

/** 今日時点の一等・二等の保有者数の推定（公表値から、月ごとの増加を足して計算する） */
export function estimateHolders(today = new Date()) {
  const base = new Date(stats.anchor.date);
  const months = Math.max(0, (today.getTime() - base.getTime()) / (1000 * 60 * 60 * 24 * 30.4));
  const total = stats.anchor.total + stats.monthlyGrowth * months;
  const round = (n: number) => Math.round(n / 100) * 100;
  const first = round(total * stats.firstRatio);
  const second = round(total) - first;
  return { first, second, total: first + second };
}

export const fmt = (n: number) => n.toLocaleString("ja-JP");
