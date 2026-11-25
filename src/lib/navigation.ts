// サイト全体のナビの定義。ヘッダー（PC・スマホ共通）とトップページはここを読む。
// 項目を足す・消すときは、このファイルだけを直せばよい。

export type NavIcon = 'beginner' | 'wiki' | 'map' | 'market' | 'keiba' | 'fx';

export interface NavLink {
  label: string;
  /** スマホのヘッダーでアイコンの下に出す文字（なければ label） */
  mobileLabel?: string;
  href: string;
  icon: NavIcon;
  /** アプリのメニューで、名前の下に小さく出す文字 */
  description?: string;
  /** 外部サイト（新しいタブで開く） */
  external?: boolean;
  /** このパス（またはその下）にいるとき、その項目を強調する */
  match?: string[];
}

/** はじめての方へ：サーバー紹介 → 参加方法 → ルールの一本道の入口 */
export const BEGINNER_NAV: NavLink = {
  label: 'はじめての方へ',
  mobileLabel: '初めての方へ',
  href: '/lp',
  icon: 'beginner',
  match: ['/lp', '/tutorial', '/server-guide'],
};

/** wiki：仕組みの説明（ドキュメント）のトップ */
export const WIKI_NAV: NavLink = {
  label: 'wiki',
  href: '/guide',
  icon: 'wiki',
  match: ['/guide', '/life', '/economy', '/adventure', '/transport'],
};

/**
 * アプリ：中身がサーバーの状態で変わり、何度も見に来るもの。
 * ヘッダーではアイコン1つにまとめ、押すとこの順でリストに並ぶ（名前の下に description）。
 */
export const APP_LINKS: NavLink[] = [
  { label: 'いねさば平面/俯瞰マップ', description: '航空写真・乗換案内', href: 'https://map.1necat.net', icon: 'map', external: true },
  { label: 'いねさばアイテム市場', description: '物価指数', href: '/market', icon: 'market', match: ['/market'] },
  { label: 'i-keiba', description: '競馬情報', href: '/keiba', icon: 'keiba', match: ['/keiba'] },
  // FXは開催中だけ出す。開催していないときはこの行をコメントアウトする（2026-12-04 までお試し開催）
  { label: '職業ポイントFX', description: '期間限定', href: '/fx', icon: 'fx', match: ['/fx'] },
];

/** 投票サイト（トップページに並べる） */
export const VOTE_SITES = [
  { id: 'minecraft_jp', name: 'minecraft.jp', domain: 'minecraft.jp', url: 'https://minecraft.jp/servers/67de4f4ce22bc84120000007' },
  { id: 'mine_portal', name: 'MinePortal', domain: 'mineportal.jp', url: 'https://mineportal.jp/servers/cmjfvb3u000004j6pgfvpfcet' },
  { id: 'maikura_link', name: 'MaikuraLink', domain: 'maikura.link', url: 'https://maikura.link/servers/18daa4a1-8309-4cac-991c-745d8d724e28' },
];

/** 死活情報（これまでの稼働状況。トップページのサーバーステータス欄に置く） */
export const UPTIME_URL = 'https://stats.uptimerobot.com/Rw0L1innjO';

/** pathname がその項目の範囲に入っているか */
export const isNavActive = (pathname: string, link: NavLink) =>
  (link.match ?? []).some((path) => pathname === path || pathname.startsWith(`${path}/`));
