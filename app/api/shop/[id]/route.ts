import { NextRequest, NextResponse } from 'next/server';
import shops from '@/data/shops.json';

export async function GET(_req: NextRequest, ctx: RouteContext<'/api/shop/[id]'>) {
  const { id } = await ctx.params;
  const shop = shops.find(s => s.id === Number(id));
  if (!shop) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  return NextResponse.json({ shop });
}
