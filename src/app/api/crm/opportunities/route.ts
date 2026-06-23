import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, ok, created, getBody, getNextSequence } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const stage = searchParams.get('stage');
  const customerId = searchParams.get('customerId');
  const assignedToUserId = searchParams.get('assignedToUserId');

  const where: any = {};
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { code: { contains: search } },
    ];
  }
  if (stage) where.stage = stage;
  if (customerId) where.customerId = customerId;
  if (assignedToUserId) where.assignedToUserId = assignedToUserId;

  const [items, total] = await Promise.all([
    prisma.erpOpportunity.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.erpOpportunity.count({ where }),
  ]);

  return ok({ items, total });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { title, customerId, leadId, assignedToUserId, estimatedValue, probability, expectedCloseDate, stage, notes } = body;

  if (!title) return badRequest('Title is required');

  const code = await getNextSequence(prisma, 'erpOpportunity', 'code', 'OPP');

  const item = await prisma.erpOpportunity.create({
    data: {
      code,
      title: title as string,
      customerId: customerId as string,
      leadId: leadId as string,
      assignedToUserId: assignedToUserId as string,
      estimatedValue: parseFloat((estimatedValue as string) || '0'),
      probability: parseInt((probability as string) || '10'),
      expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate as string) : null,
      stage: (stage as string) || 'New',
      notes: notes as string,
    },
  });
  return created(item);
}
