# いねさば 公式ホームページ

Minecraftサーバー「いねさば」の公式Webサイトです。  
**Next.js 15** と **Tailwind CSS** で構築されています。

---

## 🚀 クイックスタート

### 前提条件

- **Node.js** 18.0.0 以上
- **npm** または **yarn**

### インストール

```bash
# 依存関係のインストール
npm install

# 開発サーバーの起動
npm run dev

# 本番ビルド
npm run build
npm start
```

---

## 🔧 環境変数

`.env.local` ファイルを作成し、以下の環境変数を設定してください。

| 変数名 | 説明 | 例 |
|--------|------|-----|
| `GOOGLE_CALENDAR_API_KEY` | Google Calendar API キー | `AIza...` |
| `MINECRAFT_SERVER_ADDRESS` | Minecraftサーバーアドレス | `1necat.net` |
| `NEXT_PUBLIC_MINECRAFT_SERVER_ADDRESS` | 公開用サーバーアドレス | `1necat.net` |
| `NEXT_PUBLIC_RECOMMENDED_VERSION` | 推奨Minecraftバージョン | `26.1.2` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 測定ID | `G-XXXXXXXXXX` |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Google Search Console サイト確認コード | `vYtPF7pb...` |
| `NEXT_PUBLIC_MARKET_API_BASE` | アイテム市場ページが読む API の向き先（省略時は `https://api.1necat.net`。手元で確かめるとき用） | `http://localhost:4000` |

### 自分の端末を計測から外す

運営の端末で `/notrack` を開くと、そのブラウザでは Google Analytics を読み込まなくなります。元に戻すときは `/notrack?undo` を開きます。印はブラウザごとに残るので、別のブラウザやサイトのデータを消したときは開き直してください。

---

## 📁 プロジェクト構造

```
src/
├── app/                    # Next.js App Router ページ
│   ├── api/               # API Routes（サーバーの状態・メンテナンス情報・イベントカレンダー）
│   ├── guide/             # いねさばwiki（/guide）
│   │   ├── [slug]/        # 記事ページ（/guide/記事名）
│   │   ├── search-index.json/  # 検索用の本文データ（ビルドのときに作る）
│   │   └── ai-index.json/      # AI検索用のデータ（api.1necat.net の wiki-ai が読む）
│   ├── announcements/     # お知らせページ
│   ├── patch-notes/       # パッチノートページ
│   ├── qa/                # よくある質問
│   ├── tutorial/          # チュートリアルページ
│   └── ...                # market・keiba・bans など
├── components/            # 共通コンポーネント
└── lib/                   # ユーティリティ関数（記事の読み込み・独自の書き方など）
    ├── guide-tags.ts        # 記事の札（ineを利用 など）
    └── faq-data.tsx         # よくある質問の中身（ページと AI の両方が読む）

content/                   # 文章。記事やお知らせを書くときは、ここだけ見ればよい
├── guide/                 # wikiの記事（/guide/記事名）。全部この直下に置く
│   └── _categories.yml    # wikiトップの分類と、そこに並べる記事
├── announcements/         # お知らせ記事
├── patch-notes/           # パッチノート
└── ai/basics.md           # AI検索だけが読む、サーバーの基本情報
```

---

## 📝 コンテンツの書き方

### wiki の記事

#### 置き場所とURL

- 記事は `content/guide/記事名.md` に置きます。
- URL は **`/guide/記事名`** です（例：`content/guide/land-purchase.md` → `/guide/land-purchase`）。分類を変えても URL は変わりません。
- `content/guide/` の中にフォルダを作っても、その中は読みません（ビルドのログに警告が出ます）。
- 以前の URL（`/life/記事名`・`/server-guide/記事名` など）は `/guide/記事名` に転送されます（`next.config.ts`）。

#### wikiトップに並べる

