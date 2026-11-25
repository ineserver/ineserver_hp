"use client";

import ServerStatus from "@/components/ServerStatus";
import EventSpotlight from "@/components/events/EventSpotlight";
import { ShowcaseEvent } from "@/components/events/eventUtils";
import MarketIndex from "@/components/MarketIndex";
import KeibaWidget from "@/components/keiba/KeibaWidget";
import EventCalendar from "@/components/EventCalendar";
import CommunityLinks from "@/components/CommunityLinks";
import VoteSites from "@/components/VoteSites";
import NewsSection, { type NewsByTab } from "@/components/NewsSection";

export type Event = ShowcaseEvent;

// 1列のとき（xl未満）は、右の列の欄（ステータス・カレンダー・リンク・投票サイト）をそれぞれ灰色の四角で囲む。
// PCでは右の列全体を1枚の灰色の面でくくるので、欄ごとの四角は消す
const SIDE_BOX = "bg-gray-50 rounded-lg p-5 xl:bg-transparent xl:rounded-none xl:p-0";
// 1列のとき、四角どうしの間（ステータスより下）は詰めて16pxにする（まとまりの間の64pxから48px引く）
const SIDE_BOX_NEXT = "max-xl:-mt-12";

interface HomePageClientProps {
    currentEvents: Event[];
    renderedAt: number;
    /** お知らせ欄の中身（切り替えごと） */
    news: NewsByTab;
}

// トップページ
// 上：開催中・開催予定のイベント
// PC　　：左に物価・競馬、ニュース（お知らせとパッチノート）／右にサーバーステータス、イベントカレンダー、各種リンク
// 1列のとき：物価・競馬、ニュース、ステータス、カレンダー、各種リンク、投票サイトの順（物価・競馬とニュース以外は、それぞれ灰色の四角で囲む）
export default function HomePageClient({ currentEvents, renderedAt, news }: HomePageClientProps) {
    return (
        <>
            {/* 開催中・開催予定のイベント */}
            <EventSpotlight events={currentEvents} renderedAt={renderedAt} />

            {/* カードや色帯は使わず、見出し・余白・細い線だけで区切る */}
            <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 mb-12 mt-10">
                {/* 幅の比は、中身で「物価：競馬：右の列」＝ 1:1:0.8。
                    右の列の幅 ＝ 中身（(全体 − 128px) × 2/7）＋ グレーの面の内側の余白（左右20pxずつ＝40px）。
                    128px ＝ 物価と競馬の間（40px）＋ 左右の列の間（48px）＋ 面の内側の余白（40px）。
                    これで物価・競馬はそれぞれ (全体 − 128px) × 5/14 になり、右の列の中身はその0.8倍になる */}
                {/* PC（xl以上）は左右2列。
                    1列になる幅（xl未満）では、左右の列の囲みを無いものとして（contents）中身を1本に並べ、
                    物価・競馬 → ニュース → ステータス → カレンダー → リンク（コミュニティ・サポート） → 投票サイトの順にする */}
                <div className="flex flex-col gap-16 xl:grid xl:grid-cols-[minmax(0,1fr)_calc((100%_-_128px)*2/7_+_40px)] xl:gap-x-12 xl:gap-y-16">
                    {/* 左：物価・競馬、ニュース */}
                    <div className="contents xl:block xl:space-y-16">
                        <div className="order-1 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-16 items-stretch">
                            <MarketIndex />
                            <KeibaWidget />
                        </div>
                        <div className="order-2">
                            <NewsSection news={news} />
                        </div>
                    </div>

                    {/* 右：サーバーステータス、イベントカレンダー、各種リンク */}
                    <div className="contents xl:block">
                        {/* 上に張り付く位置は、フローティングヘッダーの下になるようにずらす。
                            PCでは、右の列をごく薄いグレーの面1枚でくくって脇の欄だと分かるようにする。
                            角丸は上のイベント欄と同じ8px。面の内側の余白（20px）の分だけ面を上に出して、左右の見出しの線の高さをそろえる。
                            まとまりの間（ステータス・カレンダー・コミュニティ・投票サイト）は、左の列より詰めて40pxにする */}
                        <div className="contents xl:block xl:sticky xl:top-[5.5rem] xl:space-y-10 xl:bg-gray-50 xl:rounded-lg xl:p-5 xl:-mt-5">
                            <div className={`order-3 ${SIDE_BOX}`}>
                                <ServerStatus />
                            </div>
                            <div className={`order-4 ${SIDE_BOX} ${SIDE_BOX_NEXT}`}>
                                <EventCalendar />
                            </div>
                            <div className={`order-5 ${SIDE_BOX} ${SIDE_BOX_NEXT}`}>
                                <CommunityLinks />
                            </div>
                            <div className={`order-6 ${SIDE_BOX} ${SIDE_BOX_NEXT}`}>
                                <VoteSites />
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </>
    );
}
