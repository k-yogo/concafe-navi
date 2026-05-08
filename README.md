# 東京コンカフェナビ
エリアやコンセプトを入力すると、東京のコンカフェ（コンセプトカフェ）をAIが1件おすすめしてくれるサービスです。<br>

![スクリーンショット](docs/screenshot.png)

## URL
https://concafe.yogo.dev/

## 使用技術
- Next.js 16 / React 19 / TypeScript
- Tailwind CSS 4
- OpenAI API（GPT-4o-mini）

## 本番環境
- Vercel
- GitHubへのpushで自動デプロイ

## 機能一覧
- AIおすすめ機能
  - エリア・コンセプトなどの自由入力に対し、GPT-4o-miniが条件に合う店を1件選択
  - 選んだ理由をタイプライター風アニメーションで表示
- 店舗詳細表示
  - ロゴ画像・エリア・最寄り駅・予算・営業時間・コンセプトを表示
  - con-cafe.jp・X（Twitter）・Google へのリンク
- URLシェア機能（リンクコピーボタン、URLパラメータで店舗を直リンク可能）
  - シェア時のOGP・タイトルが店舗名・ロゴ画像に動的切り替え（X / OGP対応）

## ローカル環境構築

### 必要なもの
- Node.js
- OpenAI API Key

### セットアップ手順

```bash
# リポジトリをクローン
git clone https://github.com/k-yogo/concafe-navi.git
cd concafe-navi

# 依存関係をインストール
npm install

# .env.local を作成して以下を設定
OPENAI_API_KEY=api_key
SHOP_BASE_URL=base_url

# 店舗データを取得
npx tsx --env-file=.env.local scripts/fetch-shops.ts

# 開発サーバーを起動
npm run dev
```
