'use client';

import { useState } from 'react';
import parse, { DOMNode, Element, domToReact, HTMLReactParserOptions } from 'html-react-parser';
import CommandCode from '@/components/CommandCode';
import CollapsibleDetail from '@/components/CollapsibleDetail';
import ImageModal from '@/components/ImageModal';
import CodeBlock from '@/components/CodeBlock';
import { cfImageUrl } from '@/lib/cloudflare-image';

// 記事の本文（Markdown から作った HTML）を描く。
// コマンド・コードブロック・画像（押すと拡大）・折りたたみを、サイト共通の部品に置き換える。
// 記事ページ（ContentArticlePage）で使う
export default function ArticleBody({ html }: { html: string }) {
  const [modalImage, setModalImage] = useState<{ src: string; alt: string } | null>(null);

  // html-react-parser options
  const options: HTMLReactParserOptions = {
    replace: (domNode) => {
      if (domNode instanceof Element && domNode.attribs) {
        // ブロック形式のコマンド
        if (domNode.attribs.class && domNode.attribs.class.includes('command-code')) {
          const extractText = (node: DOMNode): string => {
            if (node instanceof Element && node.children) {
              return node.children.map((child) => extractText(child as DOMNode)).join('');
            }
            if ('data' in node && typeof node.data === 'string') {
              return node.data;
            }
            return '';
          };

          const textContent = extractText(domNode);
          return (
            <div className="command-block mb-4">
              <CommandCode>{textContent.trim()}</CommandCode>
            </div>
          );
        }

        // インライン形式のコマンド
        if (domNode.name === 'code' && domNode.attribs.class && domNode.attribs.class.includes('command-inline')) {
          const extractText = (node: DOMNode): string => {
            if (node instanceof Element && node.children) {
              return node.children.map((child) => extractText(child as DOMNode)).join('');
            }
            if ('data' in node && typeof node.data === 'string') {
              return node.data;
            }
            return '';
          };

          const textContent = extractText(domNode);
          return <CommandCode>{textContent.trim()}</CommandCode>;
        }

        // 通常のコードブロック（pre > code）の処理
        if (domNode.name === 'pre') {
          const codeNode = domNode.children.find(
            (child) => child instanceof Element && child.name === 'code'
          ) as Element | undefined;

          if (codeNode) {
            const extractText = (node: DOMNode): string => {
              if (node instanceof Element && node.children) {
                return node.children.map((child) => extractText(child as DOMNode)).join('');
              }
              if ('data' in node && typeof node.data === 'string') {
                return node.data;
              }
              return '';
            };

            const textContent = extractText(codeNode);
            const className = codeNode.attribs?.class || '';

            return <CodeBlock className={className}>{textContent}</CodeBlock>;
          }
        }

        // 画像をクリック可能にする
        if (domNode.name === 'img') {
          const src = domNode.attribs.src || '';
          const alt = domNode.attribs.alt || '';

          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cfImageUrl(src, 1200)}
              alt={alt}
              loading="lazy"
              decoding="async"
              className="cursor-pointer hover:opacity-80 transition-opacity duration-200"
              onClick={() => setModalImage({ src, alt })}
              style={{ maxWidth: '100%', height: 'auto' }}
            />
          );
        }

        // CollapsibleDetail
        if (domNode.name === 'details' && domNode.attribs.class && domNode.attribs.class.includes('collapsible-detail')) {
          // summaryタグを探してtitleを取得
          const summaryNode = domNode.children.find(
            (child) => child instanceof Element && child.name === 'summary'
          ) as Element | undefined;

          let title = '詳細';
          if (summaryNode && summaryNode.children.length > 0) {
            const firstChild = summaryNode.children[0];
            if ('data' in firstChild && typeof firstChild.data === 'string') {
              title = firstChild.data;
            }
          }

          // summary以外の要素をchildrenとして渡す
          const contentNodes = domNode.children.filter(
            (child) => !(child instanceof Element && child.name === 'summary')
          );

          return (
            <CollapsibleDetail title={title}>
              {domToReact(contentNodes as DOMNode[], options)}
            </CollapsibleDetail>
          );
        }
      }
    },
  };

  return (
    <>
      <div className="markdown-content">
        {parse(html, options)}
      </div>

      {/* 画像モーダル */}
      {modalImage && (
        <ImageModal
          src={modalImage.src}
          alt={modalImage.alt}
          onClose={() => setModalImage(null)}
        />
      )}
    </>
  );
}
