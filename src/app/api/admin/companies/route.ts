import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, notFound, ok, created, getBody, getNextSequence } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status');

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { code: { contains: search } },
      { email: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const items = await prisma.erpCompany.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { users: true } },
    },
  });

  return ok(items);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const user = await prisma.erpUser.findUnique({ where: { id: (session.user as any).id } });
  if (!user || !user.isSuperAdmin) return unauthorized();

  const body = await getBody(request);
  const { name, email, phone, address, city, country, taxNumber, subscriptionPlan } = body;

  if (!name) return badRequest('Company name is required');

  const code = await getNextSequence(prisma, 'erpCompany', 'code', 'CMP');

  const item = await prisma.erpCompany.create({
    data: {
      code,
      name: name as string,
      email: email as string,
      phone: phone as string,
      address: address as string,
      city: city as string,
      country: country as string,
      taxNumber: taxNumber as string,
      subscriptionPlan: (subscriptionPlan as string) || 'free',
      status: 'active',
    },
  });

  return created(item);
}

