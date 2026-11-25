'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import SectionHeading from '@/components/SectionHeading';

// トップのニュース欄：お知らせとパッチノートを新しい順に5件並べる（本文は出さず、題名と1行の説明だけ）。
// 「すべて／重要なお知らせ／お知らせ／パッチノート」で切り替えられる。
// ピックアップのお知らせは上のイベント欄と重なるので出さない（page.tsx で除く）

export interface NewsItem {
    kind: 'announcement' | 'patch';
    id: string;
    title: string;
    /** 一覧で題名の下に出す1行（パッチノートは空） */
    description: string;
    /** 表示用の日付（2026年11月21日） */
    date: string;
    href: string;
    important?: boolean;
}

/** 切り替えの種類 */
export type NewsTab = 'all' | 'important' | 'normal' | 'patch';

/** 切り替えごとの中身（新しい順に5件） */
export type NewsByTab = Record<NewsTab, NewsItem[]>;

const getTag = (item: NewsItem) => {
    if (item.kind === 'patch') return { label: 'パッチノート', className: 'bg-green-100 text-green-800' };
    if (item.important) return { label: '重要なお知らせ', className: 'bg-red-100 text-red-800' };
    return { label: 'お知らせ', className: 'bg-gray-100 text-gray-800' };
};

// 札の角丸は、トップのほかの札（予告・開催中・確定・人気など）と同じ4pxにする
const Tag = ({ item, className = '' }: { item: NewsItem; className?: string }) => {
    const tag = getTag(item);
    return (
        <span className={`inline-flex items-center px-3 py-1 rounded text-xs font-medium ${tag.className} ${className}`}>
            {tag.label}
        </span>
    );
};

// 1件分の行（以前のトップのお知らせ一覧と同じ見た目）
const NewsRow = ({ item }: { item: NewsItem }) => (
    <div className="py-4">
        {/* モバイル表示 */}
        <div className="sm:hidden space-y-3">
            <div className="flex items-center justify-between">
                <Tag item={item} />
                <span className="text-sm text-gray-500">{item.date}</span>
            </div>
            <Link href={item.href}>
                <h3 className="text-lg font-semibold text-gray-900 hover:text-[#5b8064] transition-colors duration-200">{item.title}</h3>
            </Link>
            {item.description && <p className="text-gray-600 text-sm leading-relaxed">{item.description}</p>}
        </div>

        {/* PC表示 */}
        <div className="hidden sm:flex items-start justify-between">
            <div className="flex items-start space-x-4 flex-1">
                {/* 札（高さ24px）は、題名（1行28px）の1行目の真ん中にそろえる */}
                <Tag item={item} className="flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                    <Link href={item.href}>
                        <h3 className="text-lg font-semibold text-gray-900 hover:text-[#5b8064] transition-colors duration-200 mb-1">{item.title}</h3>
                    </Link>
                    {item.description && <p className="text-gray-600 text-sm leading-relaxed">{item.description}</p>}
                </div>
            </div>
            {/* 日付（1行20px）も、題名（1行28px）の1行目の真ん中にそろえる */}
            <span className="text-sm text-gray-500 flex-shrink-0 ml-4 mt-1">{item.date}</span>
        </div>
    </div>
);

// 切り替え（昔のトップのお知らせ欄と同じ形：灰色の台の上を、緑の印が選んだものへ滑って動く。スマホはプルダウン）
const TABS: { id: NewsTab; label: string }[] = [
    { id: 'all', label: 'すべて' },
    { id: 'important', label: '重要なお知らせ' },
    { id: 'normal', label: 'お知らせ' },
    { id: 'patch', label: 'パッチノート' },
];

