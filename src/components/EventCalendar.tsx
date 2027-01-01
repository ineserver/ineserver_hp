'use client';

import { useEffect, useMemo, useState } from 'react';
import SectionHeading from '@/components/SectionHeading';
import { addDays, toJstDateKey, type CalendarEvent, type CalendarEventKind, type CalendarResponse } from '@/lib/calendar';

// トップの右の列：イベントカレンダー（1か月分。前後の月に切り替えられる）
// - 何日にもまたがるもの（ガチャ・FXなど）は、日付の下に細い帯で引く（始まりと終わりが分かればよい）
// - その日だけのもの（競馬の開催・メンテナンス）は、日付に色の点を付ける
// - 日付を押すと、その日の予定を下に出す

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// その日だけの予定の点の色
const DOT_STYLES: Record<Exclude<CalendarEventKind, 'period'>, { className: string; label: string }> = {
  keiba: { className: 'bg-[#c2410c]', label: '競馬' },
  maintenance: { className: 'bg-slate-500', label: 'メンテナンス' },
  other: { className: 'bg-[#5b8064]', label: 'その他' },
};

// 期間ものの帯の色（重なっても見分けられるよう、順に色を変える）
const BAR_COLORS = ['#8fb39a', '#d4a373', '#94a3b8', '#b8a1d9'];
// 1週に引く帯の段数の上限（あふれた分は、日付を押したときの一覧で見られる）
const MAX_LANES = 3;

