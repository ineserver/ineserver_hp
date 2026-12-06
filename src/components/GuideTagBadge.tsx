import { guideTagClassName, type GuideTag } from '@/lib/guide-tags';

// wikiの記事の札（ineを利用・ineがたまる・ポイントを利用・ポイントがたまる）。
// sm は wikiトップのリスト（題名の横。黒い文字・太字にしない）、md は記事のページ（題名の下）
export default function GuideTagBadge({ tag, size = 'sm' }: { tag: GuideTag; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded ${
        size === 'sm' ? 'text-[12px] leading-4 px-[7px] py-px font-normal text-[#1f1f1f]' : 'text-sm leading-6 px-2 font-medium'
      } ${guideTagClassName(tag, size)}`}
    >
      {tag}
    </span>
  );
}
