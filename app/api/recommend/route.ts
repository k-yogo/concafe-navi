import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import shops from '@/data/shops.json';
import { pickOne, shuffled } from '@/lib/random';
import { buildReason } from './reasons';

type Shop = (typeof shops)[number];

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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

function toResponse(shop: Shop) {
  return NextResponse.json({
    shop: {
      ...shop,
      twitter: shop.twitter || null,
      reason: buildReason(shop.concepts),
    },
  });
}

async function pickShopWithAI(query: string, candidates: Shop[]): Promise<number | null> {
  const list = shuffled(candidates).map(s => ({
    id: s.id,
    name: s.name,
    area: s.area,
    nearest_stations: s.nearest_stations,
    budgets: s.budgets,
    business_hours: s.business_hours,
    concepts: s.concepts,
  }));

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `あなたは東京のコンカフェ（コンセプトカフェ）専門の案内人です。コンカフェとはキャスト（スタッフの女性）と会話や遊びを楽しむカフェ・バーです。「かわいい子」「かわいいキャスト」などはすべてコンカフェのキャスト（女性スタッフ）のことを指します。以下の店舗リストから条件に合う店を1件だけ選び、必ずJSON形式のみで返してください。余分なテキストは不要です。リストは毎回ランダムに並べ替えられている。エリア以外の具体的な条件（コンセプト・雰囲気・予算など）がユーザーから指定されていない場合は、必ずリストの1番目の店を選ぶこと。情報の充実度・知名度・予算の有無で比較・判断してはいけない。具体的な条件がある場合のみ、その条件に最も合う店を選ぶこと。予算・営業時間などのフィールドが空欄であっても、その店の優先度を下げてはいけない。データの欠損は選択の基準にしない。条件を満たす店が複数ある場合は、さらに優劣をつけず、リストの1番目の店を選ぶこと。

形式：{"id": 123}

店舗リスト：
${JSON.stringify(list)}`,
      },
      {
        role: 'user',
        content: query,
      },
    ],
  });

  const text = response.choices[0].message.content ?? '';
  const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();

  try {
    const parsed = JSON.parse(jsonText);
    return typeof parsed.id === 'number' ? parsed.id : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const query = typeof body.query === 'string' ? body.query.trim() : '';

  if (!query) {
    return toResponse(pickOne(shops));
  }

  const id = await pickShopWithAI(query, filterShopsByQuery(query));
  if (id === null) {
    return NextResponse.json({ error: 'invalid' });
  }

  const shop = shops.find(s => s.id === id);
  if (!shop) {
    return NextResponse.json({ error: 'not_found' });
  }

  return toResponse(shop);
}
