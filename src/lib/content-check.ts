import fs from 'fs';
import path from 'path';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { parseFrontMatter } from './front-matter-parser';

// 記事・お知らせ・パッチノートの中のリンクを確かめる。wikiトップを作るときに動く（ビルドで必ず通る）。
// 動くのはビルドと開発中（npm run dev）だけ。公開後のサーバーでは確かめない（checkContentLinks の説明を参照）。
//
// 止めるもの（ビルドがエラーになる）
// - [文字](https://www.1necat.net/…) のように、サイト内のページを https:// から書いたリンク → [文字](/…) と書く
//   （文の中にむき出しで書いた URL は、URL のまま見せたいこともあるのでよい。行き先は確かめる）
// - localhost・127.0.0.1 へのリンク（手元で確かめたときの URL を貼ってしまったもの）
// - 無いページへのリンク：/guide/記事名・/announcements/〜・/patch-notes/〜 は記事ファイルが、ほかの /〜 はページがあるか
// 知らせるもの（ビルドのログに出す。止めない）
// - サイトの外への http:// のリンク（https:// にできないか確かめる）

const root = process.cwd();
const contentDirectory = path.join(root, 'content');

interface Problem {
  file: string;
  message: string;
}

const SITE_HOSTS = new Set(['www.1necat.net', '1necat.net']);

// 記事ファイルの名前 → 公開しているか（published: false なら false）
function readPublished(dir: string, toSlug: (id: string) => string = (id) => id): Map<string, boolean> {
  const map = new Map<string, boolean>();
  const full = path.join(contentDirectory, dir);
  if (!fs.existsSync(full)) return map;
  for (const name of fs.readdirSync(full)) {
    if (!name.endsWith('.md')) continue;
    const { data } = parseFrontMatter(fs.readFileSync(path.join(full, name), 'utf8').replace(/\r\n/g, '\n'));
    map.set(toSlug(name.replace(/\.md$/, '')), data.published !== false);
  }
  return map;
}

// src/app の下に、そのパスのページ（page.tsx）か API（route.ts）があるか。[slug] のようなフォルダにも当てる
function hasAppRoute(pathname: string): boolean {
  let dir = path.join(root, 'src', 'app');
  for (const segment of pathname.split('/').filter(Boolean)) {
    const exact = path.join(dir, segment);
    if (fs.existsSync(exact) && fs.statSync(exact).isDirectory()) {
      dir = exact;
      continue;
    }
    const dynamic = fs.readdirSync(dir).find((name) => /^\[[^\]]+\]$/.test(name));
    if (!dynamic) return false;
    dir = path.join(dir, dynamic);
  }
  return ['page.tsx', 'page.ts', 'route.ts'].some((name) => fs.existsSync(path.join(dir, name)));
}

export function findContentLinkProblems(): { errors: Problem[]; warnings: Problem[] } {
  const guide = readPublished('guide');
  const announcements = readPublished('announcements');
  // パッチノートの URL は、ファイルの名前の「.」を「-」にしたもの（src/lib/patch-notes.ts と同じ）
  const patchNotes = readPublished('patch-notes', (id) => id.replace(/\./g, '-'));

  // サイト内のパス（/〜）が行き先として正しいか。正しくなければ理由を返す
  const checkPath = (raw: string): string | null => {
    let pathname: string;
    try {
      pathname = decodeURI(raw.split(/[?#]/)[0]).replace(/\/+$/, '') || '/';
    } catch {
      return `「${raw}」は URL として読めません`;
    }
    const [, section, slug, extra] = pathname.split('/');
    const known = (map: Map<string, boolean>, label: string) => {
      if (extra !== undefined || !map.has(slug)) return `「${raw}」という${label}はありません`;
      if (!map.get(slug)) return `「${raw}」の${label}は非公開（published: false）です`;
      return null;
    };
    if (section === 'guide' && slug) return known(guide, '記事');
    if (section === 'announcements' && slug) return known(announcements, 'お知らせ');
    if (section === 'patch-notes' && slug) return known(patchNotes, 'パッチノート');
    if (fs.existsSync(path.join(root, 'public', pathname)) && pathname !== '/') return null;
    return hasAppRoute(pathname) ? null : `「${raw}」というページはありません`;
  };

  const errors: Problem[] = [];
  const warnings: Problem[] = [];
  const files = [
    ...['guide', 'announcements', 'patch-notes'].flatMap((dir) =>
      fs.existsSync(path.join(contentDirectory, dir))
        ? fs.readdirSync(path.join(contentDirectory, dir)).filter((name) => name.endsWith('.md')).map((name) => `content/${dir}/${name}`)
        : [],
    ),
  ];

  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    // [文字](行き先) と ![説明](画像) の行き先
    const linked = [...text.matchAll(/\]\(\s*<?([^)\s>]+)>?/g)].map((m) => m[1]);
    // 文の中にむき出しで書いた URL（[文字](…) の行き先を除いたあとで探す）
    const bare = [...text.replace(/\]\(\s*<?[^)\s>]+>?/g, '](').matchAll(/https?:\/\/[A-Za-z0-9\-._~:/?#@!$&'*+,;=%]+/g)]
      .map((m) => m[0].replace(/[.,:;!?']+$/, ''));

    for (const [url, isLink] of [...linked.map((u) => [u, true] as const), ...bare.map((u) => [u, false] as const)]) {
      if (url.startsWith('/') && !url.startsWith('//')) {
        const problem = checkPath(url);
        if (problem) errors.push({ file, message: problem });
        continue;
      }
      if (!/^https?:\/\//i.test(url)) continue; // mailto: や #見出し など
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        errors.push({ file, message: `「${url}」は URL として読めません` });
        continue;
      }
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        errors.push({ file, message: `「${url}」は手元の URL（localhost）です。公開しているページの URL にしてください` });
        continue;
      }
      if (SITE_HOSTS.has(parsed.hostname)) {
        const sitePath = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        if (isLink) errors.push({ file, message: `「${url}」は「${sitePath}」と書いてください（サイト内のページは /… の形で書く）` });
        const problem = checkPath(sitePath);
        if (problem) errors.push({ file, message: problem });
        continue;
      }
      if (parsed.protocol === 'http:') warnings.push({ file, message: `「${url}」は http:// です。https:// にできないか確かめてください` });
    }
  }
  return { errors, warnings };
}

let checked = false;

/**
 * リンクを確かめる。直すものがあればビルドを止めて、全部まとめて知らせる（ビルドでは、通ったら2回目から確かめない）。
 * wikiトップは公開後もサーバーで1時間ごとに作り直すが、そのときは確かめない。
 * ページがあるかは src/app のソースを見て調べるので、ソースの無いサーバーではエラーになり、wikiトップが500になるため
 */
export function checkContentLinks(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) return;
  if (checked) return;
  const { errors, warnings } = findContentLinkProblems();
  for (const { file, message } of warnings) console.warn(`リンク：${file} の${message}`);
  if (errors.length > 0) {
    throw new Error(`リンクを直してください\n${errors.map(({ file, message }) => `- ${file}：${message}`).join('\n')}`);
  }
  // 開発中（npm run dev）は記事を書き換えながら見るので、毎回確かめる
  if (isProduction) checked = true;
}
