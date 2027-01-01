import GuideArticlePage from '@/components/GuideArticlePage';
import { getGuideArticleData, getGuideArticleSlugs, getGuideNav } from '@/lib/guide';
import { parseGuideTags } from '@/lib/guide-tags';
import { splitGuideSections } from '@/lib/guide-sections';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

// wikiの記事ページ（/guide/記事ファイルの名前）。見た目は GuideArticlePage。
// 以前の /life/〜・/economy/〜・/adventure/〜・/transport/〜・/server-guide/〜 は、next.config.ts でここへ転送する
interface PageProps {
    params: Promise<{ slug: string }>;
}

// 静的生成: ビルド時に全ページを事前生成
export async function generateStaticParams() {
    return getGuideArticleSlugs().map((slug) => ({ slug }));
}

// 本文から数行抜粋（description が無いとき）
const getTextExcerpt = (htmlContent: string): string => {
    const textContent = htmlContent
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .trim();
    const lines = textContent.split('\n').filter((line) => line.trim().length > 0);
    const excerpt = lines.slice(0, 3).join(' ').substring(0, 150);
    return excerpt + (excerpt.length >= 150 ? '...' : '');
};

// OGP情報の生成
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const contentData = await getGuideArticleData(slug);

    if (!contentData) {
        return {
            title: 'ページが見つかりません',
            description: 'お探しのページは見つかりませんでした。',
        };
    }

    const pageTitle = contentData.title || 'いねさばwiki';
    const title = `${pageTitle} | いねさば`;
    const description = contentData.description || getTextExcerpt(contentData.contentHtml || contentData.content || '');
    const image = contentData.image as string | undefined;

    return {
        title: pageTitle,
        description,
        alternates: { canonical: `/guide/${slug}` },
        openGraph: {
            title,
            description,
            type: 'article',
            url: `/guide/${slug}`,
            siteName: 'いねさば',
            ...(image && {
                images: [{ url: image, alt: contentData.title || 'いねさばwikiの記事の画像' }],
            }),
        },
        twitter: {
            card: image ? 'summary_large_image' : 'summary',
            title,
            description,
            ...(image && { images: [image] }),
        },
    };
}

export default async function GuideArticleRoute({ params }: PageProps) {
    const { slug } = await params;
    const contentData = await getGuideArticleData(slug);

    if (!contentData) {
        notFound();
    }

    // 記事を読む関数は、本文のHTMLを content に入れて返す
    return (
        <GuideArticlePage
            title={contentData.title || ''}
            description={contentData.description || ''}
            tags={parseGuideTags(contentData.tags).tags}
            sections={splitGuideSections(contentData.content || '')}
            nav={getGuideNav()}
            currentSlug={slug}
        />
    );
}
