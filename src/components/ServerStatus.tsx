'use client';

import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import { ServerStatus as ServerStatusType } from '@/types/server-status';
import type { MaintenanceResponse } from './MaintenanceSchedule';
import SectionHeading from './SectionHeading';

interface ServerStatusProps {
  serverAddress?: string;
  refreshInterval?: number;
}

type ServerState = 'loading' | 'online' | 'offline' | 'maintenance';

const isMaintenanceVersion = (version?: string) => version === 'Maintenance' || version === 'メンテナンス';

// 残り時間を「1:23:45」の形にする
const formatCountdown = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

// トップの右の列のいちばん上：サーバーステータス
// 稼働情報（小さく）／アドレス｜オンライン人数／Java Edition（小さく）／サーバーバージョン｜はじめての方はこちら
// メンテナンス中は、オンライン人数の代わりにメンテナンス終了までのカウントダウンを出す
export default function ServerStatus({
  serverAddress = process.env.NEXT_PUBLIC_MINECRAFT_SERVER_ADDRESS || '1necat.net',
  refreshInterval = 30000 // 30秒
}: ServerStatusProps) {
  const [status, setStatus] = useState<ServerStatusType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasInitialLoad, setHasInitialLoad] = useState(false);
  const [maintenanceEnd, setMaintenanceEnd] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // サーバーステータスを取得する関数
  const fetchServerStatus = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch(`/api/server-status?address=${encodeURIComponent(serverAddress)}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: ServerStatusType = await response.json();
      setStatus(data);
    } catch (err) {
      console.error('Failed to fetch server status:', err);
      setError(err instanceof Error ? err.message : '不明なエラーが発生しました');
      // エラー時は前回のステータスを保持
    } finally {
      setHasInitialLoad(true);
    }
  }, [serverAddress]);

  // 初回ロード（少し遅らせて、ページの表示を優先する）
  useEffect(() => {
    const timer = setTimeout(fetchServerStatus, 100);
    return () => clearTimeout(timer);
  }, [fetchServerStatus]);

  // 定期更新
  useEffect(() => {
    const interval = setInterval(fetchServerStatus, refreshInterval);
    return () => clearInterval(interval);
  }, [refreshInterval, fetchServerStatus]);

  const state: ServerState = !hasInitialLoad && !status
    ? 'loading'
    : error
      ? 'offline'
      : isMaintenanceVersion(status?.version)
        ? 'maintenance'
        : status?.online
          ? 'online'
          : 'offline';

  // メンテナンス中は、カレンダーから今のメンテナンスの終わる時刻を取る
  useEffect(() => {
    if (state !== 'maintenance') {
      setMaintenanceEnd(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/maintenance');
        if (!response.ok) return;
        const data: MaintenanceResponse = await response.json();
        const m = data.nextMaintenance;
        if (!m || cancelled) return;
        const start = new Date(m.startTime).getTime();
        const end = new Date(m.endTime).getTime();
        if (start <= Date.now() && Date.now() < end) setMaintenanceEnd(end);
      } catch {
        // 取れなければ「メンテナンス中」とだけ出す
      }
    })();
    return () => { cancelled = true; };
  }, [state]);

  // カウントダウンを1秒ごとに進める
  useEffect(() => {
    if (maintenanceEnd === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [maintenanceEnd]);

  const stateDisplay = {
    loading: { text: '確認中…', textColor: 'text-gray-500', dot: 'bg-gray-400 animate-pulse' },
    online: { text: 'オンライン', textColor: 'text-green-600', dot: 'bg-green-500 pulse-green' },
    offline: { text: 'オフライン', textColor: 'text-red-600', dot: 'bg-red-500' },
    maintenance: { text: 'メンテナンス中', textColor: 'text-orange-600', dot: 'bg-orange-500 animate-pulse' },
  }[state];

  // アドレスの右：オンライン人数（オフラインも0人）。メンテナンス中は終了までのカウントダウン。
  // 読み込み中は何も出さない
  const playersText = state === 'loading'
    ? ''
    : state === 'maintenance'
      ? (maintenanceEnd !== null && maintenanceEnd > now ? `終了まで ${formatCountdown(maintenanceEnd - now)}` : 'メンテナンス中')
      : `${state === 'online' ? status?.players.online ?? 0 : 0}人がオンライン`;

  // ログインできるバージョンの範囲（サーバーから取る）。取れないときは何も出さない
  const versionText = state === 'online' && status?.version && status.version !== 'Unknown' ? status.version : '';

  return (
    <section>
      <SectionHeading size="sm">
        サーバーステータス
      </SectionHeading>

      <div>
        {/* 稼働情報 */}
        <div className={`flex items-center gap-2 text-xs font-semibold ${stateDisplay.textColor}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${stateDisplay.dot}`}></span>
          {stateDisplay.text}
        </div>

        {/* アドレス｜オンライン人数 */}
        <div className="mt-1.5 flex items-baseline justify-between gap-4">
          <p className="text-2xl font-bold text-gray-900 tracking-wide">{serverAddress}</p>
          <p className={`text-sm font-semibold whitespace-nowrap tabular-nums ${state === 'maintenance' ? 'text-orange-600' : 'text-gray-700'}`}>{playersText}</p>
        </div>

        {/* Java Edition */}
        <p className="mt-3 text-xs font-semibold text-gray-500">Java Edition</p>

        {/* サーバーバージョン｜はじめての方はこちら */}
        <div className="mt-1.5 flex items-center justify-between gap-4">
          <p className="text-base font-semibold text-gray-900">{versionText}</p>
          <Link
            href="/lp"
            className="inline-flex items-center px-3 py-1.5 bg-[#5b8064] hover:bg-[#4a6b55] text-white text-sm font-medium rounded-md whitespace-nowrap transition-colors duration-200"
          >
            はじめての方はこちら
            <svg className="ml-1 w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
