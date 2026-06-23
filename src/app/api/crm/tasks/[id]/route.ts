import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.erpTask.findUnique({ where: { id: params.id } });
  if (!item) return notFound('Task not found');
  return ok(item);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpTask.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Task not found');

  const body = await getBody(request);
  const { title, description, dueDate, assignedToUserId, status, customerId, leadId, opportunityId } = body;

  const data: Record<string, unknown> = {};
  if (title !== undefined) data.title = title;
  if (description !== undefined) data.description = description;
  if (dueDate !== undefined) data.dueDate = new Date(dueDate as string);
  if (assignedToUserId !== undefined) data.assignedToUserId = assignedToUserId;
  if (status !== undefined) data.status = status;
  if (customerId !== undefined) data.customerId = customerId;
  if (leadId !== undefined) data.leadId = leadId;
  if (opportunityId !== undefined) data.opportunityId = opportunityId;

  const item = await prisma.erpTask.update({
    where: { id: params.id },
    data: data as any,
  });
  return ok(item);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpTask.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Task not found');

  await prisma.erpTask.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
