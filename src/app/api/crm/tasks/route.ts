import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, ok, created, getBody } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const assignedToUserId = searchParams.get('assignedToUserId');
  const customerId = searchParams.get('customerId');
  const dueBefore = searchParams.get('dueBefore');

  const where: any = {};
  if (status) where.status = status;
  if (assignedToUserId) where.assignedToUserId = assignedToUserId;
  if (customerId) where.customerId = customerId;
  if (dueBefore) {
    where.dueDate = { lte: new Date(dueBefore) };
  }

  const [items, total] = await Promise.all([
    prisma.erpTask.findMany({
      where,
      orderBy: { dueDate: 'asc' },
    }),
    prisma.erpTask.count({ where }),
  ]);

  return ok({ items, total });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { title, description, dueDate, assignedToUserId, customerId, leadId, opportunityId } = body;

  if (!title) return badRequest('Title is required');
  if (!dueDate) return badRequest('Due date is required');

  const item = await prisma.erpTask.create({
    data: {
      title: title as string,
      description: description as string,
      dueDate: new Date(dueDate as string),
      assignedToUserId: assignedToUserId as string,
      customerId: customerId as string,
      leadId: leadId as string,
      opportunityId: opportunityId as string,
      createdByUserId: (session as any).user.id,
    },
  });
  return created(item);
}
