import fs from 'fs';
import path from 'path';
import kuromoji from 'kuromoji';
import { parseFrontMatter } from './front-matter-parser';
import { getGuideData, type ContentData } from './content';
import { GUIDE_CATEGORIES, GUIDE_CATEGORIES_FILE } from './guide-categories';
import { normalize, type GuideSearchIndex, type SearchField, type SearchFieldKind } from './guide-search';
import { parseGuideTags, splitList, type GuideTag } from './guide-tags';
import { COMMANDS_HEADING, SUMMARY_HEADING } from './guide-sections';
import { isValidElement, type ReactNode } from 'react';
import { faqData } from './faq-data';
import { parseYoutubeUrl } from './remark-youtube-embed';
import { checkContentLinks } from './content-check';

// wiki（/guide）の記事を読む。
// 記事ファイルは content/guide/ に置き、URL は /guide/記事ファイルの名前 にする。
// 分類（wikiトップの見出し）は content/guide/_categories.yml で決めるので、分類を変えても URL は変わらない

const contentDirectory = path.join(process.cwd(), 'content');
const guideDirectory = path.join(contentDirectory, 'guide');

/** wikiトップのリストと絞り込みに使う、記事1本分の情報（本文は持たない） */
export interface GuideArticle {
  slug: string;
  title: string;
  /** 記事の設定欄の description（無ければ空） */
  description: string;
  /** 追加した日・内容を更新した日（YYYY-MM-DD）。added は NEW の印に使う。updated は記録用で、画面には出さない */
  added?: string;
  updated?: string;
  /** 札（ineを利用・ineがたまる・ポイントを利用・ポイントがたまる。src/lib/guide-tags.ts） */
  tags: GuideTag[];
  /** 「## コマンド」の中のコマンド（検索の窓で「コマンド」として出す） */
  commands: GuideCommand[];
  /** 検索結果に出す3行の要約（「## まとめ」の文。無ければ本文の最初の3行） */
  summary: string[];
  /** 絞り込みで当てる項目（記事名・1行説明・札・「コマンド」の中のコマンド・記事の中の見出し・別名と、それぞれの読み） */
  search: SearchField[];
}

/** 「## コマンド」の中のコマンドと、その説明（表の同じ行など） */
export interface GuideCommand {
  command: string;
  description: string;
}

export interface GuideCategoryView {
  title: string;
  lead: string;
  articles: GuideArticle[];
  related: GuideArticle[];
}

interface ArticleFile {
  slug: string;
  published: boolean;
  title: string;
  description: string;
  added?: string;
  updated?: string;
  tags: GuideTag[];
  /** 記事の中の見出し */
  headings: string[];
  /** 「## コマンド」の中にあるコマンド（:command[〜] と :::command の中身）と説明 */
  commands: GuideCommand[];
  /** 別名・言い換え（記事の設定欄の aliases に書く。例）aliases: [守る, 保護, ロック]） */
  aliases: string[];
  /** 本文を文字だけの行にしたもの（見出しごとのまとまりの番号つき） */
  body: GuideBody;
}

/** 本文を文字だけの行にしたもの。sections[0] は最初の見出しより前（見出しなし） */
interface GuideBody {
  sections: string[];
  lines: { section: number; text: string }[];
}

// ---- 読み（ひらがなで打っても漢字に当たるように） ----
// 日本語の辞書（kuromoji）で読みを付ける。辞書が読めないときは読みなしで続ける（文字そのものには当たる）

// 文字 → 読み（カタカナ）。辞書に無い言葉（カタカナ語・英字など）はそのまま返す。
// 辞書の中身（大きな配列）は関数の中に閉じ込めて外に出さない。開発用サーバーでは、ページが待った値を
// React がデバッグ用に写そうとするため、辞書そのものを待つと写しきれずにページが壊れる
type Reader = (text: string) => string;
let readerPromise: Promise<Reader | null> | null = null;

