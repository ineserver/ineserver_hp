'use client';

import Link from 'next/link';
import Header from '@/components/Header';
import type { GuideArticle, GuideCategoryView } from '@/lib/guide';
import GuideTagBadge from '@/components/GuideTagBadge';
import GuideSearch from '@/components/GuideSearch';
import { trackExternalLink, trackGuideCardClick, trackGuideCtaClick } from '@/lib/analytics';

// wikiトップ（/guide）：入力欄（検索の窓は GuideSearch）・分類ごとのリスト・困ったとき の3つだけ。
// 分類と記事の並びは content/guide/_categories.yml、記事名と1行説明は各記事の設定欄から読む

const DISCORD_URL = 'https://discord.gg/tdefsEKYhp';

// ---- NEW・更新の印（以前のwikiトップと同じ条件） ----

// 記事の added（追加した日）・updated（内容を更新した日）がこの日数以内なら印を付ける
const RECENT_DAYS = 30;

type Freshness = { kind: 'new' } | { kind: 'updated'; date: string };

// date・today はどちらも YYYY-MM-DD
const isRecent = (date: string | undefined, today: string): date is string => {
    if (!date) return false;
    const days = (Date.parse(today) - Date.parse(date)) / 86_400_000;
    return days >= 0 && days <= RECENT_DAYS;
};

// 追加した後に更新しても、追加から日が浅いうちは NEW のまま
const getFreshness = (article: GuideArticle, today: string): Freshness | null => {
    if (isRecent(article.added, today)) return { kind: 'new' };
    if (isRecent(article.updated, today)) return { kind: 'updated', date: article.updated };
    return null;
};

// 2026-11-01 → 11/1
const formatShortDate = (date: string) => {
    const [, month, day] = date.split('-').map(Number);
    return `${month}/${day}`;
};

// NEW は緑で目立たせる。更新は「11/1更新」のように月日を付けて、薄い灰色で控えめにする（ineの札の黄色と紛れないように）
const FreshBadge = ({ freshness }: { freshness: Freshness }) =>
    freshness.kind === 'new' ? (
        <span className="inline-block flex-shrink-0 text-center text-[10px] font-bold leading-none whitespace-nowrap rounded px-1.5 py-1 bg-[#5b8064] text-white">NEW</span>
    ) : (
        <span className="inline-block flex-shrink-0 text-center text-[10px] font-medium leading-none whitespace-nowrap rounded px-1.5 py-1 bg-gray-100 text-gray-500 tabular-nums">
            {formatShortDate(freshness.date)}更新
        </span>
    );

// ---- 表示 ----

