import { visit, SKIP } from 'unist-util-visit'
import type { Node, Parent } from 'unist'

// 記事・お知らせの独自の書き方（ディレクティブ）を HTML にする。
//
//   :名前[…]          文の中に書く      :command[/ds buy]（コマンド）・:red[…]（赤字）・:mark[…]（黄色いマーカー）
//   :::名前 〜 :::    何行かを囲む      :::command（コピーできるコマンドの枠）・:::details{title="…"}（折りたたみ）
//
// ここに無い名前は、書いたとおりの文字に戻す。remark-directive は半角の「:」の直後を名前として読むため、
// そのままだと「12:00」の「:00」や「スキン:レーフェン」の「:レーフェン」が消えてしまう。
// 「:名前[…]」「:::名前」のように、書き方を使うつもりで打ち間違えたらしいものは、ビルドのログで知らせる

type DirectiveType = 'containerDirective' | 'leafDirective' | 'textDirective'

interface DirectiveNode extends Parent {
    type: DirectiveType
    name: string
    attributes?: Record<string, string | null | undefined>
    data?: {
        hName?: string
        hProperties?: Record<string, unknown>
    }
}

/** 使える名前（README の「独自の書き方」と合わせる） */
const KNOWN = new Set(['command', 'details', 'red', 'mark'])

/** 文の中にだけ書けるもの */
const TEXT_ONLY = new Set(['red', 'mark'])

const USABLE = ':command[…]・:red[…]・:mark[…]・:::command・:::details'

const isDirective = (node: Node): node is DirectiveNode =>
    node.type === 'containerDirective' || node.type === 'leafDirective' || node.type === 'textDirective'

export default function remarkCustomDirectives() {
    return (tree: Node, file: { value?: unknown; path?: string }) => {
        const source = typeof file.value === 'string' ? file.value : String(file.value ?? '')
        const where = file.path ? `${file.path} の` : ''

        visit(tree, (node: Node, index: number | undefined, parent: Parent | undefined) => {
            if (!isDirective(node)) return

            if (!KNOWN.has(node.name) || (TEXT_ONLY.has(node.name) && node.type !== 'textDirective')) {
                const start = node.position?.start.offset
                const end = node.position?.end.offset
                const raw = start !== undefined && end !== undefined ? source.slice(start, end) : `:${node.name}`

                if (node.type === 'textDirective') {
                    // 「:名前」の直後に [ や { があるときだけ、打ち間違えたらしいと知らせる（「12:00」は知らせない）
                    if (raw.length > node.name.length + 1) {
                        console.warn(`記事の書き方：${where}「${raw}」は知らない書き方なので、書いたとおりの文字で出します（使えるのは ${USABLE}）`)
                    }
                    if (parent && index !== undefined) {
                        parent.children.splice(index, 1, { type: 'text', value: raw } as Node)
                        return [SKIP, index + 1]
                    }
                    return
                }

                const firstLine = raw.split('\n')[0]
                console.warn(`記事の書き方：${where}「${firstLine}」は知らない書き方です（使えるのは ${USABLE}）`)
                if (!parent || index === undefined) return
                if (node.type === 'leafDirective') {
                    // 1行の「::名前」は、書いたとおりの文字の段落にする
                    parent.children.splice(index, 1, { type: 'paragraph', children: [{ type: 'text', value: raw }] } as Node)
                    return [SKIP, index + 1]
                }
                // 囲む形（:::名前 〜 :::）は、枠を外して中身だけを出す
                parent.children.splice(index, 1, ...node.children)
                return index
            }

            const data = node.data || (node.data = {})

            // コマンド：文の中（:command[/tp @s ~ ~ ~]）は小さなコード、囲む形（:::command）はコピーできる枠
            if (node.name === 'command') {
                if (node.type === 'textDirective') {
                    data.hName = 'code'
                    data.hProperties = { className: ['command-inline'] }
                } else {
                    data.hName = 'div'
                    data.hProperties = { className: ['command-code'], ...node.attributes }
                }
            }

            // 赤字：:red[…]（中に **太字** なども書ける）
            if (node.name === 'red') {
                data.hName = 'span'
                data.hProperties = { className: ['text-red'] }
            }

            // 黄色いマーカー：:mark[…]
            if (node.name === 'mark') {
                data.hName = 'mark'
                data.hProperties = { className: ['text-mark'] }
            }

            // 折りたたみ：:::details{title="…"}
            if (node.name === 'details') {
                data.hName = 'details'
                data.hProperties = { className: ['collapsible-detail'], ...node.attributes }

                // title があれば、見出し（summary）として先頭に入れる
                const title = node.attributes?.title
                if (title) {
                    const summaryNode = {
                        type: 'element',
                        data: { hName: 'summary' },
                        children: [{ type: 'text', value: title }],
                    }
                    node.children.unshift(summaryNode as unknown as Node)
                }
            }
        })
    }
}
