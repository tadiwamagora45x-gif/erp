import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, ok, created, getBody, getNextSequence } from '@/lib/api';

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
    ];
  }
  if (status === 'active') where.isActive = true;
  else if (status === 'inactive') where.isActive = false;

  const items = await prisma.erpWarehouse.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { bins: true, stocks: true } },
    },
  });

  return ok(items);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { name, address } = body;

  if (!name) return badRequest('Warehouse name is required');

  const code = await getNextSequence(prisma, 'erpWarehouse', 'code', 'WH');

  const item = await prisma.erpWarehouse.create({
    data: {
      companyId: '',
      code,
      name: name as string,
      address: address as string,
      isActive: true,
    },
  });

  return created(item);
}