const ArticleRow = ({ article, category, today }: { article: GuideArticle; category: string; today: string }) => {
    const freshness = getFreshness(article, today);
    const href = `/guide/${article.slug}`;
    return (
        <li>
            <Link
                href={href}
                onClick={() => trackGuideCardClick(article.title, category, href)}
                className="group block py-2.5"
            >
                <span className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold text-[#3b5c47] group-hover:underline underline-offset-2">{article.title}</span>
                    {freshness && <FreshBadge freshness={freshness} />}
                </span>
                {/* 札（ineを利用など）は1行説明の前に同じ行で並べ、説明は札のあとに続けて折り返す */}
                {(article.tags.length > 0 || article.description) && (
                    <span className="block mt-0.5 text-xs leading-relaxed text-gray-500">
                        {article.tags.map((tag) => (
                            <span key={tag} className="mr-1 align-[1px]">
                                <GuideTagBadge tag={tag} />
                            </span>
                        ))}
                        {article.description}
                    </span>
                )}
            </Link>
        </li>
    );
};

const CategoryBlock = ({ category, today }: { category: GuideCategoryView; today: string }) => (
    <section>
        <div className="pb-2 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">{category.title}</h2>
            <p className="mt-0.5 text-sm text-gray-500">{category.lead}</p>
        </div>
        <ul className="divide-y divide-gray-100">
            {category.articles.map((article) => (
                <ArticleRow key={article.slug} article={article} category={category.title} today={today} />
            ))}
        </ul>
        {category.related.length > 0 && (
            <p className="mt-2 text-xs text-gray-500">
                関連：
                {category.related.map((article, index) => (
                    <span key={article.slug}>
                        {index > 0 && '、'}
                        <Link href={`/guide/${article.slug}`} className="text-[#3b5c47] hover:underline underline-offset-2">
                            {article.title}
                        </Link>
                    </span>
                ))}
            </p>
        )}
    </section>
);

// 困ったとき（コミュニティ・サポートと同じアイコン）
const HELP_LINKS = [
    {
        label: 'よくある質問',
        href: '/qa',
        cta: 'qa',
        icon: (
            <svg aria-hidden="true" className="w-5 h-5 text-[#5b8064]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" strokeWidth="2" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01" /></svg>
        ),
    },
    {
        label: '処罰リスト',
        href: '/bans',
        cta: 'bans',
        icon: (
            <svg aria-hidden="true" className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>
        ),
    },
    {
        label: '既知の不具合',
        href: 'https://github.com/ineserver/ineserver-Public/issues',
        cta: 'known_issues',
        external: true,
        icon: (
            <svg aria-hidden="true" className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
        ),
    },
    {
        label: 'Discordで聞く',
        href: DISCORD_URL,
        cta: 'discord',
        external: true,
        icon: (
            <svg aria-hidden="true" className="w-5 h-5 text-[#5865F2]" fill="currentColor" viewBox="0 0 24 24"><path d="M20.317 4.492c-1.53-.69-3.17-1.2-4.885-1.49a.075.075 0 0 0-.079.036c-.21.369-.444.85-.608 1.23a18.566 18.566 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.23A.077.077 0 0 0 8.562 3c-1.714.29-3.354.8-4.885 1.491a.07.07 0 0 0-.032.027C.533 9.093-.32 13.555.099 17.961a.08.08 0 0 0 .031.055 20.03 20.03 0 0 0 5.993 2.98.078.078 0 0 0 .084-.026 13.83 13.83 0 0 0 1.226-1.963.074.074 0 0 0-.041-.104 13.201 13.201 0 0 1-1.872-.878.075.075 0 0 1-.008-.125c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.764 8.18 1.764 12.061 0a.075.075 0 0 1 .079.009c.12.098.245.195.372.288a.075.075 0 0 1-.006.125c-.598.344-1.22.635-1.873.877a.075.075 0 0 0-.041.105c.36.687.772 1.341 1.225 1.962a.077.077 0 0 0 .084.028 19.963 19.963 0 0 0 6.002-2.981.076.076 0 0 0 .032-.054c.5-5.094-.838-9.52-3.549-13.442a.06.06 0 0 0-.031-.028zM8.02 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.956-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.956 2.38-2.157 2.38zm7.975 0c-1.183 0-2.157-1.069-2.157-2.38 0-1.312.955-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.946 2.38-2.157 2.38z" /></svg>
        ),
    },
];

const HelpLink = ({ link }: { link: (typeof HELP_LINKS)[number] }) => {
    const className = 'inline-flex items-center gap-2 text-sm font-semibold text-gray-900 hover:text-[#5b8064] transition-colors duration-200';
    const onClick = () => {
        trackGuideCtaClick(link.cta);
        if (link.external) trackExternalLink(link.cta, link.href);
    };
    return link.external ? (
        <a href={link.href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={className}>
            {link.icon}
            {link.label}
        </a>
    ) : (
        <Link href={link.href} onClick={onClick} className={className}>
            {link.icon}
            {link.label}
        </Link>
    );
};

interface GuideClientPageProps {
    categories: GuideCategoryView[];
    /** 日本時間の今日（YYYY-MM-DD）。NEW・更新の印に使う */
    today: string;
}

export default function GuideClientPage({ categories, today }: GuideClientPageProps) {
    return (
        <>
            <Header />

            <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pt-10 pb-16">
                <h1 className="text-3xl font-bold text-gray-900">いねさばwiki</h1>

                {/* 入力欄：押すと入力欄のまわりに検索の窓が開き、Enter か「検索」で結果を出す（GuideSearch） */}
                <div className="mt-5 mb-12">
                    <GuideSearch categories={categories} />
                </div>

                {/* リスト：分類ごとに、記事名と1行説明 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12 items-start">
                    {categories.map((category) => (
                        <CategoryBlock key={category.title} category={category} today={today} />
                    ))}
                </div>

                {/* 困ったとき */}
                <section className="mt-16">
                    <div className="pb-2 mb-4 border-b border-gray-200">
                        <h2 className="text-xl font-bold text-gray-900">困ったとき</h2>
                    </div>
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                        {HELP_LINKS.map((link) => (
                            <HelpLink key={link.label} link={link} />
                        ))}
                    </div>
                </section>
            </main>
        </>
    );
}
