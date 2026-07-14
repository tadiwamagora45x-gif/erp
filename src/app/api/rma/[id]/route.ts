import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody, badRequest } from '@/lib/api';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const rma = await prisma.erpRma.findUnique({
    where: { id: params.id },
    include: { lines: true },
  });
  if (!rma) return notFound('RMA not found');

  return ok(rma);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpRma.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('RMA not found');

  const body = await getBody(request);
  const { status, inspectionNotes, inspectedBy, resolution, creditNoteAmount, customerName, returnReason, salesOrderId } = body;
  const lines = body.lines as any[];

  if (lines) {
    if (!lines.length) return badRequest('At least one line item required');

    const lineData = lines.map((l: any) => ({
      productId: l.productId || null,
      productName: l.productName as string,
      quantity: parseFloat(l.quantity),
      unitPrice: parseFloat(l.unitPrice || '0'),
      reason: l.reason as string | undefined,
      condition: (l.condition as string) || 'Used',
    }));

    await prisma.erpRmaLine.deleteMany({ where: { rmaId: params.id } });

    const rma = await prisma.erpRma.update({
      where: { id: params.id },
      data: {
        ...(status !== undefined && { status: status as string }),
        ...(inspectionNotes !== undefined && { inspectionNotes: inspectionNotes as string | null }),
        ...(inspectedBy !== undefined && { inspectedBy: inspectedBy as string | null }),
        ...(resolution !== undefined && { resolution: resolution as string | null }),
        ...(creditNoteAmount !== undefined && { creditNoteAmount: parseFloat(creditNoteAmount as string) || 0 }),
        ...(customerName !== undefined && { customerName: customerName as string }),
        ...(returnReason !== undefined && { returnReason: returnReason as string }),
        ...(salesOrderId !== undefined && { salesOrderId: salesOrderId as string | null }),
        ...(inspectedBy !== undefined && { inspectedAt: new Date() }),
        lines: { create: lineData },
      },
      include: { lines: true },
    });

    return ok(rma);
  }

  const rma = await prisma.erpRma.update({
    where: { id: params.id },
    data: {
      ...(status !== undefined && { status: status as string }),
      ...(inspectionNotes !== undefined && { inspectionNotes: inspectionNotes as string | null }),
      ...(inspectedBy !== undefined && {
        inspectedBy: inspectedBy as string | null,
        inspectedAt: new Date(),
      }),
      ...(resolution !== undefined && { resolution: resolution as string | null }),
      ...(creditNoteAmount !== undefined && { creditNoteAmount: parseFloat(creditNoteAmount as string) || 0 }),
      ...(customerName !== undefined && { customerName: customerName as string }),
      ...(returnReason !== undefined && { returnReason: returnReason as string }),
      ...(salesOrderId !== undefined && { salesOrderId: salesOrderId as string | null }),
    },
  });

  return ok(rma);
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpRma.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('RMA not found');

  await prisma.erpRma.delete({ where: { id: params.id } });
  return ok({ success: true });
}
