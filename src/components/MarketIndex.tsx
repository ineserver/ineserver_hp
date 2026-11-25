'use client';

import Link from 'next/link';
import { useState, useEffect, useMemo, useRef, useCallback, MouseEvent, TouchEvent } from 'react';
import NavIconSvg from './NavIconSvg';
import SectionHeading from './SectionHeading';

interface ChartDataPoint {
  date: string;
  index: number;
}

interface ComparisonPreviousDay {
  value: number;
  percentage: number;
}

interface MarketIndexData {
  currentIndex: number;
  comparisonPreviousDay: ComparisonPreviousDay;
  chartData30Days: ChartDataPoint[];
}

interface MarketIndexResponse {
  status: string;
  data: MarketIndexData;
}

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// グラフの描き方：横幅を300として描き、縦は表示している枠の縦横比に合わせる。
// 隣の「競馬情報」の方が高いときは、グラフを縦に伸ばして下の端（「いねさばアイテム市場を見る」）をそろえる
const CHART_WIDTH = 300;
// 物価・競馬の欄の高さを抑えるため、グラフの最低限の高さは低め（横300に対して縦50）にする
const CHART_MIN_HEIGHT = 50;

export default function MarketIndex() {
  const [data, setData] = useState<MarketIndexData | null>(null);
  const [candles, setCandles] = useState<CandleData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; point: ChartDataPoint } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [drawHeight, setDrawHeight] = useState(CHART_MIN_HEIGHT);
  const chartObserverRef = useRef<ResizeObserver | null>(null);

  // グラフの枠の大きさを見張り、縦横比に合わせて描く高さを変える（線や点がゆがまないように）
  const chartBoxRef = useCallback((el: HTMLDivElement | null) => {
    chartObserverRef.current?.disconnect();
    chartObserverRef.current = null;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        setDrawHeight(Math.max(CHART_MIN_HEIGHT, Math.round((CHART_WIDTH * height) / width)));
      }
    });
    observer.observe(el);
    chartObserverRef.current = observer;
  }, []);

  useEffect(() => {
    const fetchMarketIndex = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [indexRes, candlesRes] = await Promise.all([
          fetch('https://api.1necat.net/api/market/index'),
          fetch('https://api.1necat.net/api/market/index/candles?timeframe=1d'),
        ]);
        if (!indexRes.ok) {
          throw new Error(`HTTP error! status: ${indexRes.status}`);
        }
        const indexJson: MarketIndexResponse = await indexRes.json();
        const candlesJson = candlesRes.ok ? await candlesRes.json() : null;

        if (indexJson.status === 'success') {
          setData(indexJson.data);
        } else {
          throw new Error('APIからデータを取得できませんでした');
        }

        if (candlesJson && candlesJson.status === 'success') {
          setCandles(candlesJson.data.candles);
        }
      } catch (err) {
        console.error('Failed to fetch market index:', err);
        setError('相場データの取得に失敗しました');
      } finally {
        setIsLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchMarketIndex();
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  // 当日の始値との比較用の計算
  const todayCandle = useMemo(() => {
    if (!data) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRaw = candles.length > 0
      ? candles[candles.length - 1]
      : null;
    const todayIsToday = todayRaw ? new Date(todayRaw.time * 1000) >= today : false;
    return todayIsToday && todayRaw
      ? {
          open: todayRaw.open,
          high: Math.max(todayRaw.high, data.currentIndex),
          low: Math.min(todayRaw.low, data.currentIndex),
          close: data.currentIndex,
        }
      : {
          open: data.currentIndex,
          high: data.currentIndex,
          low: data.currentIndex,
          close: data.currentIndex,
        };
  }, [candles, data]);

  // chartData30Days は前日分までしか含まないため、末尾に当日分（現在値）を追加する
  const chartPoints = useMemo(() => {
    if (!data) return [];
    const points = data.chartData30Days ?? [];
    // API の日付は日本時間基準の YYYY-MM-DD
    const todayStr = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
    const todayPoint = { date: todayStr, index: data.currentIndex };
    if (points.length > 0 && points[points.length - 1].date === todayStr) {
      return [...points.slice(0, -1), todayPoint];
    }
    return [...points, todayPoint].slice(-30);
  }, [data]);

  const formatIndex = (value: number) => {
    return value.toLocaleString('ja-JP', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
  };

  // SVGチャートの描画
  const renderChart = (chartData: ChartDataPoint[]) => {
    if (chartData.length < 2) return null;

    const width = CHART_WIDTH;
    const height = drawHeight;
    const padding = { top: 8, right: 8, bottom: 8, left: 8 };

    const values = chartData.map(d => d.index);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = maxVal - minVal || 1;

    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const toX = (i: number) => padding.left + (i / (chartData.length - 1)) * chartWidth;
    const toY = (val: number) => padding.top + chartHeight - ((val - minVal) / range) * chartHeight;

    const points = chartData.map((d, i) => `${toX(i)},${toY(d.index)}`).join(' ');
    const lastPoint = chartData[chartData.length - 1];
    // 配色は前日比バッジと同じく「現在値」と「当日の始値」の比較で決定する
    const isPositive = (data?.currentIndex ?? lastPoint.index) >= todayOpen;
    const lineColor = isPositive ? '#22c55e' : '#ef4444';


    // 塗りつぶし用パス
    const fillPath = `M ${toX(0)},${toY(chartData[0].index)} ` +
      chartData.slice(1).map((d, i) => `L ${toX(i + 1)},${toY(d.index)}`).join(' ') +
      ` L ${toX(chartData.length - 1)},${height - padding.bottom} L ${toX(0)},${height - padding.bottom} Z`;

    const handlePointerInteraction = (e: MouseEvent | TouchEvent) => {
      if (!svgRef.current) return;
      const svg = svgRef.current;
      const rect = svg.getBoundingClientRect();
      
      let clientX;
      if ('touches' in e) {
        clientX = e.touches[0].clientX;
      } else {
        clientX = (e as MouseEvent).clientX;
      }
      
      const x = clientX - rect.left;
      const scaleX = width / rect.width;
      const svgX = x * scaleX;
      
      let index = Math.round(((svgX - padding.left) / chartWidth) * (chartData.length - 1));
      index = Math.max(0, Math.min(chartData.length - 1, index));
      
      const d = chartData[index];
      setHoveredPoint({ x: toX(index), y: toY(d.index), point: d });
    };

    return (
      <div ref={chartBoxRef} className="relative w-full flex-1" style={{ aspectRatio: `${CHART_WIDTH}/${CHART_MIN_HEIGHT}` }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 w-full h-full touch-none"
          onMouseLeave={() => setHoveredPoint(null)}
          onMouseMove={handlePointerInteraction}
          onTouchStart={handlePointerInteraction}
          onTouchMove={handlePointerInteraction}
          onTouchEnd={() => setHoveredPoint(null)}
          onTouchCancel={() => setHoveredPoint(null)}
        >
          {/* グラデーション塗りつぶし */}
          <defs>
            <linearGradient id={`chartGrad-${isPositive ? 'up' : 'down'}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isPositive ? '#22c55e' : '#ef4444'} stopOpacity="0.25" />
              <stop offset="100%" stopColor={isPositive ? '#22c55e' : '#ef4444'} stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            d={fillPath}
            fill={`url(#chartGrad-${isPositive ? 'up' : 'down'})`}
          />

          {/* 折れ線 */}
          <polyline
            points={points}
            fill="none"
            stroke={lineColor}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* ホバー用インタラクション領域 */}
          {chartData.map((d, i) => {
            const cx = toX(i);
            const cy = toY(d.index);
            return (
              <g key={i}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="12"
                  fill="transparent"
                />
                {hoveredPoint?.point.date === d.date && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="3.5"
                    fill={lineColor}
                    stroke="white"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* ツールチップ */}
        {hoveredPoint && (
          <div
            className="absolute z-10 bg-gray-900/95 backdrop-blur-md text-white text-xs rounded-md px-2 py-1.5 pointer-events-none shadow-lg whitespace-nowrap transition-transform duration-75"
            style={{
              left: `${(hoveredPoint.x / width) * 100}%`,
              top: `${(hoveredPoint.y / height) * 100}%`,
              transform: `translate(${hoveredPoint.x > width * 0.7 ? '-100%' : hoveredPoint.x < width * 0.3 ? '0%' : '-50%'}, -130%)`,
            }}
          >
            <div className="font-semibold">{formatDate(hoveredPoint.point.date)}</div>
            <div className="flex items-baseline">
              <span className="tabular-nums">{formatIndex(hoveredPoint.point.index)}</span>
              <span className="text-[10px] text-gray-400 ml-0.5">ine</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ローディング状態
  if (isLoading) {
    return (
      <section>
        <SectionHeading icon={<NavIconSvg icon="market" className="w-5 h-5" />}>いねさば物価平均</SectionHeading>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#5b8064]"></div>
        </div>
      </section>
    );
  }

  // エラー状態
  if (error) {
    return (
      <section>
        <SectionHeading icon={<NavIconSvg icon="market" className="w-5 h-5" />}>いねさば物価平均</SectionHeading>
        <div className="flex items-center text-gray-600">
          <span className="mr-2">⚠️</span>
          <span className="text-sm">{error}</span>
        </div>
      </section>
    );
  }

  if (!data) return null;

  // 当日の始値との比較を計算
  const todayOpen = todayCandle?.open ?? data?.currentIndex ?? 0;
  const changeValue = data ? data.currentIndex - todayOpen : 0;
  const changePercentage = todayOpen > 0 ? (changeValue / todayOpen) * 100 : 0;

  const isPositiveChange = changeValue >= 0;
  // 上昇は緑、下落は赤で表示する
  const changeColor = isPositiveChange ? 'text-green-600' : 'text-red-600';
  const changeBg = isPositiveChange ? 'bg-green-50' : 'bg-red-50';
  const changeBorder = isPositiveChange ? 'border-green-200' : 'border-red-200';
  const changeSign = isPositiveChange ? '+' : '';
  const changeArrow = isPositiveChange ? '▲' : '▼';

  return (
    <section className="flex flex-col">
      <SectionHeading icon={<NavIconSvg icon="market" className="w-5 h-5" />} aside="過去30日">いねさば物価平均</SectionHeading>

      <div className="flex-1 flex flex-col">
        {/* 現在値と前日比 */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[10px] text-gray-500 mb-0.5">現在値</div>
            <div className="text-2xl font-bold text-gray-900 flex items-baseline">
              <span className="tabular-nums">{formatIndex(data.currentIndex)}</span>
              <span className="text-sm font-medium text-gray-500 ml-1">ine</span>
            </div>
          </div>
          <div className={`flex flex-col items-end px-3 py-1.5 rounded-lg border ${changeBg} ${changeBorder}`}>
            <div className="text-[10px] text-gray-500 font-normal mb-0.5 leading-none">前日比</div>
            <div className={`text-sm font-bold flex items-baseline ${changeColor}`}>
              <span className="tabular-nums">{changeArrow} {changeSign}{formatIndex(Math.abs(changeValue))}</span>
              <span className="text-[10px] font-normal opacity-80 ml-0.5">ine</span>
            </div>
            <div className={`text-xs font-semibold tabular-nums ${changeColor}`}>
              {changeSign}{changePercentage.toFixed(2)}%
            </div>
          </div>
        </div>

        {/* チャート（空いた高さいっぱいに伸ばす） */}
        <div className="mt-2 flex-1 flex flex-col">
          {renderChart(chartPoints)}
        </div>

        {/* 期間ラベル */}
        {chartPoints.length >= 2 && (
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-gray-400">
              {formatDate(chartPoints[0].date)}
            </span>
            <span className="text-[10px] text-gray-400">
              {formatDate(chartPoints[chartPoints.length - 1].date)}
            </span>
          </div>
        )}

        {/* 市場のページへ */}
        <div className="mt-3 flex justify-end">
          <Link
            href="/market"
            className="inline-flex items-center text-sm font-medium text-[#5b8064] hover:text-[#3b5c47] transition-colors duration-200 group"
          >
            いねさばアイテム市場を見る
            <svg className="w-3.5 h-3.5 ml-1.5 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
