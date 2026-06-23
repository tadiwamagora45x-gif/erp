import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';

  const where: any = {};
  if (search) {
    where.OR = [
      { truckPlate: { contains: search } },
      { driverName: { contains: search } },
      { location: { contains: search } },
    ];
  }

  const items = await prisma.fleetFuelLog.findMany({
    where,
    orderBy: { date: 'desc' },
  });

  return ok({ items });
}
