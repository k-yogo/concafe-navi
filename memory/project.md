---
name: concafe-navi project overview
description: 東京コンカフェナビの概要・技術スタック・ファイル構成
type: project
---

東京のコンカフェをAIが1件おすすめするWebアプリ。

**Why:** 勉強目的で作成。シンプルな構成でNext.js / OpenAI APIの基礎を学ぶ。

**技術スタック:**
- Next.js (App Router, TypeScript)
- Tailwind CSS
- OpenAI API (gpt-4o)

**主要ファイル:**
- `app/page.tsx` - フロントエンド（UI・状態管理）
- `app/api/recommend/route.ts` - APIルート（OpenAI呼び出し・エリアフィルタ）
- `data/shops.json` - 店舗データ（639件、con-cafe.jp APIから取得）
- `scripts/fetch-shops.ts` - データ取得スクリプト

**データフロー:**
1. ユーザーが入力欄に条件を入力
2. `/api/recommend` にPOST
3. サーバー側でエリアキーワードを検出して店舗を絞り込み
4. OpenAI gpt-4oに絞り込んだ店舗リストと質問を渡す
5. AIがJSON形式で1件返す
6. フロントがカードに表示（推薦理由はタイプライター演出）

**デプロイ:** Vercel (concafe-navi.vercel.app)
**リポジトリ:** github.com/k-yogo/concafe-navi (private)
