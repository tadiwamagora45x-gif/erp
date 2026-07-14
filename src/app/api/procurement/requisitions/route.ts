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
      { prNumber: { contains: search } },
      { requestorName: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const orderBy: Record<string, 'asc' | 'desc'> = {};
  orderBy[sort] = order;

  const [items, total] = await Promise.all([
    prisma.erpPurchaseRequisition.findMany({
      where,
      orderBy: orderBy as any,
      skip: (page - 1) * limit,
      take: limit,
      include: { lines: true },
    }),
    prisma.erpPurchaseRequisition.count({ where }),
  ]);

  return ok({ items, total, page, limit });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { requestedBy, requestorName, department, requiredDate, notes } = body;
  const lines = body.lines as any[];
  if (!requestedBy || !requestorName || !lines?.length) return badRequest('Requested by, requestor name and line items required');

  const prNumber = await getNextSequence(prisma, 'erpPurchaseRequisition', 'prNumber', 'PR');
  let totalAmount = 0;
  const lineData = lines.map((l: any) => {
    const total = parseFloat(l.quantity) * parseFloat(l.estimatedUnitPrice || '0');
    totalAmount += total;
    return {
      productId: l.productId || null,
      productName: l.productName as string,
      description: l.description as string | undefined,
      quantity: parseFloat(l.quantity),
      unit: (l.unit as string) || 'each',
      estimatedUnitPrice: parseFloat(l.estimatedUnitPrice || '0'),
      total,
    };
  });

  const requisition = await prisma.erpPurchaseRequisition.create({
    data: {
      prNumber,
      requestedBy: requestedBy as string,
      requestorName: requestorName as string,
      department: department as string | undefined,
      requiredDate: requiredDate ? new Date(requiredDate as string) : null,
      notes: notes as string | undefined,
      totalAmount,
      lines: { create: lineData },
    },
    include: { lines: true },
  });

  return created(requisition);
}
