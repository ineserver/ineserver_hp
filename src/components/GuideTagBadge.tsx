import { guideTagClassName, type GuideTag } from '@/lib/guide-tags';

// wikiの記事の札（ineを利用・ineがたまる・ポイントを利用・ポイントがたまる）。
// sm は wikiトップのリスト（1行説明の前）、md は記事のページ（題名の下）
export default function GuideTagBadge({ tag, size = 'sm' }: { tag: GuideTag; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded font-medium ${
        size === 'sm' ? 'text-[11px] leading-4 px-1.5 py-px' : 'text-sm leading-6 px-2'
      } ${guideTagClassName(tag)}`}
    >
      {tag}
    </span>
  );
}
