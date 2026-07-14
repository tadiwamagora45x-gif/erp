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
      { rfqNumber: { contains: search } },
      { title: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const orderBy: Record<string, 'asc' | 'desc'> = {};
  orderBy[sort] = order;

  const [items, total] = await Promise.all([
    prisma.erpRfq.findMany({
      where,
      orderBy: orderBy as any,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        lines: true,
        quotes: { select: { id: true } },
      },
    }),
    prisma.erpRfq.count({ where }),
  ]);

  return ok({ items, total, page, limit });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { title, createdBy, deadlineDate, notes } = body;
  const lines = body.lines as any[];
  if (!title || !createdBy || !lines?.length) return badRequest('Title, created by and line items required');

  const rfqNumber = await getNextSequence(prisma, 'erpRfq', 'rfqNumber', 'RFQ');
  const lineData = lines.map((l: any) => ({
    productId: l.productId || null,
    productName: l.productName as string,
    description: l.description as string | undefined,
    quantity: parseFloat(l.quantity),
    unit: (l.unit as string) || 'each',
  }));

  const rfq = await prisma.erpRfq.create({
    data: {
      rfqNumber,
      title: title as string,
      createdBy: createdBy as string,
      deadlineDate: deadlineDate ? new Date(deadlineDate as string) : null,
      notes: notes as string | undefined,
      lines: { create: lineData },
    },
    include: { lines: true },
  });

  return created(rfq);
}
