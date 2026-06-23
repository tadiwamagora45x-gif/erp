import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, badRequest, ok, getBody } from '@/lib/api';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const approvalRequest = await prisma.approvalRequest.findUnique({
    where: { id: params.id },
  });
  if (!approvalRequest) return notFound('Approval request not found');
  if (approvalRequest.status !== 'Pending') return badRequest('Request is not pending');

  const body = await getBody(request);
  const comments = (body.comments as string) || '';

  const userId = (session.user as any).id;
  const userName = (session.user as any).name || '';

  await prisma.approvalAction.create({
    data: {
      requestId: params.id,
      stepNumber: approvalRequest.currentStep,
      approverId: userId,
      approverName: userName,
      action: 'rejected',
      comments,
    },
  });

  const updated = await prisma.approvalRequest.update({
    where: { id: params.id },
    data: {
      status: 'Rejected',
      rejectedAt: new Date(),
      completedBy: userId,
    },
    include: { actions: { orderBy: { stepNumber: 'asc' } } },
  });

  return ok(updated);
}
