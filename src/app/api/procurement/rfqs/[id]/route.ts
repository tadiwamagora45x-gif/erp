import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody, badRequest } from '@/lib/api';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const rfq = await prisma.erpRfq.findUnique({
    where: { id: params.id },
    include: {
      lines: true,
      quotes: { include: { lines: true } },
    },
  });
  if (!rfq) return notFound('RFQ not found');

  return ok(rfq);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpRfq.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('RFQ not found');

  const body = await getBody(request);
  const { title, createdBy, deadlineDate, status, notes } = body;
  const lines = body.lines as any[];

  if (lines) {
    if (!lines.length) return badRequest('At least one line item required');

    const lineData = lines.map((l: any) => ({
      productId: l.productId || null,
      productName: l.productName as string,
      description: l.description as string | undefined,
      quantity: parseFloat(l.quantity),
      unit: (l.unit as string) || 'each',
    }));

    await prisma.erpRfqLine.deleteMany({ where: { rfqId: params.id } });

    const rfq = await prisma.erpRfq.update({
      where: { id: params.id },
      data: {
        ...(title !== undefined && { title: title as string }),
        ...(createdBy !== undefined && { createdBy: createdBy as string }),
        ...(deadlineDate !== undefined && { deadlineDate: deadlineDate ? new Date(deadlineDate as string) : null }),
        ...(status !== undefined && { status: status as string }),
        ...(notes !== undefined && { notes: notes as string | null }),
        lines: { create: lineData },
      },
      include: { lines: true },
    });

    return ok(rfq);
  }

  const rfq = await prisma.erpRfq.update({
    where: { id: params.id },
    data: {
      ...(title !== undefined && { title: title as string }),
      ...(createdBy !== undefined && { createdBy: createdBy as string }),
      ...(deadlineDate !== undefined && { deadlineDate: deadlineDate ? new Date(deadlineDate as string) : null }),
      ...(status !== undefined && { status: status as string }),
      ...(notes !== undefined && { notes: notes as string | null }),
    },
  });

  return ok(rfq);
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpRfq.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('RFQ not found');

  await prisma.erpRfq.delete({ where: { id: params.id } });
  return ok({ success: true });
}
