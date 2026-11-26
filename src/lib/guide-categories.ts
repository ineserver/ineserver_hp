// wikiトップ（/guide）のリストの分類。
// このファイルを書き換えるだけで、wikiトップのリストが変わる。
//
// ■ 書き方
// - 分類は、この並びのとおり上から表示する
// - title    ：分類の見出し（名詞）
// - lead     ：見出しの下に出す1行（「〜したい」）
// - articles ：この分類に置く記事。記事ファイルの名前（.md を除いたもの）を、表示したい順に並べる
//              例）content/economy/land-purchase.md → 'land-purchase'
//              1つの記事は、どれか1つの分類にだけ入れる
// - related  ：（無くてもよい）ほかの分類に置いた記事のうち、ここでも案内したいもの。
//              リストの下に「関連：〇〇」と小さく出す
//
// 記事の題名と1行説明は、各記事の設定欄（title・description）から読む。ここには書かない。

export interface GuideCategory {
  title: string;
  lead: string;
  articles: string[];
  related?: string[];
}

export const GUIDE_CATEGORIES: GuideCategory[] = [
  {
    title: '土地・建築',
    lead: '土地を手に入れて、家や建物を建てたい',
    articles: ['land-purchase', 'land-protection', 'block-protection', 'trilogy', 'imageflame'],
    related: ['address'],
  },
  {
    title: 'お金・取引',
    lead: 'お金を稼いで、ものを売り買いしたい',
    articles: ['money', 'market', 'shop', 'marker', 'buycommand'],
    related: ['jobs'],
  },
  {
    title: '育成',
    lead: '職業やスキルを育てて、強くなりたい',
    articles: ['jobs', 'mcmmo', 'tessera', 'absolute'],
    related: ['buycommand'],
  },
  {
    title: '遊び・収集',
    lead: '競馬やバトルで遊んだり、めずらしいものを集めたりしたい',
    articles: ['horse-racing', 'arena', 'additems', 'hide-item', 'achivements'],
  },
  {
    title: '交流・便利',
    lead: 'ほかの人と話したり、毎日のプレイを楽にしたりしたい',
    articles: ['chat', 'mail', 'status', 'sort', 'exp'],
  },
  {
    title: '街づくり・交通',
    lead: 'みんなで街や道路・鉄道をつくりたい',
    articles: ['registration', 'address'],
  },
  {
    title: 'ルール・規約',
    lead: '遊ぶ前に、守ることを知っておきたい',
    articles: ['rule', 'terms_of_service', 'prohibited_items', 'building_restrictions', 'allowed_mods'],
  },
];
