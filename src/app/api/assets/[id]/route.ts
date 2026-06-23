import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.erpAsset.findUnique({
    where: { id: params.id },
  });
  if (!item) return notFound('Asset not found');
  return ok(item);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpAsset.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Asset not found');

  const body = await getBody(request);
  const { name, categoryId, purchaseDate, purchaseCost, salvageValue, usefulLife, depreciationMethod, currentValue, accumulatedDep, location, status, notes } = body;

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name as string;
  if (categoryId !== undefined) data.categoryId = categoryId;
  if (purchaseDate !== undefined) data.purchaseDate = purchaseDate ? new Date(purchaseDate as string) : null;
  if (purchaseCost !== undefined) data.purchaseCost = parseFloat(purchaseCost as string);
  if (salvageValue !== undefined) data.salvageValue = parseFloat(salvageValue as string);
  if (usefulLife !== undefined) data.usefulLife = parseInt(usefulLife as string);
  if (depreciationMethod !== undefined) data.depreciationMethod = depreciationMethod as string;
  if (currentValue !== undefined) data.currentValue = parseFloat(currentValue as string);
  if (accumulatedDep !== undefined) data.accumulatedDep = parseFloat(accumulatedDep as string);
  if (location !== undefined) data.location = location;
  if (status !== undefined) data.status = status as string;
  if (notes !== undefined) data.notes = notes;

  const item = await prisma.erpAsset.update({
    where: { id: params.id },
    data: data as any,
  });
  return ok(item);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpAsset.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Asset not found');

  await prisma.erpAsset.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
