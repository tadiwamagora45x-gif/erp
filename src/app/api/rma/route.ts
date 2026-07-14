import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, created, ok, getBody, getNextSequence, parseListParams } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const sp = parseListParams(request.nextUrl.searchParams);
  const search = sp.search;
  const status = sp.status;
  const sort = sp.sort || 'createdAt';
  const order = sp.order || 'desc';
  const page = sp.page || 1;
  const limit = sp.limit || 50;
  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { rmaNumber: { contains: search } },
      { customerName: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const orderBy: Record<string, 'asc' | 'desc'> = {};
  orderBy[sort] = order;

  const [items, total] = await Promise.all([
    prisma.erpRma.findMany({
      where,
      orderBy: orderBy as any,
      skip: (page - 1) * limit,
      take: limit,
      include: { lines: true },
    }),
    prisma.erpRma.count({ where }),
  ]);

  return ok({ items, total, page, limit });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { salesOrderId, customerId, customerName, returnReason } = body;
  const lines = body.lines as any[];
  if (!customerName || !returnReason || !lines?.length) return badRequest('Customer, return reason and line items required');

  const rmaNumber = await getNextSequence(prisma, 'erpRma', 'rmaNumber', 'RMA');
  const lineData = lines.map((l: any) => ({
    productId: l.productId || null,
    productName: l.productName as string,
    quantity: parseFloat(l.quantity),
    unitPrice: parseFloat(l.unitPrice || '0'),
    reason: l.reason as string | undefined,
    condition: (l.condition as string) || 'Used',
  }));

  const rma = await prisma.erpRma.create({
    data: {
      rmaNumber,
      salesOrderId: salesOrderId as string | undefined,
      customerId: customerId as string | undefined,
      customerName: customerName as string,
      returnReason: returnReason as string,
      lines: { create: lineData },
    },
    include: { lines: true },
  });

  return created(rma);
}
