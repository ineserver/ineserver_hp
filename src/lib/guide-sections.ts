// wikiの記事の本文（HTML）を「まとめ」「内容」「コマンド」に分ける（サーバーで使う）。
//
// 記事は次の形で書く（見出しの名前で見分ける）。
//   ## まとめ      … いちばん上に、薄い緑の枠で出す
//   （もくじは自動で入る）
//   ## 〇〇        … 「まとめ」と「コマンド」以外の見出しは、すべて「内容」
//   ## コマンド    … いちばん下に出す
// 「まとめ」も「コマンド」も無い記事（まだ書き直していない記事）は、今までどおり本文をそのまま出す

export const SUMMARY_HEADING = 'まとめ';
export const COMMANDS_HEADING = 'コマンド';

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface GuideSections {
  /** まとめの中身（見出しは除く）。無ければ null */
  summaryHtml: string | null;
  /** 内容（まとめ・コマンド以外のすべて） */
  bodyHtml: string;
  /** コマンドの見出しと中身。無ければ null */
  commandsHtml: string | null;
  /** もくじ（内容とコマンドの見出し） */
  toc: TocItem[];
}

// 見出しの中の文字だけを取り出す（タグを外し、よく使う文字参照を戻す）
const textOf = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();

const H2 = /^<h2[^>]*>([\s\S]*?)<\/h2>/;

// 見出し（h1〜h6 で id が付いているもの）を、もくじの項目にする
function buildToc(html: string): TocItem[] {
  const items: TocItem[] = [];
  const pattern = /<h([1-6])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
  for (const match of html.matchAll(pattern)) {
    const text = textOf(match[3]);
    if (text) items.push({ level: Number(match[1]), id: textOf(match[2]), text });
  }
  return items;
}

export function splitGuideSections(html: string): GuideSections {
  // h2 の手前で区切る（最初のかたまりは、最初の h2 より前の部分）
  const parts = html.split(/(?=<h2[\s>])/);
  const preamble = parts.length > 0 && !parts[0].startsWith('<h2') ? parts.shift() ?? '' : '';

  let summaryHtml: string | null = null;
  let commandsHtml: string | null = null;
  const body: string[] = [preamble];

  for (const part of parts) {
    const heading = textOf(part.match(H2)?.[1] ?? '');
    if (heading === SUMMARY_HEADING && summaryHtml === null) {
      summaryHtml = part.replace(H2, '');
    } else if (heading === COMMANDS_HEADING && commandsHtml === null) {
      commandsHtml = part;
    } else {
      body.push(part);
    }
  }

  const bodyHtml = body.join('');
  return {
    summaryHtml,
    bodyHtml,
    commandsHtml,
    toc: buildToc(bodyHtml + (commandsHtml ?? '')),
  };
}
