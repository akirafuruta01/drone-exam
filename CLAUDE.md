# drone-exam 作業方針

ドローン二等（無人航空機操縦士）学科試験の練習アプリ。新しいチャットでは最初にこのファイルを読むこと。

## オーナーとのやりとり

- オーナーは技術者ではない。返事は日本語で、短く、専門用語は避ける。
- **報告には毎回、次のURLを必ず表示する**（オーナーの希望）。
  - アプリ（新）：https://drone-exam.mindfog-sky.workers.dev
  - アプリ（旧）：https://akirafuruta01.github.io/drone-exam/
  - そのときの PR：https://github.com/akirafuruta01/drone-exam/pull/<番号>
  - 公開の進み具合：https://github.com/akirafuruta01/drone-exam/actions
- 画面を変えたときは、スクショ（スマホ幅 390px）を送って見せる。
- 選択肢はボタン形式（AskUserQuestion）で聞く。見た目の好みは、案を並べた画像で選んでもらう。

## push・公開のルール

- push の前に毎回「push してマージしますか？」と聞く。「はい」で push・PR 作成・squash マージ・公開の確認まで続けてよい。確認は毎回行い、前の「はい」を使い回さない。
- **例外**：毎朝の自動追加（スケジュールタスク「ドローン試験：毎朝のポッドキャストとニュース追加」）だけは、確認なしで公開してよい。変えてよいファイルは src/data/podcasts.json、src/data/podcastReleases.json、src/data/news.json、src/data/licenseStats.json、podcast/scripts/、public/podcast/ に限る。
- 削除・外部公開・送信・アカウント設定など元に戻しにくい操作は、事前に確認する。
- 有料サービス・API キー・追加課金は使わない。
- マージ後は手元を最新の main に切り替える（作業用ブランチは取り込み後に GitHub 側で消えることがある）。
- GitHub 操作は `gh api`（REST）で行う（`gh pr` などは使えない）。

## 正確さ

- 問題・解説・ポッドキャストの内容は、国土交通省「無人航空機の飛行の安全に関する教則」第5版（令和8年7月14日適用）で必ず確かめる。PDF：https://www.mlit.go.jp/common/002010809.pdf
- 一等だけの内容（教則の〔一等〕の印）は使わない。
- ニュースや数字は、元の記事・資料を開いて確かめたものだけを使い、出典を付ける。資格保有者数は「推定」と明記する。
- 実際の試験問題は非公開。「本番に出た問題」とは書かない。

## アプリのしくみ

- Vite + React + TypeScript + Tailwind v4。データは端末の localStorage だけ（サーバーなし）。
- オフライン対応（PWA）：public/sw.js（アプリの画面とファイルを保存）、public/manifest.webmanifest。ネットがないときは見出しが緑・背景がうすい緑・上に「オフライン版」の帯になる（src/lib/online.ts、index.css の html.offline）。ポッドキャストは「オフライン用に保存」で Cache Storage に保存し、保存済みはスマホの中から再生（src/lib/podcastCache.ts、EpisodeAudio.tsx）。sw.js を大きく変えたら APP_CACHE の版数を上げる。
- 公開：main に取り込むと、GitHub Actions が GitHub Pages に、Cloudflare Workers Builds が Workers に自動で公開する。
  - Cloudflare のビルドコマンドは `BASE_PATH=/ npm run build`、デプロイは `npx wrangler deploy`（設定は wrangler.jsonc）。
- 確認：`npm run build`（型チェック込み）。画面の確認は `npx vite preview` と Playwright（スマホ幅で1回）。終わったらサーバーは止める。
- 主なデータ
  - src/data/questions.json：選択問題（choiceNotes＝誤答の理由、terms＝用語メモ、alt＝言い換え版、origin＝教則の文／AIオリジナル）
  - src/data/challenge.json：書く・穴埋めチャレンジ
  - src/data/podcasts.json・podcastReleases.json：ポッドキャストの題名と公開日。台本は podcast/scripts/、音声は public/podcast/
  - src/data/news.json：ドローン活用ニュース
  - src/data/licenseStats.json：資格保有者数の推定の元データ
- ポッドキャストの音声は VOICEVOX（詳しい人＝青山龍星、初心者＝玄野武宏。クレジット表示が利用条件）。作り方は podcast/make_episode.py と README。

## 保留中のこと

- ご意見箱（ブランチ claude/drone-exam-feedback）：受け取りは「Formspree でメール＋Discord か Slack に通知」に決定。Formspree の番号と、Discord／Slack のどちらにするかの返事待ち。
