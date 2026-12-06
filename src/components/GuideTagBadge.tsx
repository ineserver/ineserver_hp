import { guideTagClassName, type GuideTag } from '@/lib/guide-tags';

// wikiの記事の札（ineを利用・ineがたまる・ポイントを利用・ポイントがたまる）。
// 文字は黒で太字にしない。大きさは sm が wikiトップのリスト（題名の横）、md が記事のページ（題名の下）
export default function GuideTagBadge({ tag, size = 'sm' }: { tag: GuideTag; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded font-normal text-[#1f1f1f] ${
        size === 'sm' ? 'text-[12px] leading-4 px-[7px] py-px' : 'text-sm leading-6 px-2'
      } ${guideTagClassName(tag)}`}
    >
      {tag}
    </span>
  );
}
