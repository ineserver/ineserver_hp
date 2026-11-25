'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { APP_LINKS, BEGINNER_NAV, WIKI_NAV, isNavActive, type NavLink } from '@/lib/navigation';
import { trackExternalLink, trackNavClick } from '@/lib/analytics';
import NavIconSvg from './NavIconSvg';

// アプリのメニューを開くボタンのアイコン（9つの点）
const AppsIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    {[5, 12, 19].flatMap((y) => [5, 12, 19].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2} />))}
  </svg>
);

// 「はじめての方へ」「wiki」のリンク。
// スマホは従来どおりアイコンの下に緑の小さな文字、PCはアイコンと文字を横に並べる
const HeaderLink = ({ link, active }: { link: NavLink; active: boolean }) => (
  <Link
    href={link.href}
    onClick={() => trackNavClick(link.label, link.href, link.href)}
    aria-current={active ? 'true' : undefined}
    aria-label={link.label}
    className={`relative flex flex-col lg:flex-row items-center justify-center lg:gap-1.5 min-w-[48px] min-h-[48px] p-1 lg:px-3 lg:py-0 rounded-md transition-colors duration-200 ${active ? 'lg:bg-[#f0f4f1] lg:text-[#3b5c47]' : 'lg:text-gray-700 lg:hover:text-[#5b8064] lg:hover:bg-gray-50'}`}
  >
    <NavIconSvg icon={link.icon} className="w-5 h-5 mb-0.5 lg:mb-0 text-[#5b8064]" />
    <span className="lg:hidden text-[9px] font-bold text-[#5b8064] leading-none whitespace-nowrap">{link.mobileLabel ?? link.label}</span>
    <span className="hidden lg:inline text-sm font-medium">{link.label}</span>
  </Link>
);

// アプリのメニューの1行（アイコンの右に名前、その下に小さく description）
// アイコンは、名前と description をまとめた塊の上下の真ん中に置く。
// メニューの背景はヘッダーと同じ白なので、押せることはヘッダーのリンクと同じ色（なぞると薄い灰色、今いるページは薄い緑）で示す
const AppMenuItem = ({ app, active, onSelect }: { app: NavLink; active: boolean; onSelect: () => void }) => {
  const className = `flex items-center gap-3.5 px-3 py-3 rounded-lg transition-colors duration-150 hover:bg-gray-50 ${active ? 'bg-[#f0f4f1] hover:bg-[#f0f4f1]' : ''}`;
  const content = (
    <>
      <NavIconSvg icon={app.icon} className="w-8 h-8 flex-shrink-0 text-[#5b8064]" />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium text-gray-900 whitespace-nowrap">{app.label}</span>
        {app.description && <span className="block mt-0.5 text-xs text-gray-500">{app.description}</span>}
      </span>
    </>
  );

  if (app.external) {
    return (
      <a
        href={app.href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          trackExternalLink(app.label, app.href);
          onSelect();
        }}
        className={className}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={app.href}
      onClick={() => {
        trackNavClick(app.label, app.href, app.href);
        onSelect();
      }}
      aria-current={active ? 'true' : undefined}
      className={className}
    >
      {content}
    </Link>
  );
};

