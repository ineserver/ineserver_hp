import type { Metadata, Viewport } from "next";
import Script from "next/script";
// 約物（括弧類）を半角幅にする YakuHanJPs を自サイトから配信する
import "yakuhanjp/dist/css/yakuhanjp_s.css";
import "./globals.css";

const siteUrl = "https://www.1necat.net";
const siteName = "いねさば";
const siteDescription = "住民と一緒に街を作っている、マインクラフトの都市計画サーバー「いねさば」の紹介ページです。街の様子や、市場・追加アイテムなどの仕組みを紹介しています。";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  keywords: [
    "Minecraft",
    "マインクラフト",
    "マイクラ",
    "サーバー",
    "マルチプレイ",
    "いねさば",
    "ineserver",
    "Java版",
    "サバイバル",
  ],
  authors: [{ name: "いね" }],
  creator: "いねさば",
  publisher: "いねさば",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: siteUrl,
    siteName: siteName,
    title: siteName,
    description: siteDescription,
    images: [
      {
        url: `${siteUrl}/server-icon.png`,
        width: 256,
        height: 256,
        alt: `${siteName} ロゴ`,
      },
    ],
  },
  twitter: {
    card: "summary",
    title: siteName,
    description: siteDescription,
    images: [`${siteUrl}/server-icon.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: siteUrl,
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

import Footer from "@/components/Footer";
import StructuredData from "@/components/StructuredData";
import { NO_TRACK_PATH, NO_TRACK_STORAGE_KEY } from "@/lib/analytics";

// Google Analytics 測定ID（環境変数から取得）
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        {/* Google Analytics
            運営の端末（/notrack を開いて印を付けたブラウザ）と /notrack 自体では読み込まない */}
        {GA_MEASUREMENT_ID && (
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              (function () {
                try {
                  if (location.pathname.replace(/\\/$/, '') === '${NO_TRACK_PATH}') return;
                  if (localStorage.getItem('${NO_TRACK_STORAGE_KEY}') === '1') return;
                } catch (e) {}
                window.dataLayer = window.dataLayer || [];
                window.gtag = function () { window.dataLayer.push(arguments); };
                window.gtag('js', new Date());
                window.gtag('config', '${GA_MEASUREMENT_ID}');
                var script = document.createElement('script');
                script.async = true;
                script.src = 'https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}';
                document.head.appendChild(script);
              })();
            `}
          </Script>
        )}

        {/* 構造化データ: WebSite */}
        <StructuredData
          type="WebSite"
          data={{
            name: "いねさば",
            url: "https://www.1necat.net",
            description: siteDescription,
          }}
        />

        {/* 構造化データ: Organization */}
        <StructuredData
          type="Organization"
          data={{
            name: "いねさば",
            url: "https://www.1necat.net",
            logo: "https://www.1necat.net/server-icon.png",
            description: siteDescription,
            sameAs: [],
          }}
        />
      </head>
      <body className="noto flex flex-col min-h-screen">
        <main className="flex-grow">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
