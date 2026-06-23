import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, ok, created, getBody, getNextSequence } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status');

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { assetNumber: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const items = await prisma.erpAsset.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  return ok(items);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { name, categoryId, purchaseDate, purchaseCost, salvageValue, usefulLife, depreciationMethod, location, notes } = body;

  if (!name) return badRequest('Asset name is required');

  const assetNumber = await getNextSequence(prisma, 'erpAsset', 'assetNumber', 'AST');

  const purchaseCostNum = parseFloat((purchaseCost as string) || '0');
  const salvageNum = parseFloat((salvageValue as string) || '0');

  const item = await prisma.erpAsset.create({
    data: {
      companyId: '',
      assetNumber,
      name: name as string,
      categoryId: categoryId as string,
      purchaseDate: purchaseDate ? new Date(purchaseDate as string) : undefined,
      purchaseCost: purchaseCostNum,
      salvageValue: salvageNum,
      usefulLife: parseInt((usefulLife as string) || '5'),
      depreciationMethod: (depreciationMethod as string) || 'Straight Line',
      currentValue: purchaseCostNum,
      accumulatedDep: 0,
      location: location as string,
      status: 'Active',
      notes: notes as string,
    },
  });

  return created(item);
}
