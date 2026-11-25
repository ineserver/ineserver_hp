import Header from "@/components/Header";
import HomePageClient, { Event } from "@/components/HomePageClient";
import type { NewsByTab, NewsItem } from "@/components/NewsSection";
import { getAnnouncementExcerpt, getAnnouncementFilesLight } from "../../lib/content";
import { getAllPatchNotes } from "@/lib/patch-notes";
import { getBandPalette } from "../../lib/image-color";

export const revalidate = 60;

// トップのニュースに出す件数（1件目は全文）
const NEWS_COUNT = 5;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' });

export default async function Home() {
  const announcementsData = getAnnouncementFilesLight();

  const publishedAnnouncements = announcementsData.filter((announcement) => {
    return typeof announcement === 'object' && announcement !== null && 'published' in announcement
      ? (announcement as { published?: boolean }).published !== false
      : true;
  });

  // 開催中・開催予定のイベント（type: pickup で期間があり、まだ終わっていないもの）
  const currentDate = new Date();
  const eventsWithoutColor: Event[] = publishedAnnouncements
    .filter((item) => item.type === 'pickup' && item.eventStartDate && item.eventEndDate)
    .filter((item) => currentDate <= new Date(item.eventEndDate as string))
    .map((item) => ({
      id: item.id,
      title: item.title || '',
      description: item.description || '',
      startDate: item.eventStartDate as string,
      endDate: item.eventEndDate as string,
      image: (item.image || item.Image) as string | undefined,
      date: item.date as string | undefined,
      featured: item.featured === true,
      excerpt: getAnnouncementExcerpt(item.id),
    }));

  // 背景のにじみの色はバナー画像から取り出す
  const currentEvents: Event[] = await Promise.all(
    eventsWithoutColor.map(async (event) => ({ ...event, palette: await getBandPalette(event.image) }))
  );

  // ニュース欄：お知らせ（ピックアップは上のイベント欄と重なるので除く）とパッチノート。
  // 「すべて／重要なお知らせ／お知らせ／パッチノート」の切り替えごとに、新しい順に5件を用意する
  const patchNotes = await getAllPatchNotes();
  type Timed = NewsItem & { time: number };
  const announcementNews: Timed[] = publishedAnnouncements
    .filter((item) => item.type !== 'pickup' && typeof item.date === 'string')
    .map((item) => ({
      kind: 'announcement' as const,
      id: item.id,
      title: item.title || '',
      description: item.description || '',
      date: formatDate(item.date as string),
      href: `/announcements/${item.id}`,
      important: item.type === 'important',
      time: new Date(item.date as string).getTime(),
    }));
  const patchNews: Timed[] = patchNotes
    .filter((note) => note.isoDate)
    .map((note) => ({
      kind: 'patch' as const,
      id: note.slug,
      title: note.description || `パッチノート ${note.version}`,
      description: '',
      date: note.date,
      href: `/patch-notes/${note.slug}`,
      time: new Date(note.isoDate as string).getTime(),
    }));
  // 新しい順に NEWS_COUNT 件
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const newest = (items: Timed[]): NewsItem[] => [...items].sort((a, b) => b.time - a.time).slice(0, NEWS_COUNT).map(({ time, ...item }) => item);
  const news: NewsByTab = {
    all: newest([...announcementNews, ...patchNews]),
    important: newest(announcementNews.filter((item) => item.important)),
    normal: newest(announcementNews.filter((item) => !item.important)),
    patch: newest(patchNews),
  };

  return (
    <>
      <Header />
      <div className="flex-grow bg-white">
        <HomePageClient
          currentEvents={currentEvents}
          renderedAt={currentDate.getTime()}
          news={news}
        />
      </div>
    </>
  );
}
