'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { GuideArticle, GuideCategoryView } from '@/lib/guide';
import { findMatches, matchCommand, matchFields, normalize, sortMatches, toTerms, type ArticleMatch, type GuideSearchIndex, type SearchField } from '@/lib/guide-search';
import { trackExternalLink, trackGuideCardClick, trackGuideCtaClick } from '@/lib/analytics';

// wikiトップの検索。入力欄を押すと、入力欄のまわりに大きな窓が開き（後ろのwikiは暗くする）、探し方の例を出す。
// Enter か「検索」ボタンを押すと、窓の中に結果を出す。打っている間は結果を変えない（打ち直したら、もう一度 Enter か「検索」）。
// 入力欄はページの入力欄そのもの（位置も大きさも変わらない）で、窓はその後ろに広がる。
// 結果は「コマンド」（記事の「## コマンド」の中のコマンド）と「記事」（当たり方の強い順）。
// 記事は、空白で区切った語が1つでも当たれば出し、当たった語の数が多い順 → 段の順（コマンド → 記事名・別名 → 見出し → 札 → 本文）に並べる。
// 全部の語に当たった記事のあとに「一部の語だけ一致」の区切りを入れる。
// 記事は「パンくず（分類 › 記事 › 当たった見出し）・記事名・3行」。3行は、記事名などで当たったときは要約（まとめ）、
// 本文・見出し・コマンドで当たったときは当たった場所の行（前後1行ずつ）で、打った言葉は太字にする。
// 本文の検索用データ（/guide/search-index.json）は、窓を初めて開いたときに読む
// Esc・窓の外を押すと閉じ、打った文字も消す
//
// AI（api.1necat.net の /api/wiki-ai）：
// - 普通の検索（緑の虫眼鏡・Enter）では、Haiku が選んだ記事と見出しを結果の先頭に混ぜる。AI を使っていることは見せない
// - AI の虫眼鏡では、さらに AI（Haiku）が選ばれた記事を読んで2〜3行で答え、結果の上に別枠で出す
// - その日の AI の予算を使い切ったときや、つながらないときは、今までどおりのキーワード検索だけにする

const DISCORD_URL = 'https://discord.gg/tdefsEKYhp';
const MAX_COMMANDS = 8;
const WIKI_AI_API_BASE = process.env.NEXT_PUBLIC_WIKI_AI_API_BASE ?? 'https://api.1necat.net';
// Haiku の記事選びを待つ時間。過ぎたらキーワード検索の結果だけを出す
const SELECT_TIMEOUT_MS = 5000;
const ANSWER_TIMEOUT_MS = 30000;

/** Haiku が選んだ記事と見出し */
interface AiPick {
  slug: string;
  heading: string;
}

/** 普通の検索に混ぜる、Haiku の記事選び（off：使えなかった＝キーワード検索だけ） */
interface AiSelectState {
  query: string;
  state: 'loading' | 'done' | 'off';
  picks: AiPick[];
}

/** AI の虫眼鏡の答え（off：その日の上限に達した、error：つながらなかった） */
interface AiAnswerState {
  query: string;
  state: 'loading' | 'done' | 'off' | 'error';
  found?: boolean;
  answer?: string;
  /** 答えの元。href はリンク先（よくある質問なら /qa）。無ければ /guide/記事名 */
  sources?: { slug: string; title: string; heading: string; href?: string }[];
}

// api.1necat.net を呼ぶ（時間切れ・失敗は null）
async function postWikiAi<T>(path: string, body: unknown, timeoutMs: number): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${WIKI_AI_API_BASE}/api/wiki-ai/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// AI の虫眼鏡の印（グラデーションの虫眼鏡ときらめき）
// AI の虫眼鏡（中にきらめき）。色は文字の色（currentColor）に合わせる
const AiSearchIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
    <path fill="currentColor" d="M11 7.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
  </svg>
);

// AI の色：テーマの緑から青緑への、ごく薄いグラデーション（AIモードのボタンと、AIによる回答の枠）
const AI_SURFACE = 'border border-[#dbe8e1] bg-gradient-to-br from-[#eef6f0] via-[#e6f2ef] to-[#eef3f8]';