- wikiトップの分類と、そこに並べる記事は [`content/guide/_categories.yml`](content/guide/_categories.yml) に書きます。記事名（`.md` を除いたもの）を、出したい順に `articles` に並べてください（書き方はファイルの先頭）。
- どの分類にも入れていない公開記事は、記事ページはありますが wikiトップのリストには出ません（ビルドのログに警告が出ます）。

#### Frontmatter（設定欄）

```yaml
---
title: 土地の保護                     # 必須：記事の題名
published: true                       # 任意：false にすると出さない（書かなければ公開）
description: 土地を保護して、自分だけが建築できるようにする方法  # 任意：題名の下の1行説明。wikiトップのリストにも出る
tags: [ineを利用, ineがたまる]        # 任意：札（下の4つだけ）
aliases: [守る, 保護, ロック, 荒らし対策]  # 任意：検索で当てる別名（画面には出ない）
added: 2026-11-01                     # 任意：追加した日。30日間「NEW」が付く
updated: 2026-11-20                   # 任意：内容を更新した日。30日間「11/20更新」が付く
image: https://img.1necat.net/...     # 任意：SNS などで共有したときの画像（記事のページには出さない）
---
```

- `tags`・`aliases` は `[a, b]` の形でも、`a、b` のように「、」で区切っても書けます。
- 札は `ineを利用`・`ineがたまる`・`ポイントを利用`・`ポイントがたまる` の4つだけです（[`src/lib/guide-tags.ts`](src/lib/guide-tags.ts)）。ほかの言葉は出しません（ビルドのログに警告が出ます）。
- `type`・`number`・`externalLink` は、wiki では使いません。ただし `type: rule` と書いた記事（ルール・規約）は、`/server-guide` の一覧にも出ます。その一覧では `order`（小さい順）で並び、`externalLink` を書くと外のページへのリンクになります。

#### 本文の組み立て

記事のページには、上から **まとめ → もくじ → 本文 → コマンド** の順で出ます。本文は次の見出しで書いてください。

```markdown
## まとめ
記事の要点を3行くらいで書く（記事の上に枠で出し、検索結果の3行にも使う）

## 1. 準備するもの
本文。見出し（##）ごとにもくじに出る

## コマンド
| コマンド | 説明 |
|---|---|
| :command[/rg claim <自分の名前_保護名>] | 保護を作成します |
```

- `## まとめ` が無いときは、本文の最初の3行を検索結果に使います。もくじは自動で作ります。
- コマンドは `:command[...]` で書きます。`## コマンド` の中のコマンドは、検索の窓で「コマンド」として出ます。

#### 独自の書き方（wiki の記事・お知らせ）

普通の Markdown に加えて、次の書き方が使えます。`:` は文の中に書くもの、`:::` は何行かを囲むものです。

| 書き方 | 出方 |
|---|---|
| `:command[/ds buy]` | 文の中の小さなコマンド |
| `:red[New!!]`・`:red[**必ず守ってください**]` | 赤字（中に太字なども書ける） |
| `:mark[ここが大事]` | 黄色いマーカー（背景が黄色。中に太字なども書ける） |
| `:::command` 〜 `:::` | コピーできるコマンドの枠（1行に1つずつ書く） |
| `:::details{title="見出し"}` 〜 `:::` | 折りたたみ |
| YouTube の URL を1行にそれだけ書く | 動画の埋め込み（`watch?v=…`・`youtu.be/…`・`/shorts/…` のどれでもよい。`t=90` などが付いていれば、その位置から再生） |

- 囲むもの同士を入れ子にするときは、外側のコロンを多くします（`::::details` の中に `:::command`）。
- 上の表に無い名前を書くと、書いたとおりの文字で出ます（「12:00」や「スキン:レーフェン」の「:」もそのまま出ます）。`:rde[…]` や `:::detail` のように打ち間違えたらしいものは、ビルドのログに「記事の書き方：〜」と出ます。
- 使える名前は [`src/lib/remark-custom-directives.ts`](src/lib/remark-custom-directives.ts) にあります。
- パッチノートでは使えません（書いたとおりの文字で出ます）。パッチノートは普通の Markdown で書きます。[`content/ai/basics.md`](content/ai/basics.md) も、AI に書いたとおりの文字で渡るので使いません。

