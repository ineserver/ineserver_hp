import { NextResponse } from 'next/server';
import { getGuideSearchIndex } from '@/lib/guide';

// wikiの本文の検索用データ。ビルドのときに作って配る（wikiトップの検索の窓を初めて開いたときに読む）
export const dynamic = 'force-static';

export async function GET() {
  return NextResponse.json(await getGuideSearchIndex());
}
