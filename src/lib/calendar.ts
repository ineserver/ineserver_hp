// トップのイベントカレンダーで読む Google カレンダーと、予定の見せ方の決まり。
// サーバー側（/api/calendar）と画面側（EventCalendar）の両方で使う

export type CalendarSource = 'event' | 'maintenance';

/**
 * 読むカレンダー（IDは公開されている情報）。
 * API キーで読めるのは「一般公開」にしてあるカレンダーだけ
 */
export const CALENDARS: { id: string; source: CalendarSource }[] = [
  // イベント・競馬
  { id: '8b000ba02527bdcbae27ae5d1030913fc2d50e4634b0c0a0cdf9f54a00975cd2@group.calendar.google.com', source: 'event' },
  // いねさばメンテナンス日
  { id: 'vqhntikal9u59a5bma9javccqg@group.calendar.google.com', source: 'maintenance' },
];

/**
 * 予定の種類
 * - period：何日にもまたがるもの（ガチャ・FXなど）。日付の下に細い帯で引く
 * - keiba / maintenance / other：その日だけのもの。日付に色の点を付ける
 */
export type CalendarEventKind = 'period' | 'keiba' | 'maintenance' | 'other';

export interface CalendarEvent {
  id: string;
  title: string;
  kind: CalendarEventKind;
  /** 始まる日（日本時間、YYYY-MM-DD） */
  startDate: string;
  /** 終わる日（日本時間、YYYY-MM-DD、この日を含む） */
  endDate: string;
  /** 時刻のある予定の始まりと終わり（日本時間、HH:MM）。終日の予定にはない */
  startTime?: string;
  endTime?: string;
}

export interface CalendarResponse {
  events: CalendarEvent[];
  /** 読めなかったカレンダー（一部だけ読めたときも、読めた分は events に入る） */
  errors: { source: CalendarSource; status?: number; message: string }[];
}

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 日時を日本時間の日付（YYYY-MM-DD）にする */
export const toJstDateKey = (ms: number) => new Date(ms + JST_OFFSET_MS).toISOString().slice(0, 10);

/** 日時を日本時間の時刻（HH:MM）にする */
export const toJstTime = (ms: number) => new Date(ms + JST_OFFSET_MS).toISOString().slice(11, 16);

/** 日付（YYYY-MM-DD）を n 日ずらす */
export const addDays = (dateKey: string, n: number) => {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

interface GoogleCalendarItem {
  id: string;
  summary?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
}

/** Google カレンダーの予定を、画面で使う形にする */
export const toCalendarEvent = (item: GoogleCalendarItem, source: CalendarSource): CalendarEvent | null => {
  const title = item.summary || (source === 'maintenance' ? 'メンテナンス' : '予定');
  let startDate: string;
  let endDate: string;
  let startTime: string | undefined;
  let endTime: string | undefined;

  if (item.start?.date) {
    // 終日の予定。end.date はその日を含まない
    startDate = item.start.date;
    endDate = item.end?.date ? addDays(item.end.date, -1) : startDate;
  } else if (item.start?.dateTime) {
    const start = new Date(item.start.dateTime).getTime();
    const end = item.end?.dateTime ? new Date(item.end.dateTime).getTime() : start;
    startDate = toJstDateKey(start);
    // ちょうど0時に終わる予定は、前の日までとして扱う
    endDate = toJstDateKey(Math.max(start, end - 1));
    startTime = toJstTime(start);
    endTime = toJstTime(end);
  } else {
    return null;
  }
  if (endDate < startDate) endDate = startDate;

  let kind: CalendarEventKind;
  if (source === 'maintenance') kind = 'maintenance';
  else if (startDate !== endDate) kind = 'period';
  else if (title.includes('競馬')) kind = 'keiba';
  else kind = 'other';

  return { id: `${source}-${item.id}`, title, kind, startDate, endDate, startTime, endTime };
};
