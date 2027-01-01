import { NextRequest, NextResponse } from 'next/server';
import { CALENDARS, toCalendarEvent, type CalendarEvent, type CalendarResponse } from '@/lib/calendar';

// トップのイベントカレンダー用：指定した月の予定を、登録してある Google カレンダーからまとめて返す。
// /api/maintenance と同じく、ビルド時にキー無しの応答が焼き込まれないようリクエストごとに実行する
export const dynamic = 'force-dynamic';

// Google カレンダーへのリクエスト結果のキャッシュ秒数
const UPSTREAM_CACHE_SECONDS = 300;
const TIMEOUT_MS = 10000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  const month = request.nextUrl.searchParams.get('month') ?? '';
  const match = month.match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    return NextResponse.json({ error: 'month は YYYY-MM の形で指定してください' }, { status: 400 });
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;

  // 画面には前後の月の日も少し出るので、1週間ずつ余裕を持たせて取る（日本時間の月初・月末が基準）
  const monthStart = Date.UTC(year, monthIndex, 1) - JST_OFFSET_MS;
  const monthEnd = Date.UTC(year, monthIndex + 1, 1) - JST_OFFSET_MS;
  const timeMin = new Date(monthStart - WEEK_MS).toISOString();
  const timeMax = new Date(monthEnd + WEEK_MS).toISOString();

  const apiKey = process.env.GOOGLE_CALENDAR_API_KEY;
  if (!apiKey || apiKey === 'your_google_calendar_api_key_here') {
    const body: CalendarResponse = {
      events: [],
      errors: CALENDARS.map((c) => ({ source: c.source, message: 'APIキーが設定されていません' })),
    };
    return NextResponse.json(body);
  }

  const results = await Promise.all(
    CALENDARS.map(async (calendar) => {
      const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar.id)}/events`
        + `?key=${apiKey}&timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime&maxResults=250`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const response = await fetch(url, { signal: controller.signal, next: { revalidate: UPSTREAM_CACHE_SECONDS } });
        if (!response.ok) {
          // 404 は、カレンダーが一般公開されていないときにも返る
          return { events: [], error: { source: calendar.source, status: response.status, message: 'カレンダーを読めませんでした' } };
        }
        const data = await response.json();
        const events = ((data.items ?? []) as Parameters<typeof toCalendarEvent>[0][])
          .map((item) => toCalendarEvent(item, calendar.source))
          .filter((event): event is CalendarEvent => event !== null);
        return { events, error: null };
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        return { events: [], error: { source: calendar.source, message: isTimeout ? 'タイムアウトしました' : '通信に失敗しました' } };
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const body: CalendarResponse = {
    events: results.flatMap((r) => r.events).sort((a, b) => (a.startDate + (a.startTime ?? '')).localeCompare(b.startDate + (b.startTime ?? ''))),
    errors: results.flatMap((r) => (r.error ? [r.error] : [])),
  };
  // ブラウザには古い応答を使い回させない（stale-while-revalidate を付けると、
  // カレンダーを直した直後に一度古い予定が出てしまう）。Google への問い合わせは上の fetch で5分キャッシュしている
  return NextResponse.json(body, {
    headers: { 'Cache-Control': `public, s-maxage=${UPSTREAM_CACHE_SECONDS}` },
  });
}
