import GuideClientPage from '@/components/GuideClientPage';
import { getGuideCategories } from '@/lib/guide';

export const metadata = {
  title: 'いねさばwiki',
  description: 'いねさばの独自機能や遊び方を、やりたいこと別にまとめたwikiです。土地・建築、お金・取引、育成、遊び・収集、交流・便利、街づくり・交通、ルール・規約の記事を探せます。',
  openGraph: {
    title: 'いねさばwiki | いねさば',
    description: 'いねさばの独自機能や遊び方を、やりたいこと別にまとめたwikiです。',
    images: ['/server-icon.png'],
  },
};

// NEW・更新の印は今日の日付で決まるので、1時間ごとに作り直す
export const revalidate = 3600;

export default async function GuidePage() {
  // 日本時間の今日（YYYY-MM-DD）。サーバーとブラウザで表示がずれないようにここで決める
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });

  return <GuideClientPage categories={await getGuideCategories()} today={today} />;
}
