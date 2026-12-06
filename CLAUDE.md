# CLAUDE.md

Minecraft サーバー「いねさば」の公式サイト（https://www.1necat.net）です。Next.js 15（App Router）と Tailwind CSS で作っていて、wiki・お知らせ・パッチノートは Markdown で書きます。詳しい書き方は [README.md](README.md) の「コンテンツの書き方」にあります。この CLAUDE.md には、作業するときに守ることをまとめます。

## 作業の決まり

- 作業は `dev` ブランチでします。`master` に入れると本番に出ます（Azure Static Web Apps）。`master` に入れるかどうかは持ち主が決めるので、Claude は `dev` まで。
- コミットメッセージは日本語で、今の履歴に合わせます。1行目は「場所：何をしたか」、その下に箇条書きで中身を書きます。
- 変えたら `npx tsc --noEmit`・`npm run lint`・`npm run build` で確かめます。記事の書き間違い・リンク切れ・分類の間違いは、ビルドが止まるか、ビルドのログに出ます。
- 外のサイトに出られない環境では、`next/font` が Google Fonts を取れずにビルドが失敗することがあります。コードの問題ではありません。

## どこを触るか

| やりたいこと | 触るファイル |
|---|---|
| wiki の記事を書く・直す | `content/guide/記事名.md`（全部この直下。URL は `/guide/記事名`） |
| wikiトップの分類と並び | `content/guide/_categories.yml` |
| 記事の札（ineを利用 など）の種類 | `src/lib/guide-tags.ts` |
| お知らせ・イベント | `content/announcements/` |
| パッチノート | `content/patch-notes/` |
| よくある質問（`/qa`） | `src/lib/faq-data.tsx` |
| AI 検索だけに教えること | `content/ai/basics.md` |
| 古い URL の転送 | `next.config.ts` |
| ヘッダーのメニュー | `src/lib/navigation.ts` |
| 記事の Markdown → HTML | `src/lib/content.ts`（`markdownToHtml`） |
| 独自の書き方 | `src/lib/remark-custom-directives.ts`・`src/lib/remark-youtube-embed.ts` |
| リンクの検査 | `src/lib/content-check.ts` |
| 赤字・マーカーの色 | `src/app/globals.css`（`.text-red`・`.text-mark`） |

## 記事の書き方

記事はです・ます調で書きます。wiki の記事は、設定欄（`title` は必須、`description`・`tags`・`aliases`・`added`・`updated` など）のあとに、`## まとめ` → 本文の見出し → `## コマンド` の順で書きます。

### 独自の書き方（wiki の記事・お知らせ）

`:` は文の中に書くもの、`:::` は何行かを囲むものです。

| 書き方 | 出方 |
|---|---|
| `:command[/ds buy]` | 文の中の小さなコマンド |
| `:red[New!!]`・`:red[**必ず守ってください**]` | 赤字（中に太字なども書ける） |
| `:mark[ここが大事]` | 黄色いマーカー（背景が黄色。中に太字なども書ける） |
| `:::command` 〜 `:::` | コピーできるコマンドの枠（1行に1つずつ） |
| `:::details{title="見出し"}` 〜 `:::` | 折りたたみ |
| YouTube の URL を1行にそれだけ書く | 動画の埋め込み（`watch?v=`・`youtu.be`・`shorts` など。`t=` があればその位置から） |

- 入れ子にするときは、外側のコロンを多くします（`::::details` の中に `:::command`）。
- 表に無い名前は、書いたとおりの文字で出ます。半角の「:」のあとに文字を続けても消えません（`12:00`・`スキン:レーフェン`）。打ち間違えたらしいもの（`:rde[…]`・`:::detail`）は、ビルドのログに「記事の書き方：〜」と出ます。
- **パッチノートでは使えません**。パッチノートは普通の Markdown で書きます（設定欄の `sections` の中に、項目ごとに `- |-` で書く）。`content/ai/basics.md` でも使いません。

### 強調と色

- ふつうの強調は `**太字**`、特に大事なこと（注意・必ず・New!!・値引き後の値段など）は `:red[…]`、目立たせたい語句は `:mark[…]`。
- 色は赤字（`#b04a45`）と黄色いマーカー（`#fff3a8`）の2つだけです。ほかの文字の色・背景の色・注意の枠は足しません。
- HTML の `style` で見た目を作りません。例外は、ゲームの中の色を見せる見本（チャットの色コードなど）と、表の中の改行の `<br>` だけです。

### リンク

- サイト内のページへは `/` から書きます：`[職業](/guide/jobs)`・`[FX](/announcements/fx)`・`[競馬](/keiba)`。
- `[文字](https://www.1necat.net/…)` と書くとビルドが止まります。文の中に URL をむき出しで書く（URL を見せたい）ときは、`https://www.1necat.net/…` のままでかまいません。
- 無い記事・お知らせ・パッチノート・ページへのリンク、非公開の記事へのリンク、`localhost` へのリンクは、ビルドが止まります。

## 決めたこと（変えるときは持ち主に聞く）

覚える書き方を増やさないために、次のものは話し合って入れないことにしました。

- wiki の記事へのリンクの独自の書き方（`[[記事名]]`・`[文字]((記事名))`）。リンクは普通の `[文字](/guide/記事名)`。
- 注意の枠（`:::warning`）、赤と黄色以外の色。
- コマンド表を本文から自動で作ること（表にしか無いコマンドが多いため、表は手で書く）。

## 独自の書き方を足すとき

持ち主と決めてから、次を全部そろえて直します。

1. `src/lib/remark-custom-directives.ts`：`KNOWN` に名前を足し、出し方（`hName`・`hProperties`）を書く。文の中だけのものは `TEXT_ONLY` にも足す。説明の文字列 `USABLE` も直す。
2. `src/app/globals.css`：見た目が要るならクラスを足す。
3. 文字だけにする所：`src/lib/guide.ts` の `COLOR`（検索・AI 検索）と、`src/lib/content.ts` の `getAnnouncementExcerpt`（トップのお知らせの1文）。
4. README の「独自の書き方」と、この CLAUDE.md の表。
5. ビルドして、既存の記事のページが変わっていないこと（変えたい所だけが変わること）を確かめる。
