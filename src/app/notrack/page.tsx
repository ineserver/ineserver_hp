import type { Metadata } from "next";
import Header from "@/components/Header";
import NoTrackClient from "@/components/NoTrackClient";

// 運営の端末を計測から外すためのページ。どこからもリンクせず、検索にも載せない
export const metadata: Metadata = {
  title: "計測の設定",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NoTrackPage() {
  return (
    <>
      <Header />
      <div className="max-w-xl mx-auto px-4 py-16">
        <NoTrackClient />
      </div>
    </>
  );
}
