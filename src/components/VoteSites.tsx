'use client';

import Image from 'next/image';
import SectionHeading from './SectionHeading';
import { VOTE_SITES } from '@/lib/navigation';
import { trackExternalLink } from '@/lib/analytics';

// トップに並べる投票サイト（サイトの一覧は src/lib/navigation.ts）。
// カードは使わず、細い線で区切った一覧にする
export default function VoteSites() {
  return (
    <section>
      <SectionHeading size="sm">
        投票サイト
      </SectionHeading>
      <ul className="divide-y divide-gray-100 -mt-2">
        {VOTE_SITES.map((site) => (
          <li key={site.id}>
            <a
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackExternalLink(site.id, site.url)}
              className="group flex items-center gap-3 py-2.5"
            >
              <span className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                <Image
                  src={`https://www.google.com/s2/favicons?domain=${site.domain}&sz=32`}
                  alt=""
                  width={16}
                  height={16}
                  className="w-4 h-4"
                  unoptimized
                />
              </span>
              <span className="flex-1 text-sm font-semibold text-gray-900 group-hover:text-[#5b8064] transition-colors duration-200">{site.name}</span>
              <svg className="w-4 h-4 text-gray-400 group-hover:text-[#5b8064] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
