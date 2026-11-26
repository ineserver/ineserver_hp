// wikiトップの絞り込み（ブラウザでもサーバーでも使う。fs などは使わない）

/** ひらがな・カタカナ、全角・半角、大文字・小文字、空白の違いを吸収して比べるための形にする */
export const normalize = (text: string) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/\s+/g, '');

export type SearchFieldKind = 'title' | 'description' | 'tag' | 'command' | 'heading' | 'alias' | 'body';

/** 絞り込みで当てる1項目（記事名・見出しなど）。keys は、その文字と読み（ひらがな）を normalize したもの */
export interface SearchField {
  kind: SearchFieldKind;
  text: string;
  keys: string[];
  /** 本文の行のとき、その行の番号（GuideSearchIndex の lines の位置） */
  line?: number;
}

/** 本文の検索用データ（記事の名前 → 見出しと、文字だけにした本文の行） */
export type GuideSearchIndex = Record<string, { sections: string[]; lines: { s: number; t: string; k: string; r?: string }[] }>;

/** 打った言葉を、比べる形に分ける（空白で区切ると、すべてを含む記事だけにする） */
export const toTerms = (query: string) => query.split(/\s+/).map(normalize).filter(Boolean);

const hits = (field: SearchField, term: string) => field.keys.some((key) => key.includes(term));

// 段（小さいほど上）：コマンド → 記事名・別名（・1行説明） → 見出し → 札 → 本文
const TIER: Record<SearchFieldKind, number> = { command: 0, title: 1, alias: 1, description: 1, heading: 2, tag: 3, body: 4 };
// これらだけで当たったときは、結果に要約（まとめ）を出す。それ以外は当たった場所の行を出す
const SUMMARY_KINDS: SearchFieldKind[] = ['title', 'alias', 'description', 'tag'];
const LOCATION_ORDER: SearchFieldKind[] = ['command', 'heading', 'body'];

export interface ArticleMatch {
  /** 打った言葉のうち、当たった語の数 */
  count: number;
  /** 段。当たった語それぞれの、いちばん上の段のうち、いちばん下のもの（全部の語が上の段で当たるほど上になる） */
  tier: number;
  /** 当たった場所（コマンド・見出し・本文）。記事名・別名・1行説明・札だけで当たったときは null（要約を出す） */
  field: SearchField | null;
}

/**
 * 記事が打った言葉に当たるか。1語も当たらなければ null。
 * 空白で区切った語は「1つでも当たれば出す」。並べ順は 当たった語の数が多い順 → 段の順（sortMatches）
 */
export function matchFields(articleFields: SearchField[], terms: string[]): ArticleMatch | null {
  const termTiers = terms.map((term) =>
    articleFields.reduce((best, field) => (hits(field, term) ? Math.min(best, TIER[field.kind]) : best), Infinity),
  );
  const matched = termTiers.filter((tier) => Number.isFinite(tier));
  if (matched.length === 0) return null;

  const matchedTerms = terms.filter((_, i) => Number.isFinite(termTiers[i]));
  const bySummary = matchedTerms.every((term) => articleFields.some((field) => SUMMARY_KINDS.includes(field.kind) && hits(field, term)));

  // 当たった場所：コマンド・見出し・本文のうち、当たった語を多く含むもの（同じ数ならコマンド → 見出し → 本文、前にあるもの）
  let field: SearchField | null = null;
  if (!bySummary) {
    let bestCount = 0;
    let bestOrder = Infinity;
    for (const candidate of articleFields) {
      const order = LOCATION_ORDER.indexOf(candidate.kind);
      if (order < 0) continue;
      const count = matchedTerms.filter((term) => hits(candidate, term)).length;
      if (count > bestCount || (count === bestCount && count > 0 && order < bestOrder)) {
        field = candidate;
        bestCount = count;
        bestOrder = order;
      }
    }
  }
  return { count: matched.length, tier: Math.max(...matched), field };
}

/** 当たった語の数が多い順 → 段の順 → 元の並び順 */
export function sortMatches<T extends { match: ArticleMatch }>(items: T[]): T[] {
  return items
    .map((item, order) => ({ item, order }))
    .sort((a, b) => b.item.match.count - a.item.match.count || a.item.match.tier - b.item.match.tier || a.order - b.order)
    .map(({ item }) => item);
}

/**
 * 文の中で、打った言葉と同じ部分を見つける（太字にするため）。
 * ひらがな・カタカナ、全角・半角、大文字・小文字の違いは吸収する。読み（ひらがなで漢字に当たったとき）は見つけない
 */
export function findMatches(text: string, terms: string[]): { start: number; end: number }[] {
  // 1文字ずつ比べる形にして、元の文字の位置を覚えておく
  let normalized = '';
  const origin: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const piece = normalize(text[i]);
    for (const ch of piece) {
      normalized += ch;
      origin.push(i);
    }
  }
  const ranges: { start: number; end: number }[] = [];
  for (const term of terms) {
    let from = 0;
    while (term && (from = normalized.indexOf(term, from)) !== -1) {
      ranges.push({ start: origin[from], end: origin[from + term.length - 1] + 1 });
      from += term.length;
    }
  }
  // 重なりをまとめる
  ranges.sort((a, b) => a.start - b.start);
  const merged: { start: number; end: number }[] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}

/** コマンドが打った言葉をすべて含むか（検索の窓の「コマンド」に出すもの） */
export const matchCommand = (command: string, terms: string[]) => {
  const key = normalize(command);
  return terms.length > 0 && terms.every((term) => key.includes(term));
};
