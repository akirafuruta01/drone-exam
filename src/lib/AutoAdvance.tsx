import { useEffect, useRef, useState } from "react";

/**
 * 全問終わったら、数秒後に自動で結果へ進む。
 * active が true の間だけ数え、「止める」を押すと止まる。
 */
export function useAutoAdvance(active: boolean, seconds: number, onGo: () => void) {
  const [hold, setHold] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const go = useRef(onGo);
  go.current = onGo;
  const running = active && !hold;
  useEffect(() => {
    if (!running) {
      setCountdown(null);
      return;
    }
    let n = seconds;
    setCountdown(n);
    const t = window.setInterval(() => {
      n -= 1;
      setCountdown(n);
      if (n <= 0) {
        window.clearInterval(t);
        go.current();
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, seconds]);
  return { countdown, stop: () => setHold(true), held: hold };
}

/** 「〇秒後に結果を表示します」の帯 */
export function AutoAdvanceBanner(props: {
  countdown: number | null;
  label: string;
  onStop: () => void;
  onGoNow: () => void;
  goLabel: string;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 rounded-lg border-2 border-green-500 bg-green-50 p-3 text-sm"
      role="status"
    >
      <span className="font-bold text-green-800">
        {props.countdown !== null ? `全問終わりました。${props.countdown}秒後に${props.label}` : "全問終わりました"}
      </span>
      {props.countdown !== null ? (
        <button
          onClick={props.onStop}
          className="shrink-0 rounded-md border border-green-700 px-3 py-1.5 font-bold text-green-800"
        >
          解説を読む（止める）
        </button>
      ) : (
        <button onClick={props.onGoNow} className="shrink-0 rounded-md bg-green-700 px-3 py-1.5 font-bold text-white">
          {props.goLabel}
        </button>
      )}
    </div>
  );
}

/** 目立つ「やめる」ボタン */
export function QuitButton({ onClick, label = "やめる" }: { onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
    >
      {label}
    </button>
  );
}
