import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, ok, created, getBody, getNextSequence } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status');
  const source = searchParams.get('source');
  const assignedToUserId = searchParams.get('assignedToUserId');

  const where: any = {};
  if (search) {
    where.OR = [
      { companyName: { contains: search } },
      { contactPerson: { contains: search } },
      { email: { contains: search } },
      { code: { contains: search } },
    ];
  }
  if (status) where.status = status;
  if (source) where.source = source;
  if (assignedToUserId) where.assignedToUserId = assignedToUserId;

  const [items, total] = await Promise.all([
    prisma.erpLead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.erpLead.count({ where }),
  ]);

  return ok({ items, total });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { companyName, contactPerson, email, phone, city, source, estimatedValue, assignedToUserId, notes } = body;

  if (!companyName) return badRequest('Company name is required');

  const code = await getNextSequence(prisma, 'erpLead', 'code', 'LEAD');

  const item = await prisma.erpLead.create({
    data: {
      code,
      companyName: companyName as string,
      contactPerson: contactPerson as string,
      email: email as string,
      phone: phone as string,
      city: city as string,
      source: (source as string) || 'Website',
      estimatedValue: parseFloat((estimatedValue as string) || '0'),
      assignedToUserId: assignedToUserId as string,
      notes: notes as string,
    },
  });
  return created(item);
}