function getReader(): Promise<Reader | null> {
  readerPromise ??= new Promise((resolve) => {
    kuromoji
      .builder({ dicPath: path.join(process.cwd(), 'node_modules', 'kuromoji', 'dict') })
      .build((error, tokenizer) => {
        if (error) {
          console.warn(`wiki：読みの辞書を読めなかったので、ひらがなでの絞り込みは漢字に当たりません（${String(error)}）`);
          resolve(null);
          return;
        }
        resolve((text) =>
          tokenizer
            .tokenize(text)
            .map((token) => (token.reading && token.reading !== '*' ? token.reading : token.surface_form))
            .join(''),
        );
      });
  });
  return readerPromise;
}

const toField = (read: Reader | null, kind: SearchFieldKind, text: string): SearchField => ({
  kind,
  text,
  keys: [...new Set([normalize(text), read ? normalize(read(text)) : ''].filter(Boolean))],
});

// Markdown の見出し（# で始まる行）を、飾り（** や ` やリンク）を外して取り出す。コードブロックの中は見ない
function extractHeadings(markdown: string): string[] {
  const headings: string[] = [];
  let inCode = false;
  for (const line of markdown.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const match = trimmed.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (!match) continue;
    const text = match[1]
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g, '$1')
      .replace(/\*\*|__|~~|`|\*/g, '') // 飾りだけ外す（1necat_myhome の「_」は残す）
      .trim();
    if (text) headings.push(text);
  }
  return headings;
}

// 「## コマンド」の中（次の ## か # の見出しまで）にあるコマンドを、説明と一緒に取り出す。
// - 表や箇条書きの行の :command[/money top] は、同じ行の残り（表のほかの列など）を説明にする
// - :::command 〜 ::: の中の行は、説明なし
// 同じコマンドは1つにする（最初の説明を使う）
// :command[〜] の形。中に [ ] が1組入っていてもよい（例：:command[/ch list [ページ]]）
const COMMAND = String.raw`:command\[((?:[^\[\]\n]|\[[^\[\]\n]*\])+)\]`;
// 赤字 :red[〜]・黄色いマーカー :mark[〜]。文字だけにするときは中身を残す
const COLOR = String.raw`:(?:red|mark)\[((?:[^\[\]\n]|\[[^\[\]\n]*\])*)\]`;

const describe = (line: string) =>
  line
    .replace(new RegExp(COMMAND, 'g'), ' ')
    .replace(new RegExp(COLOR, 'g'), '$1')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')
    .replace(/\|/g, ' ')
    .replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g, '$1')
    .replace(/\*\*|__|~~|`|\*/g, '') // 飾りだけ外す（1necat_myhome の「_」は残す）
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[:：\-–—]\s*/, '');

