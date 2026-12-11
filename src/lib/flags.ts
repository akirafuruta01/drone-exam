/** 「この問題イマイチ」の印（端末の中だけに保存。直す問題を選ぶのに使う） */
const KEY = "drone-exam:flagged";
export interface Flag {
  id: string;
  /** 印を付けたときに出ていた問題文（言い換え版のこともある） */
  text: string;
  at: string;
}
export function loadFlags(): Flag[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
function saveFlags(f: Flag[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(f));
  } catch {
    /* 保存できなくても続ける */
  }
}
export const isFlagged = (id: string) => loadFlags().some((f) => f.id === id);
export function toggleFlag(id: string, text: string): boolean {
  const f = loadFlags();
  const on = !f.some((x) => x.id === id);
  saveFlags(on ? [...f, { id, text, at: new Date().toISOString().slice(0, 10) }] : f.filter((x) => x.id !== id));
  return on;
}
export const clearFlags = () => saveFlags([]);
