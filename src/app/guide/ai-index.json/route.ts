import { NextResponse } from 'next/server';
import { getGuideAiBasics, getGuideAiFaq, getGuideAiIndex } from '@/lib/guide';

// AI用の記事データ。api.1necat.net の wiki-ai（Haiku が記事を選び、答える）が読む。ビルドのときに作って配る
//   articles：記事、basics：AI だけが読む基本情報（content/ai/basics.md）、faq：よくある質問（/qa）
export const dynamic = 'force-static';

export async function GET() {
  return NextResponse.json({ articles: getGuideAiIndex(), basics: getGuideAiBasics(), faq: getGuideAiFaq() });
}
