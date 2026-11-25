import type { ReactNode } from 'react';

// トップのイベント欄より下で使う見出し。
// カードや色帯は使わず、見出し（左の列は左に小さな緑のアイコン）とその下の細い線で区切る。
// - lg（左の列）：24px。本文（14〜18px）よりはっきり大きくする
// - sm（右の列）：18px。脇の欄なので一段小さくして、アイコンも付けない。左の列が主だと分かるようにする
export default function SectionHeading({
  icon,
  children,
  aside,
  size = 'lg',
}: {
  icon?: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
  size?: 'lg' | 'sm';
}) {
  const small = size === 'sm';
  return (
    <div className="flex items-center gap-2 pb-2 mb-4 border-b border-gray-200">
      {icon && (
        <span className="flex items-center justify-center text-[#5b8064] flex-shrink-0 w-6 h-6 [&_svg]:w-6 [&_svg]:h-6" aria-hidden="true">
          {icon}
        </span>
      )}
      {/* 小さい見出しも行の高さは大きい見出しと同じ（32px）にして、左右の列で見出しの下の線の高さがそろうようにする */}
      <h2 className={`${small ? 'text-lg leading-8' : 'text-2xl leading-8'} font-bold text-gray-900`}>{children}</h2>
      {aside && <span className="ml-auto text-xs text-gray-500">{aside}</span>}
    </div>
  );
}
