import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, created, ok, getBody, parseListParams } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const sp = parseListParams(request.nextUrl.searchParams);
  const entityType = request.nextUrl.searchParams.get('entityType');
  const entityId = request.nextUrl.searchParams.get('entityId');
  const barcodeValue = request.nextUrl.searchParams.get('barcodeValue');
  const sort = sp.sort || 'createdAt';
  const order = sp.order || 'desc';
  const page = sp.page || 1;
  const limit = sp.limit || 50;
  const where: Record<string, unknown> = {};
  if (entityType) where.entityType = entityType;
  if (entityId) where.entityId = entityId;
  if (barcodeValue) where.barcodeValue = barcodeValue;

  const orderBy: Record<string, 'asc' | 'desc'> = {};
  orderBy[sort] = order;

  const [items, total] = await Promise.all([
    prisma.erpBarcode.findMany({
      where,
      orderBy: orderBy as any,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.erpBarcode.count({ where }),
  ]);

  return ok({ items, total, page, limit });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { entityType, entityId, barcodeType, label } = body;
  if (!entityType || !entityId) return badRequest('Entity type and entity ID required');

  let barcodeValue = body.barcodeValue as string | undefined;
  if (!barcodeValue) {
    barcodeValue = `${entityType}-${entityId}`;
  }

  const existing = await prisma.erpBarcode.findUnique({ where: { barcodeValue } });
  if (existing) return badRequest('Barcode value already exists');

  const barcode = await prisma.erpBarcode.create({
    data: {
      entityType: entityType as string,
      entityId: entityId as string,
      barcodeValue,
      barcodeType: (barcodeType as string) || 'CODE128',
      label: label as string | undefined,
    },
  });

  return created(barcode);
}