#### 強調と色

- ふつうの強調は `**太字**`、特に大事なこと（注意・必ず・New!!・値引き後の値段など）は `:red[…]`、目立たせたい語句は `:mark[…]` にします。
- 色はこの2つ（赤字 `#b04a45`・黄色いマーカー `#fff3a8`）だけにします。ほかの文字の色・背景の色・注意の枠は足しません。色が増えると、それぞれの意味が伝わらなくなるためです。
- HTML の `<span style="…">` や `<div style="…">` で見た目を作らないでください。例外は、ゲームの中の色を見せる見本（チャットの色コードなど）と、表の中の改行の `<br>` です。
- 色を変えるときは [`src/app/globals.css`](src/app/globals.css) の `.text-red`・`.text-mark` を直します。

#### リンク

- サイト内のページへは `/` から書きます：`[職業](/guide/jobs)`・`[FX](/announcements/fx)`・`[競馬](/keiba)`。`[文字](https://www.1necat.net/…)` と書くとビルドが止まります。
- 文の中に URL をむき出しで書くとき（URL を見せたいとき）は、`https://www.1necat.net/…` のままでかまいません。
- 無い記事・お知らせ・パッチノート・ページへのリンクと、`localhost` へのリンクは、ビルドが止まって知らせます（どのファイルのどのリンクかが出ます）。サイトの外への `http://` のリンクは、ログに出るだけです。
- 確かめているのは [`src/lib/content-check.ts`](src/lib/content-check.ts) です（記事・お知らせ・パッチノートが対象）。

#### 検索と AI 検索

- wiki の検索は、題名・1行説明・札・別名・見出し・コマンド・本文に当てます。漢字の言葉には読みを自動で付けるので、ひらがなで打っても当たります。
- AI 検索（AIモード）は、記事を自動で読みます（`/guide/ai-index.json`）。記事を書けば、そのまま AI の答えにも使われます。
- 記事には無いけれど AI に答えてほしいこと（参加のしかた・困ったときの連絡先など）は [`content/ai/basics.md`](content/ai/basics.md) に書きます。利用者の画面には出ません。書き方はファイルの先頭のコメントを見てください。
- よくある質問（`/qa`）の中身は [`src/lib/faq-data.tsx`](src/lib/faq-data.tsx) にあり、AI もこれを読みます。

---

### お知らせ記事

`content/announcements/` に置きます。新しい日付のものから順に並びます。

```yaml
---
title: "お知らせのタイトル"     # 必須
date: 2026-11-26T18:00:00+09:00 # 必須：日付（この順に並ぶ）
type: important                 # 必須：下の表のどれか
description: "お知らせの概要"   # 任意：一覧に出す説明
published: true                 # 必須: true/false
---
```

| type | 説明 |
|------|------|
| `important` | 重要なお知らせ |
| `normal` | 通常のお知らせ |
| `pickup` | イベント・ピックアップ |

#### イベント記事の書き方

イベント情報は `type: pickup` にして、開催期間を書きます（トップページのイベント欄にも出ます）：

```yaml
---
title: "イベントタイトル"
published: true
date: 2024-12-20T18:00:00+09:00             # お知らせとして出す日付
type: pickup
eventStartDate: 2024-12-25T18:00:00+09:00   # 開始日時
eventEndDate: 2024-12-25T22:00:00+09:00     # 終了日時
description: "イベントの概要説明"
---
```

---

### パッチノート

`content/patch-notes/バージョン.md` に置きます（例：`2646.md` → `/patch-notes/2646`）。本文は設定欄の `sections` に書きます。

