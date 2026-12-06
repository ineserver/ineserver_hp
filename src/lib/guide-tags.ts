// wikiの記事に付ける札（ineを使うか・たまるか、職業ポイントを使うか・たまるか）。
// 記事の設定欄に書く。例）tags: [ineがたまる, ポイントがたまる] または tags: ineがたまる、ポイントがたまる
// 札は wikiトップのリスト（題名の横）と、記事のページ（題名の下）に出る。並びはここに書いた順
// 通貨（ine＝紫、ポイント＝青）を色で、使うか・たまるかを塗り（利用）か枠線（たまる）かで見分ける

export const GUIDE_TAGS = [
  { label: 'ineを利用', className: 'bg-[#ECEAFD]' },
  { label: 'ineがたまる', className: 'border border-[#7F77DD]' },
  { label: 'ポイントを利用', className: 'bg-[#E2EFFB]' },
  { label: 'ポイントがたまる', className: 'border border-[#378ADD]' },
] as const;

export type GuideTag = (typeof GUIDE_TAGS)[number]['label'];

const LABELS: readonly string[] = GUIDE_TAGS.map((tag) => tag.label);

/**
 * 記事の設定欄の一覧（tags・aliases）を読む。次のどちらの書き方でもよい
 *   aliases: [守る, 保護, "家を守る"]   （YAMLの [ ] の書き方）
 *   aliases: 守る、保護、家を守る         （「、」か「,」で区切る）
 */
export function splitList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value !== 'string') return [];
  const text = value.trim();
  const inner = text.startsWith('[') && text.endsWith(']') ? text.slice(1, -1) : text;
  return inner
    .split(/[、,，]/)
    .map((word) => word.trim().replace(/^(["'])(.*)\1$/, '$2').trim())
    .filter(Boolean);
}

const isGuideTag = (value: string): value is GuideTag => LABELS.includes(value);

/**
 * 記事の設定欄の tags を読む。決まった4種類以外（書き間違いなど）は出さず、unknown に入れて返す
 */
export function parseGuideTags(value: unknown): { tags: GuideTag[]; unknown: string[] } {
  const words = splitList(value);
  const tags = GUIDE_TAGS.map((tag) => tag.label).filter((label) => words.includes(label));
  return { tags, unknown: words.filter((word) => !isGuideTag(word)) };
}

export const guideTagClassName = (tag: GuideTag) => GUIDE_TAGS.find((item) => item.label === tag)?.className ?? '';