function extractCommands(markdown: string): GuideCommand[] {
  const lines = markdown.split('\n');
  const start = lines.findIndex((line) => line.trim().replace(/\s+#*$/, '') === `## ${COMMANDS_HEADING}`);
  if (start < 0) return [];
  const found = new Map<string, string>();
  let inCode = false;
  let inBlock = false;
  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) inCode = !inCode;
    if (!inCode && !inBlock && /^#{1,2}\s/.test(trimmed)) break;
    if (inCode) continue;
    if (inBlock) {
      if (/^:::\s*$/.test(trimmed)) inBlock = false;
      else if (trimmed && !found.has(trimmed)) found.set(trimmed, '');
      continue;
    }
    if (/^:::command\b/.test(trimmed)) {
      inBlock = true;
      continue;
    }
    // 小見出し（### 〜）の中のコマンドは拾わない（説明が見出しの残りになってしまうため）
    if (/^#{3,6}\s/.test(trimmed)) continue;
    for (const match of line.matchAll(new RegExp(COMMAND, 'g'))) {
      // 表の中では「|」を「\|」と書くので、元に戻す（例：<back\|pickup> → <back|pickup>）
      const command = match[1].trim().replace(/\\\|/g, '|');
      if (command && !found.has(command)) found.set(command, describe(line));
    }
  }
  return [...found].map(([command, description]) => ({ command, description }));
}

// 1行の Markdown から、飾り（リンク・太字・表の線・:command[]・:red[]・:mark[] など）を外して文字だけにする
const plainLine = (line: string) =>
  line
    .replace(/^\s*>\s?/, '')
    .replace(/^\s*[-*+]\s+/, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(new RegExp(COMMAND, 'g'), '$1')
    .replace(new RegExp(COLOR, 'g'), '$1')
    .replace(/<\/?[A-Za-z][^>]*>/g, '') // HTML のタグだけ外す（<プレイヤー名> のような書き方は残す）
    .replace(/\|/g, ' ')
    .replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g, '$1')
    .replace(/\*\*|__|~~|`|\*/g, '') // 飾りだけ外す（1necat_myhome の「_」は残す）
    .replace(/\s+/g, ' ')
    .trim();

// 本文を、見出しごとのまとまりに分けた文字だけの行にする（検索で本文に当てたり、前後の行を出したりするのに使う）
function extractBody(markdown: string): GuideBody {
  const sections = [''];
  const lines: GuideBody['lines'] = [];
  for (const raw of markdown.split('\n')) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('```') || trimmed.startsWith('<!--')) continue;
    // YouTube の URL だけの行は、ページでは動画の埋め込みになるので、文字としては入れない
    if (/^<?https?:\/\/\S+>?$/.test(trimmed) && parseYoutubeUrl(trimmed.replace(/^<|>$/g, ''))) continue;
    const heading = trimmed.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (heading) {
      sections.push(plainLine(heading[1]));
      continue;
    }
    // 表の区切りの行（| --- |）と、::: だけの行は飛ばす。折りたたみの題名（:::details{title="〜"}）は1行として入れる
    if (/^\|?\s*:?-{3,}/.test(trimmed) || /^:::\s*$/.test(trimmed)) continue;
    const directive = trimmed.match(/^:::\w+(?:\{.*?title="([^"]*)".*\})?/);
    const text = directive ? (directive[1] ?? '').trim() : plainLine(trimmed);
    if (text) lines.push({ section: sections.length - 1, text });
  }
  return { sections, lines };
}

// 3行の要約：「## まとめ」の中の行（3行まで）。まとめが無ければ本文の最初の3行
function summaryOf(body: GuideBody): string[] {
  const summarySection = body.sections.indexOf(SUMMARY_HEADING);
  const lines = summarySection > 0 ? body.lines.filter((line) => line.section === summarySection) : body.lines;
  return lines.slice(0, 3).map((line) => line.text);
}

const asDate = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined);

// 全部の記事ファイルを読む（非公開も含む。書き間違いの確かめに使うため）
function readArticleFiles(): ArticleFile[] {
  if (!fs.existsSync(guideDirectory)) return [];
  const files: ArticleFile[] = [];
  for (const entry of fs.readdirSync(guideDirectory, { withFileTypes: true })) {
    const name = entry.name;
    if (entry.isDirectory()) {
      console.warn(`wiki：content/guide/${name}/ の中は読みません（記事は content/guide/ の直下に置いてください）`);
      continue;
    }
    if (!name.endsWith('.md')) continue;
    const raw = fs.readFileSync(path.join(guideDirectory, name), 'utf8').replace(/\r\n/g, '\n');
    const { data, content } = parseFrontMatter(raw);
    const { tags, unknown } = parseGuideTags(data.tags);
    if (unknown.length > 0) {
      console.warn(`wiki：content/guide/${name} の tags にある「${unknown.join('、')}」は決まった札（src/lib/guide-tags.ts）ではないので出しません`);
    }
    files.push({
      slug: name.replace(/\.md$/, ''),
      published: data.published !== false,
      title: typeof data.title === 'string' ? data.title.trim() : name,
      description: typeof data.description === 'string' ? data.description.trim() : '',
      added: asDate(data.added),
      updated: asDate(data.updated),
      tags,
      headings: extractHeadings(content),
      commands: extractCommands(content),
      body: extractBody(content),
      aliases: splitList(data.aliases),
    });
  }
  return files;
}

const toArticle = (read: Reader | null, { slug, title, description, added, updated, tags, headings, commands, aliases, body }: ArticleFile): GuideArticle => ({
  slug,
  title,
  description,
  added,
  updated,
  tags,
  commands,
  summary: summaryOf(body),
  search: [
    toField(read, 'title', title),
    ...(description ? [toField(read, 'description', description)] : []),
    ...tags.map((tag) => toField(read, 'tag', tag)),
    // コマンドには読みを付けない（<プレイヤー名> などの読みに当たらないように）
    ...commands.map(({ command }) => ({ kind: 'command' as const, text: command, keys: [normalize(command)] })),
    ...headings.map((text) => toField(read, 'heading', text)),
    ...aliases.map((text) => toField(read, 'alias', text)),
  ],
});

/**
 * wikiトップのリスト（content/guide/_categories.yml の分類どおり）。
 * 書き間違い（無い記事の名前）と、同じ記事を2つの分類に入れたときはビルドを止めて知らせる。
 * どの分類にも入っていない公開記事は、ビルドのログに警告を出す（リストには出ない）
 */
export async function getGuideCategories(): Promise<GuideCategoryView[]> {
  // 記事・お知らせ・パッチノートのリンクも、ここで確かめる（wikiトップはビルドで必ず作るので）
  checkContentLinks();
  const files = readArticleFiles();
  const read = await getReader();
  const bySlug = new Map(files.map((file) => [file.slug, file]));

  const check = (slug: string, where: string) => {
    if (!bySlug.has(slug)) {
      throw new Error(`wiki：${GUIDE_CATEGORIES_FILE} の「${where}」にある「${slug}」という記事が見つかりません（記事ファイルの名前を確かめてください）`);
    }
  };

  const placed = new Map<string, string>();
  for (const category of GUIDE_CATEGORIES) {
    for (const slug of category.articles) {
      check(slug, category.title);
      const other = placed.get(slug);
      if (other) {
        throw new Error(`wiki：記事「${slug}」が「${other}」と「${category.title}」の両方に入っています。1つの記事は1つの分類にだけ入れて、ほかは related に書いてください`);
      }
      placed.set(slug, category.title);
    }
    for (const slug of category.related ?? []) check(slug, `${category.title}の related`);
  }

  for (const file of files) {
    if (file.published && !placed.has(file.slug)) {
      console.warn(`wiki：記事「${file.slug}」（content/guide/${file.slug}.md）はどの分類にも入っていないので、wikiトップのリストに出ません`);
    }
  }

  // 非公開の記事（準備中）は出さない
  const visible = (slugs: string[]) =>
    slugs.flatMap((slug) => {
      const file = bySlug.get(slug);
      return file && file.published ? [toArticle(read, file)] : [];
    });

  return GUIDE_CATEGORIES.map((category) => ({
    title: category.title,
    lead: category.lead,
    articles: visible(category.articles),
    related: visible(category.related ?? []),
  })).filter((category) => category.articles.length > 0);
}

/**
 * 本文の検索用データ（/guide/search-index.json で配る）。wikiトップには入れず、検索の窓を初めて開いたときに読む。
 * 行ごとに、文字（t）・比べる形（k）・読みの比べる形（r。k と同じなら省く）と、見出しのまとまりの番号（s）を持つ
 */
export async function getGuideSearchIndex(): Promise<GuideSearchIndex> {
  const read = await getReader();
  const index: GuideSearchIndex = {};
  for (const file of readArticleFiles()) {
    if (!file.published) continue;
    index[file.slug] = {
      sections: file.body.sections,
      lines: file.body.lines.map(({ section, text }) => {
        const k = normalize(text);
        const r = read ? normalize(read(text)) : '';
        return r && r !== k ? { s: section, t: text, k, r } : { s: section, t: text, k };
      }),
    };
  }
  return index;
}

/** AI（api.1necat.net の wiki-ai）に渡す、記事1本分の中身 */
export interface GuideAiArticle {
  slug: string;
  title: string;
  /** 入っている分類（どこにも入っていなければ null） */
  category: string | null;
  description: string;
  aliases: string[];
  tags: GuideTag[];
  /** 見出しごとの本文（文字だけ）。heading が空のものは最初の見出しより前 */
  sections: { heading: string; text: string }[];
}

/**
 * AI用の記事データ（/guide/ai-index.json で配る）。api.1necat.net の wiki-ai が読み、
 * Haiku が記事と見出しを選ぶのと、答えるのに使う。公開している記事だけ
 */
export function getGuideAiIndex(): GuideAiArticle[] {
  return readArticleFiles()
    .filter((file) => file.published)
    .map((file) => ({
      slug: file.slug,
      title: file.title,
      category: getGuideCategoryTitleOf(file.slug),
      description: file.description,
      aliases: file.aliases,
      tags: file.tags,
      sections: file.body.sections
        .map((heading, i) => ({
          heading,
          text: file.body.lines.filter((line) => line.section === i).map((line) => line.text).join('\n'),
        }))
        .filter((section) => section.text),
    }));
}

/** AI に渡す、見出しごとのまとまり（文字だけ） */
export interface GuideAiSection {
  heading: string;
  text: string;
}

/**
 * AI だけが読むサーバーの基本情報（content/ai/basics.md）。記事には無いけれど答えてほしいこと。
 * 利用者の画面には出さない。ファイルが無ければ空
 */
export function getGuideAiBasics(): GuideAiSection[] {
  const file = path.join(contentDirectory, 'ai', 'basics.md');
  if (!fs.existsSync(file)) return [];
  // 手で書く短いファイルなので、記事より軽く読む。[文字](URL) のリンクはそのまま AI に渡す
  // （AI は資料の書き方をまねるので、答えでも [文字](URL) で書き、答えの枠でリンクになる）
  const sections: GuideAiSection[] = [{ heading: '', text: '' }];
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('<!--')) continue;
    const heading = line.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (heading) {
      sections.push({ heading: heading[1].replace(/\*\*/g, ''), text: '' });
      continue;
    }
    const text = line.replace(/^[-*+]\s+/, '').replace(/\*\*/g, '');
    const current = sections[sections.length - 1];
    current.text = current.text ? `${current.text}\n${text}` : text;
  }
  return sections.filter((section) => section.text);
}

