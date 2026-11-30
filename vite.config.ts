import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

declare const process: { env: Record<string, string | undefined> };

export default defineConfig({
  // 公開する場所に合わせて住所（ベースパス）を切り替える。
  // GitHub Pages: https://akirafuruta01.github.io/drone-exam/ → "/drone-exam/"（初期値）
  // Cloudflare Pages: https://〇〇.pages.dev/ → ビルド時に BASE_PATH=/ を設定する
  base: process.env.BASE_PATH ?? "/drone-exam/",
  plugins: [react(), tailwindcss()],
});
