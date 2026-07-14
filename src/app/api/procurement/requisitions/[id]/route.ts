import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody, badRequest } from '@/lib/api';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const requisition = await prisma.erpPurchaseRequisition.findUnique({
    where: { id: params.id },
    include: { lines: true },
  });
  if (!requisition) return notFound('Purchase requisition not found');

  return ok(requisition);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpPurchaseRequisition.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Purchase requisition not found');

  const body = await getBody(request);
  const { status, requestedBy, requestorName, department, requiredDate, notes } = body;
  const lines = body.lines as any[];

  if (lines) {
    if (!lines.length) return badRequest('At least one line item required');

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

    await prisma.erpRequisitionLine.deleteMany({ where: { prId: params.id } });

    const requisition = await prisma.erpPurchaseRequisition.update({
      where: { id: params.id },
      data: {
        ...(status !== undefined && { status: status as string }),
        ...(requestedBy !== undefined && { requestedBy: requestedBy as string }),
        ...(requestorName !== undefined && { requestorName: requestorName as string }),
        ...(department !== undefined && { department: department as string | null }),
        ...(requiredDate !== undefined && { requiredDate: requiredDate ? new Date(requiredDate as string) : null }),
        ...(notes !== undefined && { notes: notes as string | null }),
        totalAmount,
        lines: { create: lineData },
      },
      include: { lines: true },
    });

    return ok(requisition);
  }

  const requisition = await prisma.erpPurchaseRequisition.update({
    where: { id: params.id },
    data: {
      ...(status !== undefined && { status: status as string }),
      ...(requestedBy !== undefined && { requestedBy: requestedBy as string }),
      ...(requestorName !== undefined && { requestorName: requestorName as string }),
      ...(department !== undefined && { department: department as string | null }),
      ...(requiredDate !== undefined && { requiredDate: requiredDate ? new Date(requiredDate as string) : null }),
      ...(notes !== undefined && { notes: notes as string | null }),
    },
  });

  return ok(requisition);
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpPurchaseRequisition.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Purchase requisition not found');

  await prisma.erpPurchaseRequisition.delete({ where: { id: params.id } });
  return ok({ success: true });
}