// よくある質問の答え（画面用の部品）から文字だけを取り出す。段落ごとに改行し、リンクは [文字](URL) にする
function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (!isValidElement<{ children?: ReactNode; href?: string }>(node) || node.type === 'svg') return '';
  const inner = nodeText(node.props.children);
  if (node.type === 'a' && node.props.href) return `[${inner}](${node.props.href})`;
  return node.type === 'p' || node.type === 'div' ? `${inner}\n` : inner;
}

/** AI に渡す、よくある質問（/qa）の質問と答え（文字だけ） */
export function getGuideAiFaq(): { question: string; answer: string }[] {
  return faqData.map((item) => ({
    question: item.question,
    answer: nodeText(item.answer)
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('\n'),
  }));
}

/** 公開している記事の名前（/guide/[slug] のページを作るのに使う） */
export function getGuideArticleSlugs(): string[] {
  return readArticleFiles()
    .filter((file) => file.published)
    .map((file) => file.slug);
}

/** 記事1本（本文のHTML入り）。無い・非公開なら null */
export async function getGuideArticleData(slug: string): Promise<ContentData | null> {
  const file = readArticleFiles().find((item) => item.slug === slug);
  if (!file || !file.published) return null;
  return getGuideData(slug);
}

/** 記事が入っている分類の見出し（パンくずに使う）。どこにも入っていなければ null */
export function getGuideCategoryTitleOf(slug: string): string | null {
  return GUIDE_CATEGORIES.find((category) => category.articles.includes(slug))?.title ?? null;
}

/** 記事ページの左の列に出す、分類と記事の一覧（記事名だけ。公開している記事だけ） */
export interface GuideNavCategory {
  title: string;
  articles: { slug: string; title: string }[];
}

export function getGuideNav(): GuideNavCategory[] {
  const bySlug = new Map(readArticleFiles().map((file) => [file.slug, file]));
  return GUIDE_CATEGORIES.map((category) => ({
    title: category.title,
    articles: category.articles.flatMap((slug) => {
      const file = bySlug.get(slug);
      return file && file.published ? [{ slug, title: file.title }] : [];
    }),
  })).filter((category) => category.articles.length > 0);
}
