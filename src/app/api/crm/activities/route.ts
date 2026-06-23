import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, ok, created, getBody } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const customerId = searchParams.get('customerId');
  const leadId = searchParams.get('leadId');
  const opportunityId = searchParams.get('opportunityId');
  const type = searchParams.get('type');

  const where: any = {};
  if (customerId) where.customerId = customerId;
  if (leadId) where.leadId = leadId;
  if (opportunityId) where.opportunityId = opportunityId;
  if (type) where.type = type;

  const [items, total] = await Promise.all([
    prisma.erpActivity.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.erpActivity.count({ where }),
  ]);

  return ok({ items, total });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { customerId, leadId, opportunityId, type, note } = body;

  if (!note) return badRequest('Note is required');

  const item = await prisma.erpActivity.create({
    data: {
      customerId: customerId as string,
      leadId: leadId as string,
      opportunityId: opportunityId as string,
      type: (type as string) || 'Note',
      note: note as string,
      createdByUserId: (session as any).user.id,
    },
  });
  return created(item);
}
