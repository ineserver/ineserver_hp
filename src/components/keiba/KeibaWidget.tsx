'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import NavIconSvg from '@/components/NavIconSvg';
import SectionHeading from '@/components/SectionHeading';
import {
  fetchKeiba,
  formatDateShort,
  formatIne,
  formatOdds,
  frameOf,
  gateCountOf,
  raceApiPath,
  racePath,
  type Odds,
  type RaceClass,
  type RaceDetail,
  type RaceStatus,
  type RaceSummary,
} from '@/lib/keiba';
import { GateBox, StatusBadge, rankClass } from './KeibaParts';
import { oddsClass } from './EntryTable';

// トップページに置く競馬の案内。
//   発売中（ゲートイン・競走中も）のレースがあれば単勝1番人気、無ければ前回の開催の単勝の結果を出す。
//   出すのは「日付・発走時刻・状態」「レース番号・レース名」「単勝（馬名・払戻金・オッズ・人気）」だけ
const CLASS_RANK: Record<RaceClass, number> = { G1: 5, G2: 4, OP: 3, ONE_WIN: 2, SHINBA: 1 };
const rankOf = (race: RaceSummary) => (race.class ? CLASS_RANK[race.class] : 0);
const REFRESH_MS = 30_000;
const LIVE: RaceStatus[] = ['BETTING', 'GATE', 'RUNNING'];
const byDate = (a: RaceSummary, b: RaceSummary) => a.date.localeCompare(b.date) || (a.number ?? 0) - (b.number ?? 0);

type WidgetState =
  | { kind: 'loading' }
  | { kind: 'live'; race: RaceDetail; odds: Odds | null }
  | { kind: 'result'; race: RaceDetail }
  | { kind: 'none' }
  | { kind: 'error' };

async function loadWidget(): Promise<WidgetState> {
  const live = await fetchKeiba<{ races: RaceSummary[] }>(
    '/api/keiba/races?status=BETTING,GATE,RUNNING&order=asc&limit=5',
    { cache: 'no-store' },
  );
  if (!live.ok) return { kind: 'error' };
  // 発売中・ゲートイン・競走中のうち、いちばん早いレース
  const next = live.data.races.filter(r => r.status && LIVE.includes(r.status)).sort(byDate)[0];
  if (next) {
    const [detail, odds] = await Promise.all([
      fetchKeiba<RaceDetail>(raceApiPath(next.raceId), { cache: 'no-store' }),
      fetchKeiba<Odds>(`${raceApiPath(next.raceId)}/odds`, { cache: 'no-store' }),
    ]);
    if (detail.ok) return { kind: 'live', race: detail.data, odds: odds.ok ? odds.data : null };
  }

  // 前回の開催日のうち、いちばん格が上のレース（同じ格なら後のレース）
  const finished = await fetchKeiba<{ races: RaceSummary[] }>(
    '/api/keiba/races?status=FINISHED&order=desc&limit=20',
    { cache: 'no-store' },
  );
  if (!finished.ok) return { kind: 'error' };
  const done = finished.data.races.filter(r => r.status === 'FINISHED');
  const latestDate = done.map(r => r.date).sort().at(-1);
  if (!latestDate) return { kind: 'none' };
  const main = done
    .filter(r => r.date === latestDate)
    .sort((a, b) => rankOf(b) - rankOf(a) || (b.number ?? 0) - (a.number ?? 0))[0];
  const detail = await fetchKeiba<RaceDetail>(raceApiPath(main.raceId), { cache: 'no-store' });
  return detail.ok ? { kind: 'result', race: detail.data } : { kind: 'error' };
}

// 1行目：日付・発走時刻・状態（確定など）／2行目：レース番号・レース名
function RaceHeading({ race }: { race: RaceDetail }) {
  const { md, weekday } = formatDateShort(race.date);
  return (
    <Link href={racePath(race.raceId)} className="block group">
      <div className="flex items-center gap-2 text-xs text-gray-500 tabular-nums">
        <span>{md}（{weekday}）</span>
        {race.postTime && <span>{race.postTime}</span>}
        <StatusBadge status={race.status} size="sm" />
      </div>
      <div className="flex items-center gap-2 mt-1">
        {race.number != null && <span className="text-sm font-bold text-gray-500 tabular-nums">{race.number}R</span>}
        <span className="text-base font-bold text-gray-900 group-hover:underline underline-offset-2">{race.name}</span>
      </div>
    </Link>
  );
}

// 3行目の札（単勝・1番人気）
const RowLabel = ({ children }: { children: string }) => (
  <span className="inline-block px-1.5 text-center text-white text-xs font-bold rounded bg-[#565eb0] whitespace-nowrap">{children}</span>
);

