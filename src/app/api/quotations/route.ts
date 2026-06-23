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
      { quotationNumber: { contains: search } },
      { customerName: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const items = await prisma.erpQuotation.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      lines: true,
    },
  });

  return ok(items);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { customerId, customerName, quotationDate, validUntil, status, subtotal, taxAmount, discount, total, currency, notes, lines } = body;

  if (!customerName) return badRequest('Customer name is required');

  const quotationNumber = await getNextSequence(prisma, 'erpQuotation', 'quotationNumber', 'QT');

  const item = await prisma.erpQuotation.create({
    data: {
      companyId: '',
      quotationNumber,
      customerId: customerId as string,
      customerName: customerName as string,
      leadId: (body as any).leadId as string,
      opportunityId: (body as any).opportunityId as string,
      quotationDate: (quotationDate as string) || new Date().toISOString().split('T')[0],
      validUntil: validUntil as string,
      status: (status as string) || 'Draft',
      subtotal: parseFloat((subtotal as string) || '0'),
      taxAmount: parseFloat((taxAmount as string) || '0'),
      discount: parseFloat((discount as string) || '0'),
      total: parseFloat((total as string) || '0'),
      currency: (currency as string) || 'USD',
      notes: notes as string,
      createdBy: (session.user as any).id,
      lines: lines
        ? {
            create: (lines as any[]).map((line: any) => ({
              productId: line.productId || '',
              productName: line.productName || '',
              description: line.description,
              quantity: parseFloat(line.quantity || '0'),
              unitPrice: parseFloat(line.unitPrice || '0'),
              total: parseFloat(line.total || '0'),
            })),
          }
        : undefined,
    },
    include: { lines: true },
  });

  return created(item);
}
