import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody, badRequest } from '@/lib/api';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const quote = await prisma.erpSupplierQuote.findUnique({
    where: { id: params.id },
    include: { lines: true },
  });
  if (!quote) return notFound('Supplier quote not found');

  return ok(quote);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpSupplierQuote.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Supplier quote not found');

  const body = await getBody(request);
  const { supplierName, supplierId, quoteNumber, taxAmount, deliveryDays, paymentTerms, status, notes } = body;
  const lines = body.lines as any[];

  if (lines) {
    if (!lines.length) return badRequest('At least one line item required');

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

    await prisma.erpSupplierQuoteLine.deleteMany({ where: { quoteId: params.id } });

    const quote = await prisma.erpSupplierQuote.update({
      where: { id: params.id },
      data: {
        ...(supplierName !== undefined && { supplierName: supplierName as string }),
        ...(supplierId !== undefined && { supplierId: supplierId as string | null }),
        ...(quoteNumber !== undefined && { quoteNumber: quoteNumber as string | null }),
        ...(deliveryDays !== undefined && { deliveryDays: parseInt(deliveryDays as string) || 0 }),
        ...(paymentTerms !== undefined && { paymentTerms: paymentTerms as string | null }),
        ...(status !== undefined && { status: status as string }),
        ...(notes !== undefined && { notes: notes as string | null }),
        subtotal,
        taxAmount: tx,
        total,
        lines: { create: lineData },
      },
      include: { lines: true },
    });

    return ok(quote);
  }

  const quote = await prisma.erpSupplierQuote.update({
    where: { id: params.id },
    data: {
      ...(supplierName !== undefined && { supplierName: supplierName as string }),
      ...(supplierId !== undefined && { supplierId: supplierId as string | null }),
      ...(quoteNumber !== undefined && { quoteNumber: quoteNumber as string | null }),
      ...(deliveryDays !== undefined && { deliveryDays: parseInt(deliveryDays as string) || 0 }),
      ...(paymentTerms !== undefined && { paymentTerms: paymentTerms as string | null }),
      ...(status !== undefined && { status: status as string }),
      ...(notes !== undefined && { notes: notes as string | null }),
      ...(taxAmount !== undefined && { taxAmount: parseFloat(taxAmount as string) }),
    },
  });

  return ok(quote);
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpSupplierQuote.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Supplier quote not found');

  await prisma.erpSupplierQuote.delete({ where: { id: params.id } });
  return ok({ success: true });
}
