import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, created, ok, getBody, parseListParams } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const sp = parseListParams(request.nextUrl.searchParams);
  const search = sp.search;
  const status = sp.status;
  const rfqId = request.nextUrl.searchParams.get('rfqId');
  const sort = sp.sort || 'createdAt';
  const order = sp.order || 'desc';
  const page = sp.page || 1;
  const limit = sp.limit || 50;
  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { quoteNumber: { contains: search } },
      { supplierName: { contains: search } },
    ];
  }
  if (status) where.status = status;
  if (rfqId) where.rfqId = rfqId;

  const orderBy: Record<string, 'asc' | 'desc'> = {};
  orderBy[sort] = order;

  const [items, total] = await Promise.all([
    prisma.erpSupplierQuote.findMany({
      where,
      orderBy: orderBy as any,
      skip: (page - 1) * limit,
      take: limit,
      include: { lines: true },
    }),
    prisma.erpSupplierQuote.count({ where }),
  ]);

  return ok({ items, total, page, limit });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { rfqId, supplierId, supplierName, quoteNumber, taxAmount, deliveryDays, paymentTerms, notes } = body;
  const lines = body.lines as any[];
  if (!rfqId || !supplierName || !lines?.length) return badRequest('RFQ, supplier name and line items required');

  let subtotal = 0;
  const lineData = lines.map((l: any) => {
    const total = parseFloat(l.quantity) * parseFloat(l.unitPrice);
    subtotal += total;
    return {
      productId: l.productId || null,
      productName: l.productName as string,
      quantity: parseFloat(l.quantity),
      unitPrice: parseFloat(l.unitPrice),
      total,
    };
  });

  const tx = parseFloat((taxAmount as string) || '0');
  const total = subtotal + tx;

  const quote = await prisma.erpSupplierQuote.create({
    data: {
      rfqId: rfqId as string,
      supplierId: supplierId as string | undefined,
      supplierName: supplierName as string,
      quoteNumber: quoteNumber as string | undefined,
      subtotal,
      taxAmount: tx,
      total,
      deliveryDays: parseInt((deliveryDays as string) || '0'),
      paymentTerms: paymentTerms as string | undefined,
      notes: notes as string | undefined,
      lines: { create: lineData },
    },
    include: { lines: true },
  });

  return created(quote);
}
