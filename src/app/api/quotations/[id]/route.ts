import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.erpQuotation.findUnique({
    where: { id: params.id },
    include: {
      lines: true,
      versions: { orderBy: { versionNumber: 'desc' } },
    },
  });
  if (!item) return notFound('Quotation not found');
  return ok(item);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpQuotation.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Quotation not found');

  const body = await getBody(request);
  const { customerId, customerName, quotationDate, validUntil, status, subtotal, taxAmount, discount, total, currency, notes, lines } = body;

  const data: Record<string, unknown> = {};
  if (customerId !== undefined) data.customerId = customerId as string;
  if (customerName !== undefined) data.customerName = customerName as string;
  if (quotationDate !== undefined) data.quotationDate = quotationDate as string;
  if (validUntil !== undefined) data.validUntil = validUntil;
  if (status !== undefined) data.status = status as string;
  if (subtotal !== undefined) data.subtotal = parseFloat(subtotal as string);
  if (taxAmount !== undefined) data.taxAmount = parseFloat(taxAmount as string);
  if (discount !== undefined) data.discount = parseFloat(discount as string);
  if (total !== undefined) data.total = parseFloat(total as string);
  if (currency !== undefined) data.currency = currency as string;
  if (notes !== undefined) data.notes = notes;

  if (lines) {
    await prisma.erpQuotationLine.deleteMany({ where: { quotationId: params.id } });
    await prisma.erpQuotationLine.createMany({
      data: (lines as any[]).map((line: any) => ({
        quotationId: params.id,
        productId: line.productId || '',
        productName: line.productName || '',
        description: line.description,
        quantity: parseFloat(line.quantity || '0'),
        unitPrice: parseFloat(line.unitPrice || '0'),
        total: parseFloat(line.total || '0'),
      })),
    });
  }

  const item = await prisma.erpQuotation.update({
    where: { id: params.id },
    data: data as any,
    include: { lines: true },
  });
  return ok(item);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpQuotation.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Quotation not found');

  await prisma.erpQuotation.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
