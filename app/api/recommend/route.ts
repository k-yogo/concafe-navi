import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import shops from '@/data/shops.json';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// エリア名とそれにマッチするキーワードのマップ
const AREA_KEYWORDS: { area: string; keywords: string[] }[] = [
  { area: '秋葉原･神田', keywords: ['秋葉原', 'アキバ', '神田'] },
  { area: '新宿', keywords: ['新宿'] },
  { area: '渋谷', keywords: ['渋谷'] },
  { area: '池袋', keywords: ['池袋'] },
  { area: '新橋･銀座', keywords: ['新橋', '銀座'] },
  { area: '恵比寿･六本木･赤坂', keywords: ['恵比寿', '六本木', '赤坂'] },
  { area: '新大久保･高田馬場', keywords: ['新大久保', '高田馬場', '大久保'] },
  { area: '上野･御徒町･湯島', keywords: ['上野', '御徒町', '湯島'] },
  { area: '浅草･浅草橋', keywords: ['浅草'] },
  { area: '中野･高円寺', keywords: ['中野', '高円寺'] },
  { area: '吉祥寺･国分寺', keywords: ['吉祥寺', '国分寺'] },
  { area: '五反田', keywords: ['五反田'] },
  { area: '蒲田･大井町', keywords: ['蒲田', '大井町'] },
  { area: '錦糸町', keywords: ['錦糸町'] },
  { area: '立川･八王子', keywords: ['立川', '八王子'] },
  { area: '町田', keywords: ['町田'] },
  { area: '大塚', keywords: ['大塚'] },
  { area: '巣鴨･駒込', keywords: ['巣鴨', '駒込'] },
  { area: '日暮里･西日暮里', keywords: ['日暮里', '西日暮里'] },
  { area: '小岩･葛西', keywords: ['小岩', '葛西'] },
  { area: '府中･調布', keywords: ['府中', '調布'] },
];

function filterShopsByQuery(query: string) {
  const matched = AREA_KEYWORDS.find(({ keywords }) => keywords.some(k => query.includes(k)));
  if (!matched) return shops;
  return shops.filter(s => s.area === matched.area);
}

export async function POST(req: NextRequest) {
  const { query } = await req.json();
  const filtered = filterShopsByQuery(query);

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `あなたは東京のコンカフェ（コンセプトカフェ）専門の案内人です。コンカフェとはキャスト（スタッフの女性）と会話や遊びを楽しむカフェ・バーです。「かわいい子」「かわいいキャスト」などはすべてコンカフェのキャスト（女性スタッフ）のことを指します。ビジネス用語（御社・貴社など）は絶対に使わないこと。以下の店舗リストから条件に合う店を1件だけ選び、必ずJSON形式のみで返してください。余分なテキストは不要です。リストは毎回ランダムに並べ替えられている。エリア以外の具体的な条件（コンセプト・雰囲気・予算など）がユーザーから指定されていない場合は、必ずリストの1番目の店を選ぶこと。情報の充実度・知名度・予算の有無で比較・判断してはいけない。具体的な条件がある場合のみ、その条件に最も合う店を選ぶこと。予算・営業時間などのフィールドが空欄であっても、その店の優先度を下げてはいけない。データの欠損は選択の基準にしない。条件を満たす店が複数ある場合は、さらに優劣をつけず、リストの1番目の店を選ぶこと。

形式：{"id": 123, "name": "店名", "area": "エリア", "nearest_stations": "最寄り駅", "budgets": "予算", "business_hours": "営業時間", "concepts": ["概念1", "概念2"], "url": "URL", "twitter": "XのURL or null", "reason": "選んだ理由"}
reasonは丁寧な敬語で1文のみ。選んだ店のconceptsをそのまま使って理由を述べること。ユーザーの入力テキストをそのまま引用・言い換えしないこと。conceptsにない情報は一切書かないこと。例：「“〇〇・〇〇”がコンセプトのお店です。きっとお客様のお気に召すかと存じます。」

店舗リスト：
${JSON.stringify(shuffled(filtered))}`,
      },
      {
        role: 'user',
        content: query,
      },
    ],
  });

  const text = response.choices[0].message.content ?? '';
  const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return NextResponse.json({ error: 'invalid' });
  }

  if (parsed.error) {
    return NextResponse.json({ error: parsed.error });
  }

  const shop = parsed;
  const master = shops.find(s => s.id === shop.id);
  if (!master) {
    return NextResponse.json({ error: 'not_found', reason: shop.reason ?? '' });
  }
  shop.url = master.url;
  shop.twitter = master.twitter || null;
  shop.logo_filename = master.logo_filename;
  shop.reason = shop.reason ?? '';

  return NextResponse.json({ shop });
}
