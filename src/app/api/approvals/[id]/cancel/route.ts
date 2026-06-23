import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, badRequest, ok } from '@/lib/api';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const approvalRequest = await prisma.approvalRequest.findUnique({
    where: { id: params.id },
  });
  if (!approvalRequest) return notFound('Approval request not found');
  if (approvalRequest.status !== 'Pending') return badRequest('Request is not pending');

  const updated = await prisma.approvalRequest.update({
    where: { id: params.id },
    data: { status: 'Cancelled', completedBy: (session.user as any).id },
    include: { actions: { orderBy: { stepNumber: 'asc' } } },
  });

  return ok(updated);
}
