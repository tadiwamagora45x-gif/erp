import { prisma } from '@/lib/prisma';

export async function evaluateApproval(module: string, action: string, data: Record<string, any>): Promise<any[]> {
  const rules = await prisma.approvalRule.findMany({
    where: { module, action, isActive: true },
    include: { conditions: true, steps: { orderBy: { stepNumber: 'asc' } } },
    orderBy: { priority: 'asc' },
  });

  const matched: any[] = [];
  for (const rule of rules) {
    if (rule.conditions.length === 0 || evaluateConditions(rule.conditions, data)) {
      matched.push(rule);
    }
  }
  return matched;
}

function evaluateConditions(conditions: any[], data: Record<string, any>): boolean {
  return conditions.every((c: any) => {
    const fieldValue = Number(data[c.fieldName]) || 0;
    const compareValue = Number(c.value) || 0;
    switch (c.operator) {
      case 'greater_than': return fieldValue > compareValue;
      case 'less_than': return fieldValue < compareValue;
      case 'equals': return String(data[c.fieldName]) === c.value;
      case 'not_equals': return String(data[c.fieldName]) !== c.value;
      case 'contains': return String(data[c.fieldName] || '').includes(c.value);
      default: return false;
    }
  });
}

async function getNextRequestNumber(): Promise<string> {
  const last = await prisma.approvalRequest.findFirst({ orderBy: { createdAt: 'desc' }, select: { requestNumber: true } });
  let num = 1;
  if (last?.requestNumber) {
    const match = last.requestNumber.match(/APR-(\d+)/);
    if (match) num = parseInt(match[1]) + 1;
  }
  return `APR-${String(num).padStart(4, '0')}`;
}

export async function createApprovalRequest(
  module: string, action: string, recordId: string, title: string,
  requestedBy: string, requestorName: string, payload: any = {}
): Promise<any | null> {
  const rules = await evaluateApproval(module, action, payload);
  if (rules.length === 0) return null;

  const rule = rules[0];
  const totalSteps = rule.steps.length;
  if (totalSteps === 0) return null;

  const requestNumber = await getNextRequestNumber();

  const request = await prisma.approvalRequest.create({
    data: {
      requestNumber,
      module, action, recordId, title,
      payload,
      status: 'Pending',
      requestedBy, requestorName,
      currentStep: 1,
      totalSteps,
    },
  });

  await prisma.erpAuditLog.create({
    data: {
      userId: requestedBy, userName: requestorName,
      module: 'approval', action: 'created',
      recordId: request.id, comments: `Approval request created: ${title}`,
    },
  });

  return request;
}

export async function approveRequest(requestId: string, approverId: string, approverName: string, comments?: string): Promise<any> {
  const request = await prisma.approvalRequest.findUnique({ where: { id: requestId } });
  if (!request || request.status !== 'Pending') throw new Error('Invalid request');

  await prisma.approvalAction.create({
    data: {
      requestId, stepNumber: request.currentStep,
      approverId, approverName,
      action: 'Approved', comments,
    },
  });

  const nextStep = request.currentStep + 1;
  if (nextStep > request.totalSteps) {
    await prisma.approvalRequest.update({
      where: { id: requestId },
      data: { status: 'Approved', approvedAt: new Date(), completedBy: approverId },
    });
  } else {
    await prisma.approvalRequest.update({
      where: { id: requestId },
      data: { currentStep: nextStep },
    });
  }

  await prisma.erpAuditLog.create({
    data: {
      userId: approverId, userName: approverName,
      module: 'approval', action: 'approved',
      recordId: requestId, comments: comments || 'Step approved',
    },
  });

  return prisma.approvalRequest.findUnique({ where: { id: requestId }, include: { actions: { orderBy: { actionDate: 'asc' } } } });
}

export async function rejectRequest(requestId: string, approverId: string, approverName: string, comments?: string): Promise<any> {
  const request = await prisma.approvalRequest.findUnique({ where: { id: requestId } });
  if (!request || request.status !== 'Pending') throw new Error('Invalid request');

  await prisma.approvalAction.create({
    data: {
      requestId, stepNumber: request.currentStep,
      approverId, approverName,
      action: 'Rejected', comments,
    },
  });

  await prisma.approvalRequest.update({
    where: { id: requestId },
    data: { status: 'Rejected', rejectedAt: new Date(), completedBy: approverId },
  });

  await prisma.erpAuditLog.create({
    data: {
      userId: approverId, userName: approverName,
      module: 'approval', action: 'rejected',
      recordId: requestId, comments: comments || 'Request rejected',
    },
  });

  return prisma.approvalRequest.findUnique({ where: { id: requestId }, include: { actions: { orderBy: { actionDate: 'asc' } } } });
}

export async function returnRequest(requestId: string, approverId: string, approverName: string, comments?: string): Promise<any> {
  const request = await prisma.approvalRequest.findUnique({ where: { id: requestId } });
  if (!request || request.status !== 'Pending' || request.currentStep <= 1) throw new Error('Cannot return from first step');

  await prisma.approvalAction.create({
    data: {
      requestId, stepNumber: request.currentStep,
      approverId, approverName,
      action: 'Returned', comments,
    },
  });

  await prisma.approvalRequest.update({
    where: { id: requestId },
    data: { currentStep: request.currentStep - 1 },
  });

  return prisma.approvalRequest.findUnique({ where: { id: requestId }, include: { actions: { orderBy: { actionDate: 'asc' } } } });
}

export async function cancelRequest(requestId: string, userId: string): Promise<any> {
  const request = await prisma.approvalRequest.findUnique({ where: { id: requestId } });
  if (!request || request.status !== 'Pending') throw new Error('Can only cancel pending requests');
  if (request.requestedBy !== userId) throw new Error('Only the requestor can cancel');

  await prisma.approvalRequest.update({
    where: { id: requestId },
    data: { status: 'Cancelled' },
  });

  return prisma.approvalRequest.findUnique({ where: { id: requestId } });
}

export async function getApprovalDashboard(userId: string, userRole: string) {
  const isAdmin = userRole === 'admin';
  const where: any = isAdmin ? {} : { OR: [{ requestedBy: userId }] };

  const [pending, approved, rejected, requests] = await Promise.all([
    prisma.approvalRequest.count({ where: { ...where, status: 'Pending' } }),
    prisma.approvalRequest.count({ where: { ...where, status: 'Approved' } }),
    prisma.approvalRequest.count({ where: { ...where, status: 'Rejected' } }),
    prisma.approvalRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { actions: { orderBy: { actionDate: 'asc' } } } }),
  ]);

  return { pending, approved, rejected, requests };
}
