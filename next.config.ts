import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname),
  experimental: {
    workerThreads: false,
  },
  // wikiトップの絞り込みで読み（ひらがな）を付ける辞書。まとめずにそのまま読み込み、
  // 1時間ごとの作り直しでも辞書のファイルを読めるように、本番用の出力に辞書を含める
  serverExternalPackages: ['kuromoji'],
  outputFileTracingIncludes: {
    '/guide': ['./node_modules/kuromoji/dict/**/*'],
  },
  async redirects() {
    return [
      // 道路・鉄道のガイドラインを「交通の登録」1ページにまとめたため、古いURLを転送する
      { source: '/transport/road', destination: '/guide/registration', permanent: true },
      { source: '/transport/rail', destination: '/guide/registration', permanent: true },
      // 路線図はマップに統合したため廃止
      { source: '/transport/route_map', destination: 'https://map.1necat.net', permanent: true },
      // 記事名のつづりを直したため、古いURLを転送する（achivements → achievements、imageflame → imageframe）
      { source: '/guide/achivements', destination: '/guide/achievements', permanent: true },
      { source: '/guide/imageflame', destination: '/guide/imageframe', permanent: true },
      // wikiの記事は、分類に関係なく /guide/記事ファイルの名前 にまとめた。
      // 旧カテゴリ（くらし・経済・娯楽・交通）の一覧はwikiトップへ、記事は新しいURLへ転送する
      ...['life', 'economy', 'adventure', 'transport'].flatMap((category) => [
        { source: `/${category}`, destination: '/guide', permanent: true },
        { source: `/${category}/:slug`, destination: '/guide/:slug', permanent: true },
      ]),
      // ルール・規約の記事も同じ（/server-guide の一覧は、はじめての方への一本道を作るときに決める）
      { source: '/server-guide/:slug', destination: '/guide/:slug', permanent: true },
    ];
  },
  images: {
    // img.1necat.net（Cloudflare R2）の画像は Cloudflare Images で変換して配信する
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'img.1necat.net',
      },
      {
        protocol: 'https',
        hostname: 'www.google.com',
      },
      {
        protocol: 'https',
        hostname: 'minotar.net',
      },
    ],
  },
};

export default nextConfig;
