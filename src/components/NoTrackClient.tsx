'use client';

import { useEffect, useState } from 'react';
import { NO_TRACK_PATH, NO_TRACK_STORAGE_KEY } from '@/lib/analytics';

type Status = 'checking' | 'excluded' | 'restored' | 'unavailable';

// /notrack を開くとこのブラウザに印を付け、/notrack?undo を開くと印を消す。
// 印が付いたブラウザでは、layout.tsx が GA を読み込まない
export default function NoTrackClient() {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).has('undo')) {
        localStorage.removeItem(NO_TRACK_STORAGE_KEY);
        setStatus('restored');
      } else {
        localStorage.setItem(NO_TRACK_STORAGE_KEY, '1');
        setStatus('excluded');
      }
    } catch {
      setStatus('unavailable');
    }
  }, []);

  if (status === 'checking') {
    return <p className="text-gray-600">確認しています…</p>;
  }

  if (status === 'unavailable') {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">印を残せませんでした</h1>
        <p className="text-gray-700 leading-relaxed">
          このブラウザでは保存ができないため、計測から外せません。プライベートブラウズを使っている場合は、通常の画面で開き直してください。
        </p>
      </div>
    );
  }

  if (status === 'restored') {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">計測に戻しました</h1>
        <p className="text-gray-700 leading-relaxed">
          このブラウザは、次にサイトを開いたときから計測されます。
        </p>
        {/* 開き直したときに印を付け直すため、ページを読み込み直すリンクにする */}
        <a href={NO_TRACK_PATH} className="inline-block text-[#5b8064] underline">
          もう一度、計測から外す
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">このブラウザは計測から外れています</h1>
      <p className="text-gray-700 leading-relaxed">
        このブラウザでは、Googleアナリティクスを読み込みません。
      </p>
      <p className="text-gray-700 leading-relaxed">
        印はこのブラウザにだけ残ります。別のブラウザを使うときや、サイトのデータを消したときは、もう一度このページを開いてください。
      </p>
      <a href={`${NO_TRACK_PATH}?undo`} className="inline-block text-[#5b8064] underline">
        計測に戻す
      </a>
    </div>
  );
}
