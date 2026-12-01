import { CheckCircle2, XCircle } from "lucide-react";

/** 答えたあとに大きく出す「正解」「不正解」（筆文字・はんこを押すような動き） */
export function Verdict({ ok }: { ok: boolean }) {
  return (
    <div
      role="status"
      className={`verdict-stamp flex items-center justify-center gap-3 rounded-xl border-4 py-3 ${ok ? "border-green-600 bg-green-50 text-green-700" : "border-red-600 bg-red-50 text-red-700"}`}
    >
      {ok ? <CheckCircle2 size={40} strokeWidth={2.5} /> : <XCircle size={40} strokeWidth={2.5} />}
      <span className="brush text-5xl leading-none">{ok ? "正解" : "不正解"}</span>
    </div>
  );
}

/** 答えたあとの選択肢の枠。正解は太い緑、選んだ不正解は太い赤 */
export function choiceFrame(isCorrect: boolean, isPicked: boolean) {
  if (isCorrect) return "border-4 border-green-600 bg-green-50 shadow-md";
  if (isPicked) return "border-4 border-red-600 bg-red-50 shadow-md";
  return "border-2 border-slate-200 bg-white opacity-80";
}

/** 選択肢に付ける札（◯ 正解 ／ ✕ あなたの回答） */
export function ChoiceTag({ isCorrect, isPicked }: { isCorrect: boolean; isPicked: boolean }) {
  if (isCorrect)
    return (
      <span className="mb-1 block w-fit rounded-full bg-green-600 px-3 py-0.5 text-sm font-bold text-white">
        ◯ 正解{isPicked ? "（あなたの回答）" : ""}
      </span>
    );
  if (isPicked)
    return <span className="mb-1 block w-fit rounded-full bg-red-600 px-3 py-0.5 text-sm font-bold text-white">✕ あなたの回答</span>;
  return null;
}
