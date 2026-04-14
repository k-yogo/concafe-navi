import type { Metadata } from 'next';
import shops from '@/data/shops.json';
import HomeClient from './HomeClient';

type Props = {
  searchParams: Promise<{ shop?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { shop: shopId } = await searchParams;
  if (!shopId) return {};

  const shop = shops.find(s => s.id === Number(shopId));
  if (!shop) return {};

  const description = [shop.area, shop.nearest_stations?.split('\n')[0], shop.concepts?.join('・')].filter(Boolean).join(' / ');

  const ogImage = shop.logo_filename ? `https://img.con-cafe.jp/upload/${shop.logo_filename}` : undefined;

  return {
    title: `${shop.name} - 東京コンカフェナビ`,
    description,
    openGraph: {
      title: `${shop.name} - 東京コンカフェナビ`,
      description,
      ...(ogImage && { images: [{ url: ogImage }] }),
    },
    twitter: {
      card: 'summary',
      title: `${shop.name} - 東京コンカフェナビ`,
      description,
      ...(ogImage && { images: [ogImage] }),
    },
  };
}

export default function Page() {
  return <HomeClient />;
}
