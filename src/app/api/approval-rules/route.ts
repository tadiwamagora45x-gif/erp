import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, ok, created, getBody } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const items = await prisma.approvalRule.findMany({
    orderBy: { priority: 'asc' },
    include: {
      steps: { orderBy: { stepNumber: 'asc' } },
      conditions: true,
    },
  });

  return ok(items);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { name, module, action, description, isActive, priority, steps, conditions } = body;

  if (!name || !module || !action) return badRequest('Name, module, and action are required');

  const rule = await prisma.approvalRule.create({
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

  return created(rule);
}