```yaml
---
version: 2646                       # 必須：バージョン
date: 2026-11-13T00:00:00.000Z      # 必須：日付（新しい順に並ぶ）
description: トリロジーを追加しました  # 一覧に出す説明
sections:
  - type: features                  # features（追加・変更要素）・fixes（不具合修正）・other（その他）
    items:
      - |-
        **1つ目の項目の見出し**

        - 1つ目の項目の中身
        [詳しくはこちら](/guide/trilogy)
      - |-
        2つ目の項目
published: true
---
```

- 項目ごとに `- |-` を書き、その下を字下げして普通の Markdown で書きます。字下げがずれると読めなくなります。
- `:red[…]` などの独自の書き方は使えません。リンクは記事と同じく `/…` の形で書きます（リンクの検査の対象です）。

---

## 🔴 Google Calendar API エラーコード

メンテナンス情報の取得に失敗した場合、以下のエラーコードが表示されます：

| コード | 説明 | 対処法 |
|--------|------|--------|
| `GCAL_001` | APIキーが設定されていない | `.env.local` に `GOOGLE_CALENDAR_API_KEY` を設定 |
| `GCAL_002` | 接続タイムアウト | しばらく待ってから再度アクセス |
| `GCAL_003` | APIレート制限に達した | しばらく待ってから再度アクセス（1分間に100リクエスト制限） |
| `GCAL_004` | API認証エラー | APIキーが正しいか、Google Cloud Consoleで有効化されているか確認 |
| `GCAL_005` | カレンダーが見つからない | カレンダーIDが正しいか、公開設定になっているか確認 |
| `GCAL_006` | Googleサーバーエラー | Google側の一時的な問題。しばらく待ってから再度アクセス |
| `GCAL_007` | 不明なAPIエラー | コンソールログで詳細を確認 |
| `GCAL_008` | ICSフィード取得失敗 | カレンダーの公開設定を確認 |
| `GCAL_009` | ICSフィード解析失敗 | カレンダーデータの形式を確認 |
| `GCAL_010` | ネットワークエラー | インターネット接続を確認 |
| `GCAL_011` | JSONパース失敗 | APIレスポンスが不正。コンソールログで詳細確認 |
| `GCAL_NETWORK` | クライアント側通信エラー | ブラウザのネットワーク接続を確認 |

> 💡 **フォールバック機能**: APIでの取得が失敗した場合、自動的にICS形式のカレンダーフィードからデータ取得を試みます。

---

## 🚀 デプロイ

### GitHub Actions による自動デプロイ

- **`master` ブランチ**にpushすると、自動でビルド・デプロイが開始されます
- 作業中は **`dev` ブランチ** を使用してください

```bash
# 開発ブランチで作業
git checkout dev
git add .
git commit -m "変更内容"
git push origin dev

# 本番デプロイ（masterにマージ）
git checkout master
git merge dev
git push origin master
```

---

## 🛠️ 開発者向け情報

### 主な技術スタック

- **フレームワーク**: Next.js 15 (App Router)
- **スタイリング**: Tailwind CSS
- **言語**: TypeScript
- **コンテンツ**: Markdown + gray-matter
- **ホスティング**: Azure Static Web Apps（`master` に push すると GitHub Actions で公開）

### 便利なコマンド

```bash
# 開発サーバー起動
npm run dev

# 本番ビルド
npm run build

# Lintチェック
npm run lint

# 型チェック
npx tsc --noEmit
```

---

## 📄 ライセンス

このプロジェクトは「いねさば」運営チームが管理しています。  
無断での複製・再配布はご遠慮ください。

---

## 🔗 関連リンク

- **公式サイト**: [https://1necat.net](https://1necat.net)
- **Dynmap**: [https://map.1necat.net](https://map.1necat.net)
- **Discord**: [いねさば Discord サーバー](https://discord.gg/inesaba)