// 窓を開いたときに出す、探し方の例（札の形で縦に並べる。押すとその言葉で検索する）
//   ai: true の札は AIモードで答える（札の右に小さな「AIモード」の印を付ける）
const EXAMPLES: { text: string; ai?: boolean }[] = [
  { text: '土地' },
  { text: 'ineがたまる' },
  { text: '/money' },
  { text: 'いねさばで出来ることを教えて', ai: true },
];

interface ArticleHit {
  article: GuideArticle;
  category: string;
  match: ArticleMatch;
}

// 結果に出す行：当たった見出し（パンくずの3つ目）と、3行
function excerptOf({ article, match }: ArticleHit, index: GuideSearchIndex | null): { heading: string | null; lines: string[] } {
  const { field } = match;
  const body = index?.[article.slug];
  // 本文の i 行目を真ん中にして、同じ見出しの中から3行
  const around = (i: number) => {
    if (!body) return article.summary;
    const section = body.lines[i].s;
    const inSection = body.lines.map((line, n) => ({ line, n })).filter(({ line }) => line.s === section);
    const at = inSection.findIndex(({ n }) => n === i);
    const start = Math.max(0, Math.min(at - 1, inSection.length - 3));
    return inSection.slice(start, start + 3).map(({ line }) => line.t);
  };
  const headingOf = (i: number) => (body ? body.sections[body.lines[i].s] || null : null);

  if (field?.kind === 'body' && body && field.line !== undefined) {
    return { heading: headingOf(field.line), lines: around(field.line) };
  }
  if (field?.kind === 'heading') {
    const section = body ? body.sections.indexOf(field.text) : -1;
    const lines = body && section >= 0 ? body.lines.filter((line) => line.s === section).slice(0, 3).map((line) => line.t) : [];
    return { heading: field.text, lines: lines.length > 0 ? lines : article.summary };
  }
  if (field?.kind === 'command') {
    const key = normalize(field.text);
    const i = body ? body.lines.findIndex((line) => line.k.includes(key)) : -1;
    return i >= 0 ? { heading: headingOf(i), lines: around(i) } : { heading: null, lines: article.summary };
  }
  return { heading: null, lines: article.summary };
}

// 打った言葉と同じ部分を太字にする
function Emphasize({ text, terms }: { text: string; terms: string[] }) {
  const ranges = findMatches(text, terms);
  if (ranges.length === 0) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let position = 0;
  ranges.forEach((range, i) => {
    if (range.start > position) parts.push(text.slice(position, range.start));
    parts.push(
      <strong key={i} className="font-bold text-gray-900">
        {text.slice(range.start, range.end)}
      </strong>,
    );
    position = range.end;
  });
  parts.push(text.slice(position));
  return <>{parts}</>;
}

// AI の答えの書式：**太字** と [見せる文字](URL) を表示する。URL は http(s) か / で始まるものだけリンクにする。
// [] の形でなく URL がそのまま書かれていたら、URL をそのままリンクにする
const ANSWER_TOKEN = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)|(https?:\/\/[A-Za-z0-9\-._~:/?#@!$&'*+,;=%]+)/g;
const ANSWER_LINK_CLASS = 'text-[#3b5c47] underline underline-offset-2 decoration-[#3b5c47]/40 hover:decoration-[#3b5c47]';

function AnswerLink({ href, children }: { href: string; children: React.ReactNode }) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={ANSWER_LINK_CLASS}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={ANSWER_LINK_CLASS}>
      {children}
    </a>
  );
}

function AnswerText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let position = 0;
  for (const m of text.matchAll(ANSWER_TOKEN)) {
    const start = m.index ?? 0;
    if (start > position) parts.push(text.slice(position, start));
    let end = start + m[0].length;
    if (m[1] !== undefined) {
      parts.push(
        <strong key={start} className="font-bold">
          <AnswerText text={m[1]} />
        </strong>,
      );
    } else if (m[2] !== undefined) {
      parts.push(
        <AnswerLink key={start} href={m[3]}>
          {m[2]}
        </AnswerLink>,
      );
    } else {
      // 文の終わりの「.」などは URL に含めない
      const url = m[4].replace(/[.,!?:;]+$/, '');
      end = start + url.length;
      parts.push(
        <AnswerLink key={start} href={url}>
          {url}
        </AnswerLink>,
      );
    }
    position = end;
  }
  parts.push(text.slice(position));
  return <>{parts}</>;
}