const Header = () => {
  const pathname = usePathname();
  const [isAppMenuOpen, setIsAppMenuOpen] = useState(false);
  const [showGoTop, setShowGoTop] = useState(false);
  const appMenuRef = useRef<HTMLDivElement>(null);

  const isAppActive = APP_LINKS.some((app) => isNavActive(pathname, app));

  // スクロール位置を監視してGo Topボタンの表示を制御
  useEffect(() => {
    const handleScroll = () => setShowGoTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // アプリのメニューは、外側を押すか Esc で閉じる
  useEffect(() => {
    if (!isAppMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (appMenuRef.current && !appMenuRef.current.contains(event.target as Node)) {
        setIsAppMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsAppMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAppMenuOpen]);

  return (
    <>
      {/* スマホ：従来どおり画面の上に付けて、下だけ角を丸める。
          PC：フローティングヘッダー（画面の端から少し離して浮かせる）。
          どちらもスクロールしても上に付いてくる。PCのすき間を押したときは下のページに届くよう、外側は pointer-events-none にしている */}
      <div className="sticky top-0 z-50 lg:px-4 lg:pt-3 pointer-events-none">
        <header className="pointer-events-auto bg-white shadow-lg rounded-b-xl lg:bg-white/90 lg:backdrop-blur-md lg:rounded-xl lg:border lg:border-gray-200">
          <div className="px-2 sm:px-3 lg:px-4 pb-1 lg:pb-0">
            <div className="flex items-center h-14">
              {/* ロゴ */}
              <Link href="/" className="flex items-center pl-2 lg:pl-0 flex-shrink-0">
                <Image
                  src="/server-icon.png"
                  alt="いねさばアイコン"
                  width={32}
                  height={32}
                  className="rounded-sm mr-3"
                  unoptimized
                />
                <div className="flex items-baseline space-x-2">
                  <h1 className="text-xl min-[360px]:text-2xl font-black text-gray-900 hover:text-gray-700 transition-colors duration-200">いねさば</h1>
                  <p className="text-base text-gray-600 hidden sm:block">Ine Server</p>
                </div>
              </Link>
  
              <div className="flex-1"></div>
  
              {/* ナビ（PC・スマホ共通。項目は src/lib/navigation.ts） */}
              <nav aria-label="メインメニュー" className="flex items-center gap-0.5 lg:gap-2">
                <HeaderLink link={BEGINNER_NAV} active={isNavActive(pathname, BEGINNER_NAV)} />
                <HeaderLink link={WIKI_NAV} active={isNavActive(pathname, WIKI_NAV)} />
  
                <div className="relative" ref={appMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsAppMenuOpen((open) => !open)}
                    aria-label="アプリ"
                    title="アプリ"
                    aria-haspopup="true"
                    aria-expanded={isAppMenuOpen}
                    aria-controls="app-menu"
                    className={`w-12 h-12 rounded-full flex items-center justify-center text-[#5b8064] transition-colors duration-200 cursor-pointer hover:bg-[#f0f4f1] ${isAppMenuOpen || isAppActive ? 'bg-[#f0f4f1]' : ''}`}
                  >
                    <AppsIcon className="w-6 h-6" />
                  </button>
  
                  {/* 位置はボタンを基準に決める。
                      縦：ボタンの下端からヘッダーの下端までは、スマホ8px（上下の余白）・PC5px（余白4px＋枠1px）。そこから8px空ける。
                      横：スマホはボタンの右端にそろえる。PCはヘッダーの右端にそろえる（内側の余白16px＋枠1px）。
                      色はヘッダーと同じ白と枠。ヘッダーの中に置いているので、ヘッダーのような透けてぼかす背景はうまく効かず、白のままにする */}
                  {isAppMenuOpen && (
                    <div
                      id="app-menu"
                      className="absolute right-0 lg:-right-[17px] top-full mt-4 lg:mt-[13px] w-72 bg-white border border-gray-200 rounded-xl shadow-[0_12px_28px_rgba(0,0,0,0.18),0_2px_6px_rgba(0,0,0,0.08)] p-2.5"
                    >
                      <ul className="space-y-0.5">
                        {APP_LINKS.map((app) => (
                          <li key={app.href}>
                            <AppMenuItem
                              app={app}
                              active={isNavActive(pathname, app)}
                              onSelect={() => setIsAppMenuOpen(false)}
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </nav>
            </div>
          </div>
        </header>
      </div>

      {/* トップへ戻るボタン */}
      {showGoTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-[100] bg-[#5b8064] hover:bg-[#3b5c47] text-white rounded-full shadow-lg p-3 transition-all duration-200 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#5b8064] cursor-pointer"
          aria-label="トップへ戻る"
          style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>
      )}
    </>
  );
};

export default Header;