const NewsTabs = ({ active, onChange }: { active: NewsTab; onChange: (tab: NewsTab) => void }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const tabRefs = useRef<Partial<Record<NewsTab, HTMLButtonElement | null>>>({});
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [indicator, setIndicator] = useState({ left: 0, width: 0 });
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // 緑の印を、選んだボタンの位置と幅に合わせる（文字の読み込みで幅が変わっても追いかける）
    useEffect(() => {
        const update = () => {
            const button = tabRefs.current[active];
            const container = containerRef.current;
            if (!button || !container) return;
            const c = container.getBoundingClientRect();
            const b = button.getBoundingClientRect();
            setIndicator({ left: b.left - c.left, width: b.width });
        };
        update();
        const observer = new ResizeObserver(update);
        if (containerRef.current) observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [active]);

    // スマホのプルダウンは、外側を押すと閉じる
    useEffect(() => {
        if (!isDropdownOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setIsDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isDropdownOpen]);

    const select = (tab: NewsTab) => {
        onChange(tab);
        setIsDropdownOpen(false);
    };

    return (
        <div className="mb-4">
            {/* PC */}
            <div ref={containerRef} role="tablist" aria-label="お知らせの種類" className="relative hidden sm:flex bg-gray-100 rounded-lg p-1 w-fit">
                <div
                    className="absolute top-1 bottom-1 bg-[#5b8064] rounded-md transition-all duration-300 ease-out"
                    style={{ left: `${indicator.left}px`, width: `${indicator.width}px` }}
                />
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        ref={(el) => {
                            tabRefs.current[tab.id] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={active === tab.id}
                        onClick={() => select(tab.id)}
                        className={`relative z-10 px-4 py-2 text-sm font-medium rounded-md transition-colors duration-300 whitespace-nowrap cursor-pointer ${active === tab.id ? 'text-white' : 'text-gray-600 hover:text-gray-900'}`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* スマホ */}
            <div ref={dropdownRef} className="sm:hidden w-full relative">
                <button
                    type="button"
                    onClick={() => setIsDropdownOpen((open) => !open)}
                    aria-haspopup="listbox"
                    aria-expanded={isDropdownOpen}
                    className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-base font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#5b8064] focus:border-[#5b8064] transition-all duration-200 flex items-center justify-between cursor-pointer"
                >
                    <span>{TABS.find((tab) => tab.id === active)?.label}</span>
                    <svg className={`w-5 h-5 text-[#5b8064] transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </button>
                <div
                    role="listbox"
                    className={`absolute top-full left-0 right-0 z-30 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg transition-all duration-200 ${isDropdownOpen ? 'opacity-100 translate-y-0 visible' : 'opacity-0 -translate-y-2 invisible'}`}
                >
                    {TABS.map((tab, index) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="option"
                            aria-selected={active === tab.id}
                            onClick={() => select(tab.id)}
                            className={`w-full px-4 py-3 text-left text-base font-medium transition-colors duration-200 cursor-pointer ${active === tab.id ? 'bg-[#5b8064] text-white' : 'text-gray-700 hover:bg-gray-50 hover:text-[#5b8064]'} ${index === 0 ? 'rounded-t-lg' : ''} ${index === TABS.length - 1 ? 'rounded-b-lg' : 'border-b border-gray-100'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default function NewsSection({ news }: { news: NewsByTab }) {
    const [active, setActive] = useState<NewsTab>('all');
    const items = news[active];

    return (
        <section>
            <SectionHeading
                icon={
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20 3H4C2.9 3 2 3.9 2 5V19C2 20.1 2.9 21 4 21H20C21.1 21 22 20.1 22 19V5C22 3.9 21.1 3 20 3M5 7H10V13H5V7M19 17H5V15H19V17M19 13H12V11H19V13M19 9H12V7H19V9Z" />
                    </svg>
                }
            >
                ニュース
            </SectionHeading>

            <NewsTabs active={active} onChange={setActive} />

            {items.length > 0 ? (
                <div className="divide-y divide-gray-100 border-b border-gray-100">
                    {items.map((item) => (
                        <NewsRow key={`${item.kind}-${item.id}`} item={item} />
                    ))}
                </div>
            ) : (
                <div className="py-6 text-center text-gray-500 border-b border-gray-100">ニュースがありません</div>
            )}

            {/* 一覧のページへ */}
            <div className="pt-4 flex justify-end gap-6">
                {[
                    { href: '/patch-notes', label: 'パッチノート一覧へ' },
                    { href: '/announcements', label: 'お知らせ一覧へ' },
                ].map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        className="inline-flex items-center text-sm font-medium text-[#5b8064] hover:text-[#3b5c47] transition-colors duration-200"
                    >
                        {link.label}
                        <svg className="ml-1 w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </Link>
                ))}
            </div>
        </section>
    );
}
