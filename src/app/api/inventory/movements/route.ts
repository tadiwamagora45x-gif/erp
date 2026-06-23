import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get('productId');
  const warehouseId = searchParams.get('warehouseId');
  const movementType = searchParams.get('movementType');
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');

  const where: Record<string, unknown> = {};
  if (productId) where.productId = productId;
  if (warehouseId) where.warehouseId = warehouseId;
  if (movementType) where.movementType = movementType;

  const [items, total] = await Promise.all([
    prisma.erpInventoryMovement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.erpInventoryMovement.count({ where }),
  ]);

  const productIds = Array.from(new Set(items.map((m) => m.productId)));
  const products = await prisma.erpProduct.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, code: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const itemsWithProduct = items.map((item) => ({
    ...item,
    productName: productMap.get(item.productId)?.name || 'Unknown',
    productCode: productMap.get(item.productId)?.code || '',
  }));

  return ok({ items: itemsWithProduct, total, page, limit });
}
