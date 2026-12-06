'use client';

import { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Breadcrumb from '@/components/Breadcrumb';
import ArticleBody from '@/components/ArticleBody';
import GuideTagBadge from '@/components/GuideTagBadge';
import type { GuideTag } from '@/lib/guide-tags';
import type { GuideSections } from '@/lib/guide-sections';
import type { GuideNavCategory } from '@/lib/guide';

// wikiの記事ページ。上から 題名・札・サブタイトル（1行説明）→ まとめ → もくじ → 内容 → コマンド。
// PC（lg以上）では左の列に7分類を並べ、今の記事の分類だけ開いて今の記事を強調する（スクロールしても止まったまま。ほかの分類は押すと開く）。スマホでは出さない。
// 本文を「まとめ」「内容」「コマンド」に分けるのは src/lib/guide-sections.ts。記事の画像（image）は出さない

interface GuideArticlePageProps {
  title: string;
  description: string;
  tags: GuideTag[];
  sections: GuideSections;
  /** 左の列の分類と記事の一覧 */
  nav: GuideNavCategory[];
  /** 今の記事のファイル名（左の列で強調する） */
  currentSlug: string;
}

// 左の列：7分類。今の記事の分類だけ最初から開き、ほかは押すと開く
function GuideSidebar({ nav, currentSlug }: { nav: GuideNavCategory[]; currentSlug: string }) {
  const currentCategory = nav.find((category) => category.articles.some((article) => article.slug === currentSlug))?.title;
  const [openCategories, setOpenCategories] = useState<Set<string>>(() => new Set(currentCategory ? [currentCategory] : []));
  const toggle = (title: string) =>
    setOpenCategories((previous) => {
      const next = new Set(previous);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });

  return (
    // 背景はトップページの右の列と同じ（ごく薄いグレーの面・角丸8px・内側の余白20px）
    <nav aria-label="wikiの分類" className="sticky top-[5.5rem] max-h-[calc(100vh-6.5rem)] overflow-y-auto rounded-lg bg-gray-50 p-5">
      <Link href="/guide" className="inline-flex items-center gap-1 mb-3 text-sm font-semibold text-[#3b5c47] hover:underline underline-offset-2">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        </svg>
        いねさばwiki
      </Link>
      <ul className="space-y-0.5">
        {nav.map((category) => {
          const open = openCategories.has(category.title);
          return (
            <li key={category.title}>
              <button
                type="button"
                onClick={() => toggle(category.title)}
                aria-expanded={open}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left text-sm hover:bg-white cursor-pointer ${open ? 'font-bold text-gray-900' : 'text-gray-700'}`}
              >
                <svg className={`w-3 h-3 flex-shrink-0 text-gray-400 transition-transform duration-150 ${open ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                </svg>
                {category.title}
              </button>
              {open && (
                <ul className="mt-0.5 mb-1.5 space-y-0.5">
                  {category.articles.map((article) => {
                    const current = article.slug === currentSlug;
                    return (
                      <li key={article.slug}>
                        <Link
                          href={`/guide/${article.slug}`}
                          aria-current={current ? 'page' : undefined}
                          className={`block py-1.5 pr-2 rounded-md text-[13px] leading-snug ${
                            current
                              ? 'pl-6 bg-[#eef4ef] font-semibold text-[#3b5c47]'
                              : 'pl-6 text-gray-600 hover:bg-white hover:text-[#3b5c47]'
                          }`}
                        >
                          {article.title}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function GuideArticlePage({ title, description, tags, sections, nav, currentSlug }: GuideArticlePageProps) {
  // パンくず：いねさば › いねさばwiki › 分類（リンクなし） › 記事
  const category = nav.find((item) => item.articles.some((article) => article.slug === currentSlug))?.title;
  const [isTocOpen, setIsTocOpen] = useState(false);
  const { summaryHtml, bodyHtml, commandsHtml, toc } = sections;
  const minLevel = toc.length > 0 ? Math.min(...toc.map((item) => item.level)) : 1;

  return (
    <div className="bg-white flex flex-col h-full">
      <Header />

      {/* 全体の幅はトップページと同じ（最大1280px・左右24px）。PCでは記事の列いっぱいに記事を広げる */}
      <div className="flex-grow w-full max-w-7xl mx-auto lg:px-6 lg:grid lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-14">
        {/* 左の列（PCだけ） */}
        <aside className="hidden lg:block pt-6">
          <GuideSidebar nav={nav} currentSlug={currentSlug} />
        </aside>

        {/* 上の余白（pt-7）で、パンくずを左の列の1行目（いねさばwiki）と同じ高さにそろえる。スマホも同じだけ下げる */}
        <div className="min-w-0 pt-7">
          <Breadcrumb
            items={[{ label: 'いねさば', href: '/' }, { label: 'いねさばwiki', href: '/guide' }, ...(category ? [{ label: category }] : []), { label: title }]}
            containerClassName="px-5 lg:px-0"
          />

          {/* 縦の間隔（見た目の間隔）：パンくず→題名 40、題名→札→説明 24、説明→まとめ 40、まとめ→もくじ 24、本文・コマンド・フッターの上 56。
              題名と説明は text-trim で行間の余白を切り、margin の値がそのまま見た目の間隔になるようにする。本文の中は .article-flow（globals.css） */}
          <article className="w-full px-5 lg:px-0 pt-6 pb-8">
            {/* 題名・札・サブタイトル */}
            <header>
              <h1 className="text-trim text-4xl font-bold text-gray-900">{title}</h1>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-6">
                  {tags.map((tag) => (
                    <GuideTagBadge key={tag} tag={tag} size="md" />
                  ))}
                </div>
              )}
              {description && <p className="text-trim mt-6 text-xl text-gray-600 leading-relaxed">{description}</p>}
            </header>

            {/* まとめ */}
            {summaryHtml !== null && (
              <section className="mt-10 rounded-lg bg-[#eef4ef] px-5 py-4 [&_.markdown-content>*:first-child]:mt-0 [&_.markdown-content>*:last-child]:mb-0">
                <h2 className="mb-2 text-sm font-bold text-[#3b5c47]">まとめ</h2>
                <ArticleBody html={summaryHtml} />
              </section>
            )}

            {/* もくじ（押すと開く） */}
            {toc.length > 0 && (
              <nav className={`${summaryHtml !== null ? 'mt-6' : 'mt-10'} bg-gray-50 border border-gray-200 rounded-lg overflow-hidden`}>
                <button
                  onClick={() => setIsTocOpen(!isTocOpen)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-gray-100 transition-colors duration-200 cursor-pointer"
                  aria-expanded={isTocOpen}
                  aria-controls="table-of-contents"
                >
                  <h2 className="text-lg font-bold text-gray-900 flex items-center">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    もくじ
                  </h2>
                  <svg className={`w-5 h-5 text-gray-600 transition-transform duration-200 ${isTocOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <div
                  id="table-of-contents"
                  className={`overflow-hidden transition-all duration-300 ${isTocOpen ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}
                >
                  <ul className="px-6 pt-4 pb-4 space-y-2">
                    {toc.map((item) => (
                      <li key={item.id} style={{ marginLeft: `${item.level - minLevel}rem` }} className="text-sm">
                        <a href={`#${item.id}`} className="text-[#5b8064] hover:text-[#4a6b55] hover:underline transition-colors duration-200">
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>
            )}

            {/* 内容 */}
            {bodyHtml.trim() !== '' && (
              <div className="article-flow mt-14">
                <ArticleBody html={bodyHtml} />
              </div>
            )}

            {/* コマンド */}
            {commandsHtml !== null && (
              <div className="article-flow mt-14">
                <ArticleBody html={commandsHtml} />
              </div>
            )}

            {/* フッター */}
            <footer className="mt-14 pt-8 border-t border-gray-200">
              <Link href="/guide" className="inline-flex items-center text-[#5b8064] font-medium transition-colors duration-200">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                いねさばwiki に戻る
              </Link>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
