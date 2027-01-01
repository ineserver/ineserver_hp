'use client';

import Link from 'next/link';
import SectionHeading from './SectionHeading';
import { UPTIME_URL } from '@/lib/navigation';
import { trackExternalLink } from '@/lib/analytics';

const ROW_CLASS = 'group flex items-center gap-3 py-2.5';

// トップの右の列：コミュニティ・サポートのリンク（Discord・よくある質問・処罰リスト・既知の不具合・死活情報・運営ブログ）。
// カードは使わず、細い線で区切った一覧にする（名前だけを出し、説明は出さない）
export default function CommunityLinks() {
  return (
    <section>
      <SectionHeading size="sm">
        コミュニティ・サポート
      </SectionHeading>
      <ul className="divide-y divide-gray-100 -mt-2">
        <li>
          <a
            href="https://discord.gg/tdefsEKYhp"
            target="_blank"
            rel="noopener noreferrer"
            className={ROW_CLASS}
          >
            <span className="w-6 h-6 flex items-center justify-center flex-shrink-0">
              <svg aria-hidden="true" className="w-5 h-5 text-[#5865F2]" fill="currentColor" viewBox="0 0 24 24"> <path d="M20.317 4.492c-1.53-.69-3.17-1.2-4.885-1.49a.075.075 0 0 0-.079.036c-.21.369-.444.85-.608 1.23a18.566 18.566 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.23A.077.077 0 0 0 8.562 3c-1.714.29-3.354.8-4.885 1.491a.07.07 0 0 0-.032.027C.533 9.093-.32 13.555.099 17.961a.08.08 0 0 0 .031.055 20.03 20.03 0 0 0 5.993 2.98.078.078 0 0 0 .084-.026 13.83 13.83 0 0 0 1.226-1.963.074.074 0 0 0-.041-.104 13.201 13.201 0 0 1-1.872-.878.075.075 0 0 1-.008-.125c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.764 8.18 1.764 12.061 0a.075.075 0 0 1 .079.009c.12.098.245.195.372.288a.075.075 0 0 1-.006.125c-.598.344-1.22.635-1.873.877a.075.075 0 0 0-.041.105c.36.687.772 1.341 1.225 1.962a.077.077 0 0 0 .084.028 19.963 19.963 0 0 0 6.002-2.981.076.076 0 0 0 .032-.054c.5-5.094-.838-9.52-3.549-13.442a.06.06 0 0 0-.031-.028zM8.02 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.956-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.956 2.38-2.157 2.38zm7.975 0c-1.183 0-2.157-1.069-2.157-2.38 0-1.312.955-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.946 2.38-2.157 2.38z" /> </svg>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#5b8064] transition-colors duration-200">公式Discord</span>
            </span>
            <svg className="w-4 h-4 text-gray-400 group-hover:text-[#5b8064] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
          </a>
        </li>
        <li>
          <Link href="/qa" className={ROW_CLASS}>
            <span className="w-6 h-6 flex items-center justify-center flex-shrink-0">
              <svg aria-hidden="true" className="w-5 h-5 text-[#5b8064]" fill="none" stroke="currentColor" viewBox="0 0 24 24"> <circle cx="12" cy="12" r="10" strokeWidth="2" /> <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01" /> </svg>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#5b8064] transition-colors duration-200">よくある質問</span>
            </span>
            <svg className="w-4 h-4 text-gray-400 group-hover:text-[#5b8064] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </Link>
        </li>
        <li>
          <Link href="/bans" className={ROW_CLASS}>
            <span className="w-6 h-6 flex items-center justify-center flex-shrink-0">
              <svg aria-hidden="true" className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"> <circle cx="12" cy="12" r="10" /> <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /> </svg>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#5b8064] transition-colors duration-200">処罰リスト</span>
            </span>
            <svg className="w-4 h-4 text-gray-400 group-hover:text-[#5b8064] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </Link>
        </li>
        <li>
          <a
            href="https://github.com/ineserver/ineserver-Public/issues"
            target="_blank"
            rel="noopener noreferrer"
            className={ROW_CLASS}
          >
            <span className="w-6 h-6 flex items-center justify-center flex-shrink-0">
              <svg aria-hidden="true" className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24"> <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /> </svg>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#5b8064] transition-colors duration-200">既知の不具合</span>
            </span>
            <svg className="w-4 h-4 text-gray-400 group-hover:text-[#5b8064] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
          </a>
        </li>
        <li>
          <a
            href={UPTIME_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackExternalLink('uptime_status', UPTIME_URL)}
            className={ROW_CLASS}
          >
            <span className="w-6 h-6 flex items-center justify-center flex-shrink-0">
              {/* 心拍の線（Tabler Icons の activity） */}
              <svg aria-hidden="true" className="w-5 h-5 text-[#5b8064]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"> <path d="M3 12h4l3 8l4 -16l3 8h4" /> </svg>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#5b8064] transition-colors duration-200">死活情報</span>
            </span>
            <svg className="w-4 h-4 text-gray-400 group-hover:text-[#5b8064] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
          </a>
        </li>
        <li>
          <a
            href="https://note.com/inecat"
            target="_blank"
            rel="noopener noreferrer"
            className={ROW_CLASS}
          >
            <span className="w-6 h-6 flex items-center justify-center flex-shrink-0">
              <svg aria-hidden="true" className="w-5 h-5 text-black" fill="currentColor" viewBox="-4 -4 32 32"> <path d="M0 .279c4.623 0 10.953-.235 15.498-.117 6.099.156 8.39 2.813 8.468 9.374.077 3.71 0 14.335 0 14.335h-6.598c0-9.296.04-10.83 0-13.759-.078-2.578-.814-3.807-2.795-4.041-2.097-.235-7.975-.04-7.975-.04v17.84H0Z" /> </svg>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#5b8064] transition-colors duration-200">運営ブログ</span>
            </span>
            <svg className="w-4 h-4 text-gray-400 group-hover:text-[#5b8064] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
          </a>
        </li>
      </ul>
    </section>
  );
}
