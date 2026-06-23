import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.erpOpportunity.findUnique({ where: { id: params.id } });
  if (!item) return notFound('Opportunity not found');
  return ok(item);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpOpportunity.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Opportunity not found');

  const body = await getBody(request);
  const { title, customerId, leadId, assignedToUserId, estimatedValue, probability, expectedCloseDate, stage, notes, lostReason } = body;

  const data: Record<string, unknown> = {};
  if (title !== undefined) data.title = title;
  if (customerId !== undefined) data.customerId = customerId;
  if (leadId !== undefined) data.leadId = leadId;
  if (assignedToUserId !== undefined) data.assignedToUserId = assignedToUserId;
  if (estimatedValue !== undefined) data.estimatedValue = parseFloat(estimatedValue as string);
  if (probability !== undefined) data.probability = parseInt(probability as string);
  if (expectedCloseDate !== undefined) data.expectedCloseDate = expectedCloseDate ? new Date(expectedCloseDate as string) : null;
  if (stage !== undefined) data.stage = stage;
  if (notes !== undefined) data.notes = notes;

  const newStage = (stage as string) || existing.stage;
  if (newStage === 'Won' && existing.stage !== 'Won') {
    data.wonAt = new Date();
  }
  if (newStage === 'Lost' && existing.stage !== 'Lost') {
    data.lostAt = new Date();
    if (lostReason !== undefined) data.lostReason = lostReason;
  }

  const item = await prisma.erpOpportunity.update({
    where: { id: params.id },
    data: data as any,
  });
  return ok(item);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpOpportunity.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Opportunity not found');

  await prisma.erpOpportunity.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
