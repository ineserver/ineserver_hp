import { MetadataRoute } from 'next';
import { getAnnouncementFilesLight } from '../../lib/content';
import { getGuideArticleSlugs } from '@/lib/guide';
import fs from 'fs';
import path from 'path';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.1necat.net';
  const currentDate = new Date();

  // 静的ページ
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/guide`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/server-guide`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/announcements`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/patch-notes`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/keiba`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/keiba/horses`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/fx`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/qa`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/tutorial`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/history`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/recruit`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/lp`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  // お知らせページ
  const announcements = getAnnouncementFilesLight();
  const announcementPages: MetadataRoute.Sitemap = announcements.map((item) => {
    let lastModified = currentDate;
    if (item.date) {
      const parsed = new Date(item.date);
      if (!isNaN(parsed.getTime())) {
        lastModified = parsed;
      }
    }
    return {
      url: `${baseUrl}/announcements/${item.id}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    };
  });

  // パッチノートページ
  const patchNotesDir = path.join(process.cwd(), 'content', 'patch-notes');
  let patchNotePages: MetadataRoute.Sitemap = [];

  if (fs.existsSync(patchNotesDir)) {
    const patchNoteFiles = fs.readdirSync(patchNotesDir).filter(file => file.endsWith('.md'));
    patchNotePages = patchNoteFiles.map((file) => ({
      url: `${baseUrl}/patch-notes/${file.replace('.md', '')}`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }));
  }

  // wikiの記事ページ（/guide/記事ファイルの名前。公開している記事だけ）
  const guidePages: MetadataRoute.Sitemap = getGuideArticleSlugs().map((slug) => ({
    url: `${baseUrl}/guide/${slug}`,
    lastModified: currentDate,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [
    ...staticPages,
    ...announcementPages,
    ...patchNotePages,
    ...guidePages,
  ];
}