interface CommandHit {
  command: string;
  description: string;
  article: GuideArticle;
}

export default function GuideSearch({ categories }: { categories: GuideCategoryView[] }) {
  // query は入力欄の文字、submitted は Enter か「検索」で決めた文字（結果はこちらで出す）
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [open, setOpen] = useState(false);
  const terms = useMemo(() => toTerms(submitted), [submitted]);
  const searched = terms.length > 0;
  const inputRef = useRef<HTMLInputElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  // 本文の検索用データ。窓を初めて開いたときに読む（読み終わるまでは、本文以外で探す）
  const [index, setIndex] = useState<GuideSearchIndex | null>(null);
  const loadingRef = useRef(false);
  useEffect(() => {
    if (!open || index || loadingRef.current) return;
    loadingRef.current = true;
    fetch('/guide/search-index.json')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: GuideSearchIndex | null) => {
        if (data) setIndex(data);
        else loadingRef.current = false;
      })
      .catch(() => {
        loadingRef.current = false;
      });
  }, [open, index]);

  // 検索方法（窓の右下のプルダウン）：おすすめ＝Haiku の記事選びを混ぜる、キーワード＝キーワード検索だけ（Haiku を呼ばない）。
  // AIモードで答えるときは、いつもおすすめ。窓を閉じるとおすすめに戻る（覚えない）
  const [method, setMethod] = useState<'recommend' | 'keyword'>('recommend');

  // AI：普通の検索に混ぜる記事選び（Haiku）と、AI の虫眼鏡の答え（これも Haiku）。古い問い合わせの返事は捨てる
  const [aiSelect, setAiSelect] = useState<AiSelectState | null>(null);
  const [aiAnswer, setAiAnswer] = useState<AiAnswerState | null>(null);
  const requestRef = useRef(0);
  // 直前の記事選び（同じ言葉で AI の虫眼鏡を押したときは、選び直さずに使う）
  const aiSelectRef = useRef<AiSelectState | null>(null);
  useEffect(() => {
    aiSelectRef.current = aiSelect;
  }, [aiSelect]);

  // 本文の行を、絞り込みで当てる項目にしたもの（記事の名前ごと）
  const bodyFields = useMemo(() => {
    const map = new Map<string, SearchField[]>();
    if (!index) return map;
    for (const [slug, body] of Object.entries(index)) {
      map.set(
        slug,
        body.lines.map((line, i) => ({ kind: 'body' as const, text: line.t, keys: line.r ? [line.k, line.r] : [line.k], line: i })),
      );
    }
    return map;
  }, [index]);

  // コマンド：記事の「## コマンド」の中のコマンドのうち、打った言葉をすべて含むもの
  const commandHits = useMemo<CommandHit[]>(() => {
    if (!searched) return [];
    return categories
      .flatMap((category) =>
        category.articles.flatMap((article) =>
          article.commands.filter(({ command }) => matchCommand(command, terms)).map(({ command, description }) => ({ command, description, article })),
        ),
      )
      .slice(0, MAX_COMMANDS);
  }, [categories, terms, searched]);

  // 記事：当たり方の強い順（同じ強さなら、wikiトップの並び順）
  const articleHits = useMemo<ArticleHit[]>(() => {
    if (!searched) return [];
    const hits = categories.flatMap((category) =>
      category.articles.flatMap((article) => {
        const fields = [...article.search, ...(bodyFields.get(article.slug) ?? [])];
        const match = matchFields(fields, terms);
        return match ? [{ article, category: category.title, match }] : [];
      }),
    );
    const keywordHits = sortMatches(hits);

    // 検索方法がキーワードなら、キーワード検索の順だけ（AIモードで答えたときは、いつもおすすめ）
    if (method === 'keyword' && !(aiAnswer && aiAnswer.query === submitted)) return keywordHits;

    // Haiku が選んだ記事を先頭に（選んだ順。見出しがあれば、その見出しの場所を出す）。残りはキーワード検索の順
    const picks = aiSelect && aiSelect.query === submitted && aiSelect.state === 'done' ? aiSelect.picks : [];
    if (picks.length === 0) return keywordHits;
    const placeOf = new Map<string, { article: GuideArticle; category: string }>();
    for (const category of categories) for (const article of category.articles) placeOf.set(article.slug, { article, category: category.title });
    const picked: ArticleHit[] = picks.flatMap((pick) => {
      const place = placeOf.get(pick.slug);
      if (!place) return [];
      const keywordHit = keywordHits.find((hit) => hit.article.slug === pick.slug);
      const field: SearchField | null = pick.heading ? { kind: 'heading', text: pick.heading, keys: [] } : (keywordHit?.match.field ?? null);
      return [{ ...place, match: { count: terms.length, tier: -1, field } }];
    });
    const pickedSlugs = new Set(picked.map((hit) => hit.article.slug));
    return [...picked, ...keywordHits.filter((hit) => !pickedSlugs.has(hit.article.slug))];
  }, [categories, terms, searched, bodyFields, aiSelect, aiAnswer, method, submitted]);

  // キーワード検索で当たった上位3本（見出しか本文で当たったときは、その見出しも）
  const keywordPicks = (text: string): AiPick[] => {
    const words = toTerms(text);
    if (words.length === 0) return [];
    const hits = categories.flatMap((category) =>
      category.articles.flatMap((article) => {
        const match = matchFields([...article.search, ...(bodyFields.get(article.slug) ?? [])], words);
        return match ? [{ article, category: category.title, match }] : [];
      }),
    );
    return sortMatches(hits)
      .slice(0, 3)
      .map((hit) => {
        const field = hit.match.field;
        let heading = field?.kind === 'heading' ? field.text : '';
        if (field?.kind === 'body' && field.line !== undefined && index?.[hit.article.slug]) {
          const body = index[hit.article.slug];
          heading = body.sections[body.lines[field.line].s] || '';
        }
        return { slug: hit.article.slug, heading };
      });
  };

  // 検索する。withAnswer のときは、Haiku の記事選びのあとに答えも作る。
  // useSelect が false（検索方法がキーワード）のときは、Haiku を呼ばずにキーワード検索だけにする
  const runSearch = async (text: string, withAnswer: boolean, useSelect = withAnswer || method === 'recommend') => {
    const q = text.trim();
    if (!q) return;
    const request = ++requestRef.current;
    setQuery(q);
    setSubmitted(q);
    setOpen(true);
    setAiAnswer(withAnswer ? { query: q, state: 'loading' } : null);
    if (!useSelect) {
      setAiSelect(null);
      return;
    }

    // 同じ言葉の記事選びが済んでいれば、それを使う（AI の虫眼鏡を押したとき）
    const previous = aiSelectRef.current;
    const reuse = withAnswer && previous && previous.query === q && previous.state === 'done';
    if (!reuse) setAiSelect({ query: q, state: 'loading', picks: [] });
    const selected = reuse
      ? { results: previous.picks }
      : await postWikiAi<{ fallback?: boolean; results?: AiPick[] }>('select', { q }, SELECT_TIMEOUT_MS);
    if (request !== requestRef.current) return;
    const picks = selected && !selected.fallback && Array.isArray(selected.results) ? selected.results : null;
    setAiSelect({ query: q, state: picks ? 'done' : 'off', picks: picks ?? [] });
    if (!withAnswer) return;
    // その日の上限に達したとき・つながらなかったときは、答えを作らない
    if (selected?.fallback) {
      setAiAnswer({ query: q, state: 'off' });
      return;
    }
    if (!picks) {
      setAiAnswer({ query: q, state: 'error' });
      return;
    }

    // Haiku が1本も選ばなかったときは、キーワード検索で当たった上位の記事を読ませる
    const answerPicks = picks.length > 0 ? picks : keywordPicks(q);
    const answered = await postWikiAi<{ fallback?: boolean; found?: boolean; answer?: string; sources?: AiAnswerState['sources'] }>(
      'answer',
      { q, results: answerPicks.slice(0, 3) },
      ANSWER_TIMEOUT_MS,
    );
    if (request !== requestRef.current) return;
    if (!answered) setAiAnswer({ query: q, state: 'error' });
    else if (answered.fallback) setAiAnswer({ query: q, state: 'off' });
    else setAiAnswer({ query: q, state: 'done', found: answered.found, answer: answered.answer, sources: answered.sources ?? [] });
  };

  // 検索方法を変えたとき。おすすめに戻したら、今の言葉でまだ記事選びをしていなければ選ぶ
  const changeMethod = (next: 'recommend' | 'keyword') => {
    setMethod(next);
    const previous = aiSelectRef.current;
    if (next === 'recommend' && submitted && !(previous && previous.query === submitted && previous.state === 'done')) {
      void runSearch(submitted, false, true);
    }
  };

  const close = () => {
    requestRef.current++;
    setOpen(false);
    setMethod('recommend');
    setQuery('');
    setSubmitted('');
    setAiSelect(null);
    setAiAnswer(null);
    inputRef.current?.blur();
  };

  // 例を押したとき：その言葉を入れて検索する
  const runExample = (text: string, withAnswer = false) => {
    void runSearch(text, withAnswer);
    inputRef.current?.focus();
  };

  const submit = () => {
    void runSearch(query, false);
  };

  // 「検索」ボタン（form の送信）。押したあとも続けて打てるように、入力欄に戻す
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
    inputRef.current?.focus();
  };

  // AI の虫眼鏡
  const askAi = () => {
    void runSearch(query, true);
    inputRef.current?.focus();
  };

  // Enter は自分で受ける。日本語の変換を確定する Enter では検索しない
  // （Safari などは確定の Enter を普通の Enter として送ってくることがあるので、isComposing と keyCode 229 の両方で見分ける）
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    submit();
  };

  // 開いている間は、後ろのページが動かないようにする。窓は結果の数にかかわらず、画面の下の近くまでの大きさにする
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const top = inputRef.current?.getBoundingClientRect().top ?? 0;
      setHeight(Math.max(240, window.innerHeight - top - 8));
    };
    update();
    // スクロールバーが消える分だけ右に余白を足して、入力欄の位置がずれないようにする
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const previous = { overflow: document.body.style.overflow, paddingRight: document.body.style.paddingRight };
    document.body.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    window.addEventListener('resize', update);
    return () => {
      document.body.style.overflow = previous.overflow;
      document.body.style.paddingRight = previous.paddingRight;
      window.removeEventListener('resize', update);
    };
  }, [open]);

  // Esc で閉じる
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        requestRef.current++;
        setOpen(false);
        setMethod('recommend');
        setQuery('');
        setSubmitted('');
        setAiSelect(null);
        setAiAnswer(null);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Haiku の記事選びを待っている間は、結果を出さずに待つ（待つのは最大 SELECT_TIMEOUT_MS）
  const selecting = searched && aiSelect?.query === submitted && aiSelect.state === 'loading';
  const nothing = searched && !selecting && commandHits.length === 0 && articleHits.length === 0;
  const answer = aiAnswer && aiAnswer.query === submitted ? aiAnswer : null;

  return (
    <>
      {/* 後ろのページ（ヘッダーも含む）を暗くする。押すと閉じる */}
      {open && <div className="fixed inset-0 z-[60] bg-black/40" onClick={close} aria-hidden="true" />}

      <div className={`relative ${open ? 'z-[70]' : ''}`}>
        {/* 窓：入力欄のまわりに広がる（入力欄より前に置き、入力欄の後ろに描く） */}
        {open && (
          <div
            role="dialog"
            aria-label="wikiの検索"
            className="absolute -left-3 -right-3 -top-3 sm:-left-4 sm:-right-4 sm:-top-4 flex flex-col rounded-xl bg-white border border-gray-200 shadow-2xl overflow-hidden"
            style={height ? { height } : undefined}
          >
            {/* 入力欄の分の空き（窓の内側の余白＋入力欄の高さ48px＋すき間） */}
            <div className="flex-shrink-0 h-[68px] sm:h-[76px]" />

            <div className="min-h-0 flex-1 overflow-y-auto px-3 sm:px-4 pb-2" aria-live="polite">
              {/* まだ検索していないとき：探し方の例（札の形で縦に並べる） */}
              {!searched && (
                <ul className="flex flex-col items-start gap-2 px-2 pt-1">
                  {EXAMPLES.map((example) => (
                    <li key={example.text}>
                      <button
                        type="button"
                        onClick={() => runExample(example.text, example.ai)}
                        className={`inline-flex items-center rounded bg-gray-100 px-2.5 py-1 text-sm text-gray-700 hover:bg-[#eef4ef] hover:text-[#3b5c47] transition-colors duration-150 cursor-pointer ${example.text.startsWith('/') ? 'font-mono' : ''}`}
                      >
                        {example.text}
                        {example.ai && (
                          <span className={`ml-1.5 inline-flex items-center gap-[3px] h-5 pl-[5px] pr-[7px] rounded-full ${AI_SURFACE} text-[11px] font-bold text-[#3b5c47]`}>
                            <AiSearchIcon className="w-3 h-3 text-[#5b8064]" />
                            AIモード
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* AI の虫眼鏡の答え。結果の上に別枠で出す */}
              {searched && answer && (
                <section className={`mx-1 mb-4 rounded-lg ${AI_SURFACE} px-4 py-3`} aria-live="polite">
                  <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#3b5c47]">
                    <AiSearchIcon className="w-4 h-4 text-[#5b8064]" />
                    AIによる回答
                  </h2>
                  {answer.state === 'loading' && <p className="mt-2 text-sm text-gray-500 animate-pulse">記事を読んで答えを作っています…</p>}
                  {answer.state === 'off' && <p className="mt-2 text-sm text-gray-600">今日のAIの上限に達したため、通常の検索結果を表示しています。</p>}
                  {answer.state === 'error' && <p className="mt-2 text-sm text-gray-600">答えを作れませんでした。下の検索結果をご覧ください。</p>}
                  {answer.state === 'done' && (
                    <>
                      <p className="mt-2 text-sm leading-relaxed text-gray-900 whitespace-pre-line">
                        <AnswerText text={answer.answer ?? ''} />
                      </p>
                      {answer.found && answer.sources && answer.sources.length > 0 && (
                        <p className="mt-2 text-xs text-gray-500">
                          出典：
                          {answer.sources.map((source, i) => (
                            <span key={source.slug}>
                              {i > 0 && '、'}
                              <Link href={source.href ?? `/guide/${source.slug}`} className="text-[#3b5c47] hover:underline underline-offset-2">
                                {source.title}
                                {source.heading && ` › ${source.heading}`}
                              </Link>
                            </span>
                          ))}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-gray-400">AIによる回答は間違えることがあります。</p>
                    </>
                  )}
                </section>
              )}

              {selecting && <p className="px-2 py-6 text-center text-sm text-gray-400 animate-pulse">探しています…</p>}

              {!selecting && commandHits.length > 0 && (
                <section className="mb-3">
                  <h2 className="px-2 mb-1 text-xs font-bold text-gray-500">コマンド</h2>
                  <ul>
                    {commandHits.map(({ command, description, article }) => {
                      const href = `/guide/${article.slug}#コマンド`;
                      return (
                        <li key={`${article.slug}-${command}`}>
                          {/* PC：コマンド : 説明 …… 記事を見る（1行）。スマホ：1行目にコマンドと「記事を見る」、2行目に説明 */}
                          <Link
                            href={href}
                            onClick={() => trackGuideCardClick(article.title, 'search_command', href)}
                            className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-2 py-2 rounded-md hover:bg-[#eef4ef] sm:flex sm:items-center"
                          >
                            <code className="justify-self-start font-mono text-[13px] text-gray-900 bg-gray-100 rounded px-1.5 py-0.5 [overflow-wrap:anywhere] sm:whitespace-nowrap">{command}</code>
                            <span className="pt-0.5 text-xs font-medium text-[#3b5c47] whitespace-nowrap group-hover:underline underline-offset-2 sm:order-last sm:ml-auto sm:pt-0">記事を見る →</span>
                            {description && (
                              <>
                                <span className="hidden sm:inline text-gray-400">:</span>
                                <span className="col-span-2 min-w-0 text-sm text-gray-600 sm:flex-1 sm:truncate">{description}</span>
                              </>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {!selecting && articleHits.length > 0 && (
                <section>
                  <ul>
                    {articleHits.map((hit, position) => {
                      const { article, category } = hit;
                      const { heading, lines } = excerptOf(hit, index);
                      const href = `/guide/${article.slug}`;
                      // 語が2つ以上のとき、一部の語だけ当たった記事の始まりに区切りを入れる
                      const partial = terms.length > 1 && hit.match.count < terms.length;
                      const firstPartial = partial && (position === 0 || articleHits[position - 1].match.count === terms.length);
                      return (
                        <li key={article.slug}>
                          {firstPartial && (
                            <div className={`flex items-center gap-3 px-2 ${position === 0 ? 'pt-1' : 'pt-3'} pb-1 text-[11px] text-gray-400`}>
                              <span className="whitespace-nowrap">一部の語だけ一致</span>
                              <span className="h-px flex-1 bg-gray-200" />
                            </div>
                          )}
                          <Link
                            href={href}
                            onClick={() => trackGuideCardClick(article.title, 'search', href)}
                            className="group block px-2 py-4 rounded-md hover:bg-[#eef4ef]"
                          >
                            {/* パンくず：分類 › 記事 › 当たった見出し（9px）。記事名は説明文（12px）の1.8倍（21.6px） */}
                            <span className="block text-[9px] leading-snug text-gray-500 truncate">
                              {category} › {article.title}
                              {heading && (
                                <>
                                  {' › '}
                                  <span className="font-medium text-gray-700">{heading}</span>
                                </>
                              )}
                            </span>
                            <span className="block mt-1 text-[21.6px] leading-snug font-semibold text-[#3b5c47] group-hover:underline underline-offset-2">{article.title}</span>
                            {/* 3行：要約、または当たった場所の行。打った言葉は太字 */}
                            {lines.length > 0 && (
                              <span className="mt-1.5 text-xs leading-relaxed text-gray-600 line-clamp-3">
                                {lines.map((line, i) => (
                                  <span key={i} className="block">
                                    <Emphasize text={line} terms={terms} />
                                  </span>
                                ))}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {/* 本文の検索用データを読み終わる前は「見つからない」と言わずに待つ */}
              {nothing && (
                <p className="px-2 py-6 text-center text-sm text-gray-500">
                  {index ? `「${submitted}」に合う記事・コマンドは見つかりませんでした。` : '本文を読み込んでいます…'}
                </p>
              )}
            </div>

            <div className="flex-shrink-0 flex items-center justify-between gap-4 px-5 sm:px-6 py-2.5 border-t border-gray-100 text-xs text-gray-500">
              <span>
                見つからないときは
                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackGuideCtaClick(nothing ? 'discord_no_hit' : 'discord_search');
                    trackExternalLink('discord', DISCORD_URL);
                  }}
                  className="ml-1 font-semibold text-[#5865F2] hover:underline underline-offset-2"
                >
                  Discordで聞く
                </a>
              </span>
              {/* 検索方法（AIモードで答えたときは出さない。そのときはいつもおすすめ） */}
              {searched && !answer && (
                <label className="flex flex-shrink-0 items-center gap-1.5">
                  検索方法：
                  <select
                    value={method}
                    onChange={(event) => changeMethod(event.target.value as 'recommend' | 'keyword')}
                    className="rounded border border-gray-200 bg-white px-1.5 py-0.5 text-xs text-gray-700 focus:outline-none focus:border-[#5b8064] cursor-pointer"
                  >
                    <option value="recommend">おすすめ</option>
                    <option value="keyword">キーワード</option>
                  </select>
                </label>
              )}
            </div>
          </div>
        )}

        {/* 入力欄（ページの入力欄そのもの。開いても位置と大きさは変わらない）。Enter か「検索」で結果を出す */}
        <form role="search" onSubmit={onSubmit} className="relative">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setOpen(true)}
            placeholder="いねさばを検索する"
            aria-label="いねさばを検索する"
            enterKeyHint="search"
            className={`w-full h-12 pl-4 pr-40 rounded-lg border border-gray-300 bg-white text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#5b8064] focus:ring-2 focus:ring-[#5b8064]/30`}
          />
          {/* 入力欄の右：検索ボタン（緑の虫眼鏡）と、右端に AIモード（記事を読んで答える） */}
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <button
              type="submit"
              aria-label="検索"
              title="検索"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[#5b8064] hover:bg-[#eef4ef] hover:text-[#3b5c47] transition-colors duration-200 cursor-pointer"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={askAi}
              title="AIが記事を読んで答えます"
              className={`inline-flex items-center gap-1 h-[34px] pl-[9px] pr-3 rounded-full ${AI_SURFACE} text-[13px] font-bold text-[#3b5c47] whitespace-nowrap hover:brightness-[0.97] transition duration-200 cursor-pointer`}
            >
              <AiSearchIcon className="w-[18px] h-[18px] text-[#5b8064]" />
              AIモード
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
