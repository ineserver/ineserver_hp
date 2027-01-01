// よくある質問（/qa）の中身。ページ（QAClientPage）と、AI 用のデータ（/guide/ai-index.json）の両方が読む。
// AI には答えの文字だけを渡す（段落ごとに改行。リンクは [文字](URL) にする）
export interface FAQItem {
    question: string;
    answer: React.ReactNode;
    category: string;
}

export const faqData: FAQItem[] = [
    // 生活・建築
    {
        category: '生活・建築',
        question: 'レールとチェストトロッコを用いるn連かまどが作れない',
        answer: (
            <div>
                <p>保護されたかまどやチェストに対してホッパーを機能させるには、対象に対して <code className="bg-gray-100 px-2 py-1 rounded font-mono">/chopper on</code> コマンドを実行する必要があります。</p>
                <p className="mt-2 text-sm text-gray-600">※保護がかかっていない場合はコマンド不要で動作します。</p>
            </div>
        ),
    },
    {
        category: '生活・建築',
        question: 'トロッコにmobを載せられない',
        answer: (
            <div>
                <p>トロッコに乗った状態で、以下のコマンドを入力してください。</p>
                <p className="mt-2 mb-2"><code className="bg-gray-100 px-2 py-1 rounded font-mono">/train collision mobs enter</code></p>
                <p>このコマンドを実行すると、Mobをトロッコに乗せることができるようになります。</p>
            </div>
        ),
    },
    {
        category: '生活・建築',
        question: '資源更新はいつ行われるの？',
        answer: (
            <div>
                <p>資源更新は毎年夏ごろに行われます。資源更新前にはDiscordなどで通知を行います。</p>
                <p>また、ホームページのトップページにあります、「メンテナンス」セクションでもご案内いたします。</p>
            </div>
        ),
    },

    // その他
    {
        category: 'その他',
        question: 'プラグイン名を教えてほしい',
        answer: (
            <p>申し訳ございませんが、セキュリティ保持の観点から導入プラグイン名の公開は行っておりません。</p>
        ),
    },
    {
        category: 'その他',
        question: 'リソースパックのローカル版が欲しい',
        answer: (
            <div>
                <p>公式Discordサーバーの「お知らせ」チャンネルをご確認ください。配布されている場合があります。</p>
                <a
                    href="https://discord.gg/tdefsEKYhp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center mt-2 text-[#5b8064] hover:underline"
                >
                    Discordを確認する
                    <svg className="w-3.5 h-3.5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                </a>
            </div>
        ),
    },
];
