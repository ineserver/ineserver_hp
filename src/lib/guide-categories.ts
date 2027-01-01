import fs from 'fs';
import path from 'path';
import { load } from 'js-yaml';

// wikiトップ（/guide）のリストの分類を content/guide/_categories.yml から読む。
// 分類と、そこに並べる記事を変えるときは、そのファイルだけを書き換える（書き方はファイルの先頭）。

export const GUIDE_CATEGORIES_FILE = 'content/guide/_categories.yml';

export interface GuideCategory {
  title: string;
  lead: string;
  articles: string[];
  related?: string[];
}

const fail = (message: string): never => {
  throw new Error(`wiki：${GUIDE_CATEGORIES_FILE} の${message}`);
};

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim() !== '');

// 書き間違い（項目の抜け・形の違い）は、ビルドを止めて知らせる
function readGuideCategories(): GuideCategory[] {
  const file = path.join(process.cwd(), GUIDE_CATEGORIES_FILE);
  if (!fs.existsSync(file)) fail('ファイルが見つかりません');
  let data: unknown;
  try {
    data = load(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    // YAML の書き方の間違い（かっこの閉じ忘れ・字下げのずれなど）。何行目かも出す
    return fail(`書き方が YAML として読めません（${error instanceof Error ? error.message.split('\n')[0] : String(error)}）`);
  }
  if (!Array.isArray(data)) return fail('中身は「- title: 〜」で始まる分類の並びにしてください');

  return data.map((item: unknown, i): GuideCategory => {
    const where = `${i + 1}番目の分類`;
    if (typeof item !== 'object' || item === null) return fail(`${where}の形が違います`);
    const { title, lead, articles, related } = item as Record<string, unknown>;
    if (typeof title !== 'string' || !title.trim()) return fail(`${where}に title がありません`);
    if (typeof lead !== 'string' || !lead.trim()) return fail(`「${title}」に lead がありません`);
    if (!isStringList(articles)) return fail(`「${title}」の articles は [記事名, 記事名] の形で書いてください`);
    if (related !== undefined && related !== null && !isStringList(related)) {
      return fail(`「${title}」の related は [記事名, 記事名] の形で書いてください`);
    }
    return {
      title: title.trim(),
      lead: lead.trim(),
      articles: articles.map((slug) => slug.trim()),
      ...(isStringList(related) ? { related: related.map((slug) => slug.trim()) } : {}),
    };
  });
}

export const GUIDE_CATEGORIES: GuideCategory[] = readGuideCategories();
