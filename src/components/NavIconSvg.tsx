import type { NavIcon } from '@/lib/navigation';

// ナビ・アプリのアイコン（すべて塗り）。
// ヘッダー、アプリのメニュー、各アプリのページの見出し、トップの欄で同じものを使う
export default function NavIconSvg({ icon, className }: { icon: NavIcon; className?: string }) {
  switch (icon) {
    case 'beginner':
      // 初心者マーク
      return (
        <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
          <path
            fill="currentColor"
            d="M256,120.07L145.016,12.742C131.953,0.102,112.594-3.492,95.844,3.586c-16.734,7.109-27.609,23.531-27.609,41.719v274c0,18.406,7.469,36.031,20.703,48.844L224.5,499.258c17.563,16.984,45.438,16.984,62.984,0l135.578-131.109c13.234-12.813,20.703-30.438,20.703-48.844v-274c0-18.188-10.875-34.609-27.609-41.719c-16.75-7.078-36.109-3.484-49.172,9.156L256,120.07z M379.844,311.414c0,6.141-2.484,12.016-6.906,16.281L256,440.805V209.008l22.219-21.5l82.438-79.719c3.25-3.156,8.109-4.063,12.281-2.281c4.188,1.766,6.906,5.875,6.906,10.422V311.414z"
          />
        </svg>
      );
    case 'wiki':
      // 開いた本（左右のページを塗る。周りの余白を切り落とし、枠いっぱいの幅で描く）
      return (
        <svg viewBox="2 4.5 20 15.5" fill="currentColor" className={className} aria-hidden="true">
          <path d="M11 6C9.8 5.1 8.2 4.5 6.5 4.5S3.2 5.1 2 6V20C3.2 19.1 4.8 18.5 6.5 18.5S9.8 19.1 11 20Z M13 6C14.2 5.1 15.8 4.5 17.5 4.5S20.8 5.1 22 6V20C20.8 19.1 19.2 18.5 17.5 18.5S14.2 19.1 13 20Z" />
        </svg>
      );
    case 'map':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M15,19L9,16.89V5L15,7.11M20.5,3C20.44,3 20.39,3 20.34,3L15,5.1L9,3L3.36,4.9C3.15,4.97 3,5.15 3,5.38V20.5A0.5,0.5 0 0,0 3.5,21C3.55,21 3.61,21 3.66,21L9,18.9L15,21L20.64,19.1C20.85,19.03 21,18.85 21,18.62V3.5A0.5,0.5 0 0,0 20.5,3Z" />
        </svg>
      );
    case 'market':
      // 棒グラフ
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M22,21H2V3H4V19H6V10H10V19H12V6H16V19H18V14H22V21Z" />
        </svg>
      );
    case 'keiba':
      // 馬の頭
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" className={className} aria-hidden="true">
          <path d="M13.2 2.2 L15.6 5.3 C18.4 6.6 20.3 9.4 20.6 12.9 L21 22 H11.2 L11.6 17.2 L7.6 15.8 C6.7 16.3 5.6 16.3 4.8 15.7 C3.8 15 3.5 13.7 4 12.6 L8.8 6.4 L11.4 4.8 Z M12.3 8.2 a1.1 1.1 0 1 0 0.01 0 Z" />
        </svg>
      );
    case 'fx':
      // ローソク足2本
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M9 4H7v2H5v12h2v2h2v-2h2V6H9V4zM19 8h-2V4h-2v4h-2v7h2v5h2v-5h2V8z" />
        </svg>
      );
  }
}