// 発売中：単勝1番人気の馬名とオッズだけ
function LiveOdds({ race, odds }: { race: RaceDetail; odds: Odds | null }) {
  const gateCount = gateCountOf(race);
  const nameOf = new Map(race.entries.map(e => [e.gate, e.horseName]));
  const favorite = [...(odds?.win ?? [])].sort((a, b) => a.popularity - b.popularity || a.gate - b.gate)[0];
  return (
    <>
      <RaceHeading race={race} />
      {favorite ? (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-sm tabular-nums">
          <RowLabel>1番人気</RowLabel>
          <GateBox gate={favorite.gate} frame={frameOf(favorite.gate, gateCount)} size="sm" />
          <span className="flex-1 min-w-0 truncate font-bold text-gray-900">{nameOf.get(favorite.gate) ?? `${favorite.gate}番`}</span>
          <span className={`whitespace-nowrap ${oddsClass(favorite.odds)}`}>{formatOdds(favorite.odds)}倍</span>
        </div>
      ) : (
        <p className="mt-3 pt-3 border-t border-gray-100 text-sm text-gray-500">まだ馬券が売れていません。</p>
      )}
    </>
  );
}

// 結果：単勝の馬名・払戻金・オッズ・人気だけ（同着で単勝が複数あるときは全部）
function LastResult({ race }: { race: RaceDetail }) {
  const gateCount = gateCountOf(race);
  const nameOf = new Map([...race.entries.map(e => [e.gate, e.horseName] as const), ...race.results.map(r => [r.gate, r.horseName] as const)]);
  const win = race.payouts.filter(p => p.betType === 'WIN');
  return (
    <>
      <RaceHeading race={race} />
      {win.length > 0 && (
        <table className="w-full mt-3 text-sm tabular-nums">
          <thead>
            <tr className="text-[10px] text-gray-500 border-b border-gray-100">
              <th className="pb-1 text-left font-normal" colSpan={2}>単勝</th>
              <th className="pb-1 text-right font-normal">払戻金</th>
              <th className="pb-1 pl-2 text-right font-normal">オッズ</th>
              <th className="pb-1 pl-2 text-right font-normal">人気</th>
            </tr>
          </thead>
          <tbody>
            {win.map(p => {
              const gate = p.selection[0];
              return (
                <tr key={p.selection.join('-')} className="border-b border-gray-100 last:border-b-0">
                  <td className="py-2 w-7 min-w-[1.75rem]"><GateBox gate={gate} frame={frameOf(gate, gateCount)} size="sm" /></td>
                  <td className="py-2 pl-1.5 font-bold text-gray-900 truncate max-w-0 w-full">{nameOf.get(gate) ?? `${gate}番`}</td>
                  <td className="py-2 text-right font-bold text-gray-900 whitespace-nowrap">{formatIne(p.payout)}</td>
                  <td className="py-2 pl-2 text-right text-gray-600 whitespace-nowrap">{formatOdds(p.odds)}倍</td>
                  <td className="py-2 pl-2 text-right whitespace-nowrap">
                    {p.popularity != null && <span className={`px-1.5 rounded text-xs ${rankClass(p.popularity)}`}>{p.popularity}人気</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}

export default function KeibaWidget() {
  const [state, setState] = useState<WidgetState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const next = await loadWidget();
      if (!cancelled) setState(next);
    };
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const label = state.kind === 'live' ? '最新オッズ' : state.kind === 'result' ? '前回の結果' : '';

  return (
    <section className="flex flex-col">
      <SectionHeading icon={<NavIconSvg icon="keiba" className="w-5 h-5" />} aside={label || undefined}>競馬情報</SectionHeading>

      <div className="flex-1 flex flex-col">
        {state.kind === 'loading' && (
          <div className="flex items-center justify-center py-6">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#5b8064]" />
          </div>
        )}
        {state.kind === 'error' && <p className="text-sm text-gray-600">競馬の情報を読み込めませんでした。</p>}
        {state.kind === 'none' && <p className="text-sm text-gray-600">まだレースの記録がありません。</p>}
        {state.kind === 'live' && <LiveOdds race={state.race} odds={state.odds} />}
        {state.kind === 'result' && <LastResult race={state.race} />}

        {/* i-keiba のページへ（隣の物価の欄と下の端をそろえるため、いちばん下に置く） */}
        <div className="mt-auto pt-3 flex justify-end">
          <Link
            href="/keiba"
            className="inline-flex items-center text-sm font-medium text-[#5b8064] hover:text-[#3b5c47] transition-colors duration-200 group"
          >
            i-keiba を見る
            <svg className="w-3.5 h-3.5 ml-1.5 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
