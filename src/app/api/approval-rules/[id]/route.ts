import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, badRequest, ok, getBody } from '@/lib/api';

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.approvalRule.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Approval rule not found');

  const body = await getBody(request);
  const { name, module, action, description, isActive, priority, steps, conditions } = body;

  await prisma.approvalStep.deleteMany({ where: { ruleId: params.id } });
  await prisma.approvalCondition.deleteMany({ where: { ruleId: params.id } });

  const rule = await prisma.approvalRule.update({
    where: { id: params.id },
    data: {
      name: name as string,
      module: module as string,
      action: action as string,
      description: description as string | undefined,
      isActive: isActive !== undefined ? (isActive as boolean) : true,
      priority: priority ? (priority as number) : 1,
      steps: steps && Array.isArray(steps) ? {
        create: (steps as any[]).map((s, i) => ({
          stepNumber: s.stepNumber || i + 1,
          approverRole: s.approverRole as string | undefined,
          approverUserId: s.approverUserId as string | undefined,
        })),
      } : undefined,
      conditions: conditions && Array.isArray(conditions) ? {
        create: (conditions as any[]).map((c) => ({
          fieldName: c.fieldName as string,
          operator: c.operator as string,
          value: c.value as string,
        })),
      } : undefined,
    },
    include: {
      steps: { orderBy: { stepNumber: 'asc' } },
      conditions: true,
    },
  });

  return ok(rule);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.approvalRule.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Approval rule not found');

  await prisma.approvalRule.delete({ where: { id: params.id } });

  return ok({ success: true });
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const rule = await prisma.approvalRule.findUnique({
    where: { id: params.id },
    include: {
      steps: { orderBy: { stepNumber: 'asc' } },
      conditions: true,
    },
  });
  if (!rule) return notFound('Approval rule not found');

  return ok(rule);
}
