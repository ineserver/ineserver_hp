import { visit, SKIP } from 'unist-util-visit'
import type { Node, Parent } from 'unist'

// 1行に YouTube の URL だけを書いたら、動画の埋め込みにする。
// ブラウザのアドレス欄の URL をそのまま貼ればよい（watch?v=…・youtu.be/…・/shorts/…・/live/…・/embed/… のどれでも）。
// 文の中の URL や、[文字](URL) のように文字を付けたリンクは、今までどおりのリンクのまま。
// URL に t=90 や t=1m30s が付いていれば、その位置から再生する

interface TextNode extends Node { value: string }
interface LinkNode extends Parent { url: string }

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/

/** YouTube の URL から、動画の ID と再生を始める秒数を取り出す。YouTube の動画でなければ null */
export function parseYoutubeUrl(text: string): { id: string; start?: number } | null {
    let url: URL
    try {
        url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
    } catch {
        return null
    }
    const host = url.hostname.replace(/^(www|m)\./, '')
    const parts = url.pathname.split('/').filter(Boolean)
    let id: string | undefined
    if (host === 'youtu.be') id = parts[0]
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (parts[0] === 'watch') id = url.searchParams.get('v') ?? undefined
        else if (['shorts', 'live', 'embed'].includes(parts[0])) id = parts[1]
    }
    if (!id || !VIDEO_ID.test(id)) return null

    // t=90・t=90s・t=1m30s・start=90
    const t = url.searchParams.get('t') ?? url.searchParams.get('start')
    const m = t?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/)
    const start = m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
    return start > 0 ? { id, start } : { id }
}

const embedHtml = ({ id, start }: { id: string; start?: number }) =>
    `<div class="youtube-embed" style="position: relative; width: 100%; max-width: 720px; aspect-ratio: 16 / 9;">` +
    `<iframe src="https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ''}" title="YouTube の動画"` +
    ` style="position: absolute; inset: 0; width: 100%; height: 100%; border: 0; border-radius: 8px;" loading="lazy"` +
    ` allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"` +
    ` referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`

export default function remarkYoutubeEmbed() {
    return (tree: Node) => {
        visit(tree, 'paragraph', (node: Node, index: number | undefined, parent: Parent | undefined) => {
            const children = (node as Parent).children
            if (!parent || index === undefined || children.length !== 1 || children[0].type !== 'link') return
            const link = children[0] as LinkNode
            // 文字を付けたリンク（[動画はこちら](URL)）は埋め込みにしない。URL そのものが書かれているときだけ
            const text = link.children.length === 1 && link.children[0].type === 'text' ? (link.children[0] as TextNode).value : ''
            const video = parseYoutubeUrl(link.url)
            if (!video || !text || parseYoutubeUrl(text)?.id !== video.id) return
            parent.children.splice(index, 1, { type: 'html', value: embedHtml(video) } as Node)
            return [SKIP, index + 1]
        })
    }
}
