import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, badRequest } from '@/lib/api';
import { cancelRequest } from '@/lib/approval/engine';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const request = await prisma.approvalRequest.findUnique({
    where: { id: params.id },
    include: { actions: { orderBy: { actionDate: 'asc' } } },
  });
  if (!request) return notFound('Approval request not found');
  return ok(request);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.approvalRequest.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Approval request not found');
  if (existing.status !== 'Pending') return badRequest('Can only cancel pending requests');
  if (existing.requestedBy !== (session.user as any).id) return badRequest('Only the requestor can cancel');

  const result = await cancelRequest(params.id, (session.user as any).id);
  return ok(result);
}