const monthKeyOf = (dateKey: string) => dateKey.slice(0, 7);
const shiftMonth = (monthKey: string, n: number) => {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
const dayOfWeek = (dateKey: string) => new Date(`${dateKey}T00:00:00Z`).getUTCDay();

// その月を含む週（日曜はじまり）を並べる
const buildWeeks = (monthKey: string) => {
  const first = `${monthKey}-01`;
  const nextFirst = `${shiftMonth(monthKey, 1)}-01`;
  const weeks: string[][] = [];
  let cursor = addDays(first, -dayOfWeek(first));
  while (cursor < nextFirst) {
    const week: string[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(cursor);
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  }
  return weeks;
};

const formatMonthDay = (dateKey: string) => `${Number(dateKey.slice(5, 7))}/${Number(dateKey.slice(8, 10))}`;
const formatLongDate = (dateKey: string) =>
  `${Number(dateKey.slice(5, 7))}月${Number(dateKey.slice(8, 10))}日（${WEEKDAYS[dayOfWeek(dateKey)]}）`;

interface BarSegment {
  event: CalendarEvent;
  color: string;
  from: number; // 週の中の位置（0〜6）
  to: number;
  isStart: boolean;
  isEnd: boolean;
}

export default function EventCalendar() {
  const [today] = useState(() => toJstDateKey(Date.now()));
  const [month, setMonth] = useState(() => monthKeyOf(toJstDateKey(Date.now())));
  const [selected, setSelected] = useState<string | null>(() => toJstDateKey(Date.now()));
  const [cache, setCache] = useState<Record<string, CalendarResponse>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  // 表示中の月の予定を読む（一度読んだ月は覚えておく）
  useEffect(() => {
    if (cache[month] || failed[month]) return;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(`/api/calendar?month=${month}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: CalendarResponse = await response.json();
        if (data.errors.length > 0) console.warn('イベントカレンダー：読めなかったカレンダーがあります', data.errors);
        if (!cancelled) setCache((c) => ({ ...c, [month]: data }));
      } catch (err) {
        console.error('イベントカレンダーの読み込みに失敗しました', err);
        if (!cancelled) setFailed((f) => ({ ...f, [month]: true }));
      }
    })();
    return () => { cancelled = true; };
  }, [month, cache, failed]);

  const data = cache[month];
  const events = useMemo(() => data?.events ?? [], [data]);
  const weeks = useMemo(() => buildWeeks(month), [month]);

  // 期間ものに色を割り当てる（始まる日の順）
  const periods = useMemo(() => {
    const list = events.filter((e) => e.kind === 'period');
    return list.map((event, i) => ({ event, color: BAR_COLORS[i % BAR_COLORS.length] }));
  }, [events]);
  const periodColor = (event: CalendarEvent) => periods.find((p) => p.event.id === event.id)?.color ?? BAR_COLORS[0];

  // その日だけの予定を、日付ごとにまとめる
  const singlesByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const event of events) {
      if (event.kind === 'period') continue;
      (map[event.startDate] ??= []).push(event);
    }
    return map;
  }, [events]);

  // 週ごとに、帯を重ならない段に振り分ける
  const lanesOf = (week: string[]) => {
    const lanes: BarSegment[][] = [];
    for (const { event, color } of periods) {
      if (event.endDate < week[0] || event.startDate > week[6]) continue;
      const from = event.startDate < week[0] ? 0 : week.indexOf(event.startDate);
      const to = event.endDate > week[6] ? 6 : week.indexOf(event.endDate);
      const segment: BarSegment = { event, color, from, to, isStart: event.startDate >= week[0], isEnd: event.endDate <= week[6] };
      const lane = lanes.find((l) => l.every((s) => s.to < from || s.from > to));
      if (lane) lane.push(segment);
      else if (lanes.length < MAX_LANES) lanes.push([segment]);
    }
    return lanes;
  };

  const selectedEvents = selected
    ? [
        ...periods.filter(({ event }) => event.startDate <= selected && selected <= event.endDate).map(({ event }) => event),
        ...(singlesByDate[selected] ?? []),
      ]
    : [];

  const goMonth = (n: number) => {
    const next = shiftMonth(month, n);
    setMonth(next);
    setSelected(monthKeyOf(today) === next ? today : null);
  };

  const status = failed[month]
    ? '予定を読み込めませんでした'
    : !data
      ? '読み込み中…'
      : null;

  return (
    <section>
      <SectionHeading size="sm">
        イベントカレンダー
      </SectionHeading>

      <div>
        {/* 月の切り替え */}
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => goMonth(-1)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-100 cursor-pointer"
            aria-label="前の月"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <p className="text-base font-bold text-gray-900">{Number(month.slice(0, 4))}年{Number(month.slice(5, 7))}月</p>
          <button
            type="button"
            onClick={() => goMonth(1)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-100 cursor-pointer"
            aria-label="次の月"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* 曜日 */}
        <div className="grid grid-cols-7 text-center text-xs font-semibold mb-1">
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={i === 0 ? 'text-red-500' : i === 6 ? 'text-blue-500' : 'text-gray-500'}>{w}</div>
          ))}
        </div>

        {/* 日付と予定 */}
        <div>
          {weeks.map((week) => {
            const selectedIndex = selected ? week.indexOf(selected) : -1;
            return (
              <div key={week[0]} className="relative pb-1">
                {/* 選んだ日（はじめは今日）の印。日付だけでなく、下の帯にかかるところまで縦に伸ばす */}
                {selectedIndex >= 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 rounded-md bg-[#E9F0EB]"
                    style={{ left: `${(selectedIndex * 100) / 7}%`, width: `${100 / 7}%` }}
                  ></span>
                )}
                <div className="relative grid grid-cols-7">
                  {week.map((day, i) => {
                    const inMonth = monthKeyOf(day) === month;
                    const isToday = day === today;
                    const isSelected = day === selected;
                    const singles = singlesByDate[day] ?? [];
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelected(day)}
                        aria-pressed={isSelected}
                        aria-label={`${formatLongDate(day)}${singles.length > 0 ? `、予定${singles.length}件` : ''}`}
                        className={`flex flex-col items-center pt-1 pb-0.5 rounded-md cursor-pointer transition-colors ${isSelected ? '' : 'hover:bg-gray-50'}`}
                      >
                        <span
                          className={`w-7 h-7 flex items-center justify-center rounded-full text-sm tabular-nums ${
                            isToday
                              ? 'bg-[#5b8064] text-white font-bold'
                              : !inMonth
                                ? 'text-gray-300'
                                : i === 0
                                  ? 'text-red-500'
                                  : i === 6
                                    ? 'text-blue-500'
                                    : 'text-gray-800'
                          }`}
                        >
                          {Number(day.slice(8, 10))}
                        </span>
                        {/* その日だけの予定の点 */}
                        <span className="h-2 flex items-center gap-0.5">
                          {singles.slice(0, 3).map((e) => (
                            <span key={e.id} className={`w-1.5 h-1.5 rounded-full ${DOT_STYLES[e.kind as keyof typeof DOT_STYLES].className} ${inMonth ? '' : 'opacity-40'}`}></span>
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* 期間ものの帯 */}
                {lanesOf(week).map((lane, li) => (
                  <div key={li} className="relative grid grid-cols-7 h-1.5 mt-0.5">
                    {lane.map((s) => (
                      <span
                        key={s.event.id}
                        title={`${s.event.title}（${formatMonthDay(s.event.startDate)}〜${formatMonthDay(s.event.endDate)}）`}
                        className={`h-1 self-center ${s.isStart ? 'ml-1.5 rounded-l-full' : ''} ${s.isEnd ? 'mr-1.5 rounded-r-full' : ''}`}
                        style={{ gridColumn: `${s.from + 1} / ${s.to + 2}`, backgroundColor: s.color }}
                      ></span>
                    ))}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {status && <p className="mt-2 text-xs text-gray-500 text-center">{status}</p>}

        {/* 凡例（点の色）。カレンダーのすぐ下に置く */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
          {/* 「その他」は、その月に該当する予定があるときだけ出す */}
          {Object.entries(DOT_STYLES).filter(([kind]) => kind !== 'other' || events.some((e) => e.kind === 'other')).map(([kind, style]) => (
            <span key={kind} className="flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${style.className}`}></span>
              {style.label}
            </span>
          ))}
        </div>

        {/* 選んだ日の予定 */}
        {selected && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-sm font-bold text-gray-900 mb-2">{formatLongDate(selected)}</p>
            {selectedEvents.length === 0 ? (
              <p className="text-sm text-gray-500">予定はありません</p>
            ) : (
              <ul className="space-y-1.5">
                {selectedEvents.map((e) => (
                  <li key={e.id} className="flex items-start gap-2 text-sm">
                    {e.kind === 'period' ? (
                      <span className="mt-2 w-3 h-1 rounded-full flex-shrink-0" style={{ backgroundColor: periodColor(e) }}></span>
                    ) : (
                      <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${DOT_STYLES[e.kind].className}`}></span>
                    )}
                    <span className="flex-1 min-w-0 text-gray-800">{e.title}</span>
                    <span className="flex-shrink-0 text-xs text-gray-500 tabular-nums mt-0.5">
                      {e.kind === 'period'
                        ? `${formatMonthDay(e.startDate)}〜${formatMonthDay(e.endDate)}`
                        : e.startTime
                          ? `${e.startTime}〜${e.endTime}`
                          : '終日'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

      </div>
    </section>
  );
}
