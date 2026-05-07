import { writeFileSync, mkdirSync } from 'fs';

type RawShop = {
  id: number;
  name: string;
  logo_filename: string;
  area: {
    name: string;
    slug: string;
    region: { slug: string };
    prefecture: { slug: string };
  };
  nearest_stations: string;
  budgets: string;
  business_hours: string | null;
  twitter: string;
  concepts: { concept: { name: string } }[];
};

const SHOP_BASE_URL = process.env.SHOP_BASE_URL;

if (!SHOP_BASE_URL) {
  throw new Error('SHOP_BASE_URL must be set in .env.local');
}

const API_BASE = `${SHOP_BASE_URL}/api/shop`;
const PARAMS = 'area=&keyword=&genre=4&concept=&costume=&distance=&displayed=1&request=1&front_displayed=1&region=area02&prefecture=pre08&sort=priority&order=desc';

async function fetchAllShops() {
  let page = 1;
  let allShops: RawShop[] = [];

  while (true) {
    const url = `${API_BASE}?${PARAMS}&page=${page}`;
    console.log(`Fetching page ${page}...`);

    const res = await fetch(url);
    const data = await res.json();

    if (!data.shops || data.shops.length === 0) break;

    allShops = allShops.concat(data.shops);
    page++;
  }

  const simplified = allShops.map(shop => {
    return {
      id: shop.id,
      name: shop.name,
      logo_filename: shop.logo_filename,
      area: shop.area.name,
      nearest_stations: shop.nearest_stations,
      budgets: shop.budgets,
      business_hours: shop.business_hours,
      twitter: shop.twitter,
      url: `${SHOP_BASE_URL}/list/${shop.area.region.slug}/${shop.area.prefecture.slug}/${shop.area.slug}/${shop.id}`,
      concepts: shop.concepts.map(c => c.concept.name),
    };
  });

  mkdirSync('data', { recursive: true });
  writeFileSync('data/shops.json', JSON.stringify(simplified, null, 2));
  console.log(`Total: ${simplified.length} shops → data/shops.json に保存しました！`);
}

fetchAllShops();
