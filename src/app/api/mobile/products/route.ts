import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok } from '@/lib/api';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const updatedSince = searchParams.get('updatedSince');

  const where: any = { isActive: true };
  if (updatedSince) {
    where.updatedAt = { gte: new Date(updatedSince) };
  }

  const products = await prisma.erpProduct.findMany({
    where,
    include: { category: true },
    orderBy: { name: 'asc' },
  });

  const mapped = products.map((p) => ({
    id: p.code,
    sku: p.code,
    name: p.name,
    description: p.description || '',
    price: Number(p.sellingPrice),
    priceExcl: Number(p.costPrice),
    stockQuantity: Number(p.stock),
    unitOfMeasure: p.unit === 'each' ? 'EA' : p.unit.toUpperCase(),
    barcode: p.barcode || '',
    partNumber: p.code,
    category: p.category?.name || 'General',
    shelfLocation: p.location || '',
    binNumber: '',
    aisleNumber: '',
  }));

  return ok(mapped);
}
